<?php

namespace App\Http\Controllers;

use App\Models\AiLog;
use App\Models\Category;
use App\Models\Ingredient;
use App\Models\Recipe;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class GenerateRecipeController extends Controller
{
    /**
     * Chat AI berdasarkan bahan makanan dengan konteks database RecipeMate.
     */
    public function generate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => 'required|string|max:1000',
            'history' => 'nullable|array|max:20',
            'history.*.role' => 'required|in:user,assistant',
            'history.*.content' => 'required|string|max:3000',
        ]);

        try {
            $history = $validated['history'] ?? [];
            $isFollowUp = !empty($history) && $this->isFollowUpCookingQuestion($validated['message']);
            $detectedRegistered = $this->extractRegisteredIngredients($validated['message']);

            // 1. Cek apakah ada resep di katalog database yang SELURUH bahan wajibnya dimiliki user
            if (!empty($detectedRegistered) && !$isFollowUp) {
                $matchedRecipes = $this->findMatchingCatalogRecipes($validated['message']);

                if (!empty($matchedRecipes)) {
                    $count = count($matchedRecipes);
                    $catalogReply = "Kami menemukan **{$count} resep di katalog RecipeMate** yang sesuai dengan bahan yang kamu miliki:";
                    $titles = collect($matchedRecipes)->pluck('title')->implode(', ');

                    $this->recordAiInteraction(
                        $validated['message'],
                        "[Katalog Cocok Penuh: {$titles}]",
                        'accepted',
                        null
                    );

                    return response()->json([
                        'success' => true,
                        'message' => 'Resep katalog ditemukan.',
                        'data' => [
                            'reply' => $catalogReply,
                            'matched_recipes' => $matchedRecipes,
                        ],
                    ]);
                }
            }

            // 2. Teruskan ke Groq AI untuk bahan valid belum lengkap, pertanyaan lanjutan, atau penolakan guardrail
            $apiKey = config('services.groq.key');

            if (!$apiKey) {
                return response()->json([
                    'success' => false,
                    'message' => 'Groq API Key belum dikonfigurasi.',
                ], 500);
            }

            $databaseContext = $this->buildDatabaseContext();
            $systemPrompt = $this->buildStrictSystemPrompt($databaseContext);
            $messages = $this->formatConversationPayload(
                $systemPrompt,
                $history,
                $validated['message']
            );

            $response = Http::withToken($apiKey)
                ->timeout(90)
                ->post('https://api.groq.com/openai/v1/chat/completions', [
                    'model' => 'openai/gpt-oss-20b',
                    'messages' => $messages,
                    'temperature' => 0.45,
                ]);

            if ($response->failed()) {
                Log::error('Groq Chat Error', [
                    'status' => $response->status(),
                    'response' => $response->json(),
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Gagal mendapatkan jawaban dari AI.',
                ], 502);
            }

            $answer = $response->json('choices.0.message.content');

            if (!$answer) {
                return response()->json([
                    'success' => false,
                    'message' => 'AI tidak memberikan jawaban.',
                ], 502);
            }

            $rejectionReason = null;
            $isRejected = false;

            if (str_contains($answer, '[REJECT_EXTREME_INGREDIENT]')) {
                $isRejected = true;
                $rejectionReason = 'Bahan tidak lazim / berbahaya / non-makanan.';
            } elseif (str_contains($answer, '[REJECT_OUT_OF_DOMAIN]')) {
                $isRejected = true;
                $rejectionReason = 'Pertanyaan di luar konteks kuliner atau bahan masakan.';
            } elseif (str_contains($answer, '[GUARDRAIL_REJECTED]')) {
                $isRejected = true;
                $rejectionReason = 'Input tidak memenuhi aturan guardrail.';
            }

            $cleanAnswer = trim(str_replace(
                ['[REJECT_EXTREME_INGREDIENT]', '[REJECT_OUT_OF_DOMAIN]', '[GUARDRAIL_REJECTED]'],
                '',
                $answer
            ));

            $this->recordAiInteraction(
                $validated['message'],
                $cleanAnswer,
                $isRejected ? 'rejected' : 'accepted',
                $rejectionReason
            );

            return response()->json([
                'success' => true,
                'message' => 'AI berhasil memberikan jawaban.',
                'data' => [
                    'reply' => $cleanAnswer,
                    'matched_recipes' => [],
                ],
            ]);
        } catch (\Throwable $e) {
            Log::error('RecipeMate Chat Error', [
                'message' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan saat menghubungi AI.',
            ], 500);
        }
    }

    /**
     * Membuat draft resep menggunakan AI khusus Admin.
     */
    public function generateDraft(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'idea' => 'required|string|max:200',
        ]);

        $apiKey = config('services.groq.key');

        if (!$apiKey) {
            return response()->json([
                'success' => false,
                'message' => 'Groq API Key belum dikonfigurasi.',
            ], 500);
        }

        try {
            $categories = Category::select('id', 'name')->get();
            $ingredients = Ingredient::select('id', 'name')->get();

            if ($categories->isEmpty() || $ingredients->isEmpty()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data kategori atau master bahan masih kosong.',
                ], 422);
            }

            $categoryCatalog = $categories->toJson(JSON_UNESCAPED_UNICODE);
            $ingredientCatalog = $ingredients->toJson(JSON_UNESCAPED_UNICODE);

            $systemPrompt = <<<PROMPT
Kamu adalah asisten pembuat draft resep untuk aplikasi RecipeMate.

Buat resep berdasarkan ide masakan dari admin.

KATALOG KATEGORI:
{$categoryCatalog}

KATALOG MASTER BAHAN:
{$ingredientCatalog}

ATURAN:
1. Gunakan bahasa Indonesia.
2. Gunakan category_id yang tersedia dalam katalog.
3. Gunakan ingredient_id yang tersedia dalam katalog.
4. Jangan membuat ID sendiri.
5. Jangan menggunakan bahan di luar katalog.
6. Setiap bahan harus mempunyai quantity dan unit.
7. Buat instruksi memasak yang jelas dan berurutan.
8. cooking_time harus berupa angka menit.
9. servings harus berupa angka jumlah porsi.
10. Deskripsi harus singkat dan menarik.
11. Semua properti wajib diisi.
12. ingredients harus berupa array yang berisi minimal satu bahan.
13. Jangan menambahkan Markdown atau penjelasan di luar JSON.
14. Pastikan seluruh nama properti sesuai dengan struktur yang diminta.

Keluarkan JSON dengan struktur berikut:

{
    "title": "Nama resep",
    "description": "Deskripsi singkat",
    "category_id": 1,
    "ingredients": [
        {
            "ingredient_id": 1,
            "quantity": "250",
            "unit": "gram"
        }
    ],
    "instructions": "1. Langkah pertama\n2. Langkah kedua",
    "cooking_time": 30,
    "servings": 2
}
PROMPT;

            $response = Http::withToken($apiKey)
                ->timeout(90)
                ->post('https://api.groq.com/openai/v1/chat/completions', [
                    'model' => 'openai/gpt-oss-20b',
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => $systemPrompt,
                        ],
                        [
                            'role' => 'user',
                            'content' => 'Buatkan draft resep: ' . $validated['idea'],
                        ],
                    ],
                    'temperature' => 0.3,
                    'response_format' => [
                        'type' => 'json_object',
                    ],
                ]);

            if ($response->failed()) {
                Log::error('Groq Recipe Draft Error', [
                    'status' => $response->status(),
                    'response' => $response->json(),
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Gagal membuat draft resep dari AI.',
                    'error' => $response->json('error.message'),
                ], 502);
            }

            $content = $response->json('choices.0.message.content');

            if (!is_string($content) || trim($content) === '') {
                return response()->json([
                    'success' => false,
                    'message' => 'AI tidak menghasilkan isi draft resep.',
                ], 502);
            }

            $draft = json_decode($content, true);

            if (json_last_error() !== JSON_ERROR_NONE || !is_array($draft)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Format JSON dari AI tidak valid.',
                ], 502);
            }

            $requiredFields = ['title', 'instructions', 'category_id', 'ingredients'];
            $missingFields = [];

            foreach ($requiredFields as $field) {
                if (!array_key_exists($field, $draft) || $draft[$field] === null || $draft[$field] === '') {
                    $missingFields[] = $field;
                }
            }

            if (!is_array($draft['ingredients'] ?? null) || empty($draft['ingredients'])) {
                $missingFields[] = 'ingredients (kosong atau bukan array)';
            }

            if (!empty($missingFields)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Struktur draft dari AI tidak lengkap.',
                    'missing_fields' => $missingFields,
                ], 502);
            }

            $category = $categories->firstWhere('id', (int) $draft['category_id']);

            if (!$category) {
                return response()->json([
                    'success' => false,
                    'message' => 'AI memilih kategori yang tidak tersedia.',
                ], 502);
            }

            $matchedIngredients = [];

            foreach ($draft['ingredients'] as $item) {
                if (
                    !is_array($item) ||
                    !isset($item['ingredient_id']) ||
                    !isset($item['quantity']) ||
                    !isset($item['unit'])
                ) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Format bahan dari AI tidak valid.',
                    ], 502);
                }

                $ingredient = $ingredients->firstWhere('id', (int) $item['ingredient_id']);

                if (!$ingredient) {
                    return response()->json([
                        'success' => false,
                        'message' => 'AI memilih bahan yang tidak tersedia.',
                    ], 502);
                }

                $matchedIngredients[] = [
                    'ingredient_id' => $ingredient->id,
                    'name' => $ingredient->name,
                    'quantity' => (string) $item['quantity'],
                    'unit' => (string) $item['unit'],
                ];
            }

            if (empty($matchedIngredients)) {
                return response()->json([
                    'success' => false,
                    'message' => 'AI tidak menghasilkan daftar bahan.',
                ], 502);
            }

            return response()->json([
                'success' => true,
                'message' => 'Draft resep berhasil dibuat.',
                'data' => [
                    'title' => $draft['title'],
                    'description' => $draft['description'] ?? '',
                    'category_id' => $category->id,
                    'ingredients' => $matchedIngredients,
                    'instructions' => $draft['instructions'],
                    'cooking_time' => $draft['cooking_time'] ?? null,
                    'servings' => $draft['servings'] ?? null,
                ],
            ]);
        } catch (\Throwable $e) {
            Log::error('Recipe Draft Error', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan saat membuat draft resep.',
            ], 500);
        }
    }

    /**
     * Mengecek apakah pesan merupakan pertanyaan lanjutan terkait masakan sebelumnya.
     */
    private function isFollowUpCookingQuestion(string $message): bool
    {
        $text = strtolower(trim($message));
        $keywords = ['cara masak', 'cara memasak', 'langkah', 'berapa lama', 'pengganti', 'alternatif', 'tips', 'resep kedua', 'lainnya'];

        foreach ($keywords as $word) {
            if (str_contains($text, $word)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Mengekstrak bahan terdaftar dari pesan user untuk mendeteksi adanya input bahan valid.
     */
    private function extractRegisteredIngredients(string $message): array
    {
        $normalizedMessage = strtolower($message);
        $registeredIngredients = Ingredient::pluck('name');

        $stopWords = [
            'daging', 'fillet', 'merah', 'putih', 'keriting', 'bubuk',
            'cair', 'full', 'cream', 'pasir', 'goreng', 'manis', 'tiram', 'daun',
        ];

        $synonyms = [
            'nasi' => 'beras',
        ];

        foreach ($synonyms as $alias => $canonical) {
            if (str_contains($normalizedMessage, $alias)) {
                $normalizedMessage .= ' ' . $canonical;
            }
        }

        $foundWithPositions = [];

        foreach ($registeredIngredients as $ingredient) {
            $fullIng = strtolower(trim($ingredient));
            if ($fullIng === '') {
                continue;
            }

            $pos = strpos($normalizedMessage, $fullIng);
            if ($pos !== false) {
                $foundWithPositions[$fullIng] = $pos;
                continue;
            }

            $words = preg_split('/\s+/', $fullIng);
            foreach ($words as $word) {
                if (strlen($word) >= 4 && !in_array($word, $stopWords, true)) {
                    $wordPos = strpos($normalizedMessage, $word);
                    if ($wordPos !== false) {
                        $foundWithPositions[$word] = $wordPos;
                    }
                }
            }
        }

        asort($foundWithPositions);

        return array_keys($foundWithPositions);
    }

    /**
     * Mencari resep di katalog database yang SELURUH bahan wajibnya dimiliki user.
     * Mendukung baik relasi pivot `ingredientsList` maupun kolom teks `ingredients`.
     */
    private function findMatchingCatalogRecipes(string $rawMessage): array
    {
        $normalizedUserMessage = strtolower($rawMessage);
        if (str_contains($normalizedUserMessage, 'nasi')) {
            $normalizedUserMessage .= ' beras';
        }
        if (str_contains($normalizedUserMessage, 'beras')) {
            $normalizedUserMessage .= ' nasi';
        }

        $basicPantry = [
            'air', 'garam', 'gula', 'gula pasir', 'merica', 'lada', 'minyak', 'minyak goreng', 'secukupnya',
        ];

        $stopWords = [
            'daging', 'fillet', 'bubuk', 'cair', 'full', 'cream',
            'manis', 'merah', 'putih', 'keriting', 'daun', 'segar', 'halus',
            'gram', 'kg', 'sdm', 'sdt', 'siung', 'butir', 'buah', 'batang', 'lembar', 'potong', 'secukupnya',
        ];

        return Recipe::with(['category', 'ingredientsList'])
            ->get()
            ->filter(function ($recipe) use ($normalizedUserMessage, $basicPantry, $stopWords) {
                // Ambil daftar bahan dari relasi pivot; jika kosong, ambil dari kolom teks `ingredients`
                $requiredItems = [];

                if ($recipe->ingredientsList->isNotEmpty()) {
                    $requiredItems = $recipe->ingredientsList->pluck('name')->toArray();
                } elseif (!empty($recipe->ingredients)) {
                    $plainIngredients = html_entity_decode(strip_tags((string) $recipe->ingredients), ENT_QUOTES, 'UTF-8');
                    $requiredItems = preg_split('/[,;\r\n]+/', $plainIngredients) ?: [];
                }

                // Bersihkan angka takaran & filter bumbu dasar dapur
                $meaningfulIngredients = [];
                foreach ($requiredItems as $rawItem) {
                    $cleanItem = strtolower(trim(preg_replace('/[0-9\/.,()]+/', ' ', (string) $rawItem)));
                    $cleanItem = preg_replace('/\b(gram|gr|kg|ml|liter|sdm|sdt|siung|butir|buah|batang|lembar|potong|ikat|papan|bungkus|sachet|secukupnya)\b/', '', $cleanItem);
                    $cleanItem = trim(preg_replace('/\s+/', ' ', $cleanItem));

                    if ($cleanItem === '' || in_array($cleanItem, $basicPantry, true)) {
                        continue;
                    }

                    $meaningfulIngredients[] = $cleanItem;
                }

                if (empty($meaningfulIngredients)) {
                    return false;
                }

                // Wajib memenuhi SEMUA bahan inti resep katalog ini
                foreach ($meaningfulIngredients as $reqName) {
                    $isOwned = str_contains($normalizedUserMessage, $reqName);

                    if (!$isOwned) {
                        $words = array_filter(
                            preg_split('/\s+/', $reqName),
                            fn ($w) => strlen($w) >= 4 && !in_array($w, $stopWords, true)
                        );
                        foreach ($words as $w) {
                            if (str_contains($normalizedUserMessage, $w)) {
                                $isOwned = true;
                                break;
                            }
                        }
                    }

                    // Jika 1 saja bahan penting resep tidak dimiliki user -> gugurkan kartu katalog
                    if (!$isOwned) {
                        return false;
                    }
                }

                return true;
            })
            ->take(2)
            ->map(function ($recipe) {
                $cleanDescription = html_entity_decode(
                    strip_tags($recipe->description ?? ''),
                    ENT_QUOTES,
                    'UTF-8'
                );

                $imageUrl = $recipe->image;
                if ($imageUrl && !str_starts_with($imageUrl, 'http')) {
                    $cleanPath = ltrim($imageUrl, '/');
                    if (str_starts_with($cleanPath, 'images/') || str_starts_with($cleanPath, 'storage/')) {
                        $imageUrl = url($cleanPath);
                    } else {
                        $imageUrl = url('storage/' . $cleanPath);
                    }
                }

                return [
                    'id' => $recipe->id,
                    'title' => $recipe->title,
                    'slug' => $recipe->slug ?: Str::slug($recipe->title),
                    'description' => trim($cleanDescription),
                    'image' => $imageUrl,
                    'category' => $recipe->category->name ?? 'Umum',
                ];
            })
            ->values()
            ->toArray();
    }

    /**
     * Menyimpan interaksi AI ke tabel AiLog (database) dan Cache Admin.
     */
    private function recordAiInteraction(
        string $prompt,
        string $reply,
        string $statusValidasi,
        ?string $alasanPenolakan
    ): void {
        try {
            AiLog::create([
                'user_id' => auth('sanctum')->user()?->id,
                'prompt_bahan' => $prompt,
                'status_validasi' => $statusValidasi,
                'alasan_penolakan' => $alasanPenolakan,
                'status_pemrosesan' => 'success',
                'response_preview' => mb_strimwidth($reply, 0, 180, '...'),
            ]);
        } catch (\Throwable $e) {
            Log::warning('Gagal menyimpan AiLog ke database: ' . $e->getMessage());
        }

        $logs = Cache::get('ai_chat_logs', []);

        array_unshift($logs, [
            'prompt' => $prompt,
            'reply' => mb_strimwidth($reply, 0, 180, '...'),
            'time' => now()->format('d M Y H:i'),
        ]);

        Cache::put(
            'ai_chat_logs',
            array_slice($logs, 0, 50),
            now()->addDays(30)
        );
    }

    private function buildDatabaseContext(): string
    {
        $ingredients = Ingredient::pluck('name')->implode(', ');

        return "DAFTAR MASTER BAHAN DI DATABASE:\n"
            . ($ingredients ?: 'Belum ada data bahan.');
    }

    private function buildStrictSystemPrompt(string $databaseContext): string
    {
        return <<<PROMPT
Kamu adalah asisten memasak resmi untuk aplikasi **RecipeMate** yang ramah, cerdas, dan berbicara dalam Bahasa Indonesia yang natural serta bervariasi.

ATURAN KLASIFIKASI & PENANGANAN INPUT (WAJIB DIPATUHI):

1. KATEGORI A — BAHAN EKSTREM, TIDAK LAZIM, BERBAHAYA, ATAU NON-MAKANAN:
   Jika pengguna menyebutkan bahan yang sangat tidak lazim untuk masakan rumahan sehari-hari, hewan liar/dilindungi/ekstrem (misalnya: daging biawak, daging kuda, ular, buaya, anjing, kucing, kelelawar, serangga liar), atau benda bukan makanan (misalnya: batu, sabun, plastik, kaca, bensin, racun):
   - Awali jawaban dengan penanda `[REJECT_EXTREME_INGREDIENT]` di paling depan.
   - JANGAN berikan resep menggunakan bahan tersebut.
   - Tolak dengan sopan, jelas, dan bervariasi: sebutkan secara spesifik bahan yang mereka tulis (misalnya daging biawak/kuda), jelaskan bahwa RecipeMate AI hanya melayani bahan pangan harian yang umum, aman, dan lazim diolah di dapur rumahan, lalu ajak mereka menyebutkan bahan dapur sehari-hari seperti ayam, telur, tahu, tempe, daging sapi, ikan, atau sayuran.

2. KATEGORI B — PERTANYAAN DI LUAR KONTEKS KULINER / RANDOM (OUT-OF-DOMAIN):
   Jika pengguna bertanya hal yang tidak ada hubungannya dengan makanan, bahan masakan, resep, atau dapur (misalnya: "aku siapa?", "siapa nama presiden?", politik, matematika, coding, ramalan cuaca, curhat pribadi, atau teks acak tidak bermakna):
   - Awali jawaban dengan penanda `[REJECT_OUT_OF_DOMAIN]` di paling depan.
   - Tolak dengan hangat, komunikatif, dan tidak kaku (sesuaikan respons dengan konteks pertanyaannya secara singkat tanpa menjawab topik di luar kuliner tersebut).
   - Jelaskan bahwa sebagai asisten memasak RecipeMate, fokus keahlianmu adalah membantu mencari ide masakan dan resep dari bahan yang ada di dapur, lalu arahkan mereka untuk menyebutkan bahan makanan yang ingin dimasak.

3. KATEGORI C — BAHAN MAKANAN VALID & LAZIM ATAU PERTANYAAN LANJUTAN MEMASAK:
   Jika pengguna menyebutkan bahan masakan sehari-hari yang valid (baik lauk, sayur, buah, karbohidrat, maupun bumbu dapur) atau mengajukan pertanyaan lanjutan seputar resep sebelumnya:
   - JANGAN gunakan penanda `[REJECT_...]`.
   - Susun 1-2 ide masakan praktis, lezat, dan menggugah selera yang sesuai dengan bahan pengguna (bumbu dasar dapur seperti garam, gula, air, bawang, dan minyak goreng boleh ditambahkan).
   - Gunakan format Markdown yang rapi (nama masakan, bahan-bahan, dan langkah memasak).

=== DATA MASTER BAHAN RECIPEMATE ===
{$databaseContext}
PROMPT;
    }

    private function formatConversationPayload(
        string $systemPrompt,
        array $history,
        string $latestMessage
    ): array {
        $messages = [
            [
                'role' => 'system',
                'content' => $systemPrompt,
            ],
        ];

        foreach ($history as $item) {
            $messages[] = [
                'role' => $item['role'],
                'content' => $item['content'],
            ];
        }

        $messages[] = [
            'role' => 'user',
            'content' => $latestMessage,
        ];

        return $messages;
    }
}
