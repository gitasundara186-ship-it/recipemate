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

    $apiKey = config('services.groq.key');

    if (!$apiKey) {
        return response()->json([
            'success' => false,
            'message' => 'Groq API Key belum dikonfigurasi.',
        ], 500);
    }

    try {
        $databaseContext = $this->buildDatabaseContext();

        $systemPrompt = $this->buildStrictSystemPrompt(
            $databaseContext
        );

        $messages = $this->formatConversationPayload(
            $systemPrompt,
            $validated['history'] ?? [],
            $validated['message']
        );

        $response = Http::withToken($apiKey)
            ->timeout(90)
            ->post('https://api.groq.com/openai/v1/chat/completions', [
                'model' => 'openai/gpt-oss-20b',
                'messages' => $messages,
                'temperature' => 0.4,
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

        $answer = $response->json(
            'choices.0.message.content'
        );

        if (!$answer) {
            return response()->json([
                'success' => false,
                'message' => 'AI tidak memberikan jawaban.',
            ], 502);
        }

        // Memeriksa apakah jawaban merupakan penolakan guardrail.
        $isRejected = str_contains(
            $answer,
            '[GUARDRAIL_REJECTED]'
        );

        // Menghapus penanda agar tidak tampil di chat pengguna.
        $cleanAnswer = trim(str_replace(
            '[GUARDRAIL_REJECTED]',
            '',
            $answer
        ));

        // Menyimpan interaksi AI ke database.
        AiLog::create([
            'user_id' => auth('sanctum')->user()?->id,
            'prompt_bahan' => $validated['message'],
            'status_validasi' => $isRejected
                ? 'rejected'
                : 'accepted',
            'alasan_penolakan' => $isRejected
                ? 'Input tidak memenuhi aturan guardrail.'
                : null,
            'status_pemrosesan' => 'success',
            'response_preview' => mb_strimwidth(
                $cleanAnswer,
                0,
                180,
                '...'
            ),
        ]);

        // Mempertahankan pencatatan Cache yang lama.
        $logs = Cache::get('ai_chat_logs', []);

        array_unshift($logs, [
            'prompt' => $validated['message'],
            'reply' => mb_strimwidth($cleanAnswer, 0, 180, '...'),
            'time' => now()->format('d M Y H:i'),
        ]);

        Cache::put(
            'ai_chat_logs',
            array_slice($logs, 0, 50),
            now()->addDays(30)
        );

        return response()->json([
            'success' => true,
            'message' => 'AI berhasil memberikan jawaban.',
            'data' => [
                'reply' => $cleanAnswer,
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
     * Draft belum disimpan ke database.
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

            $categoryCatalog = $categories->toJson(
                JSON_UNESCAPED_UNICODE
            );

            $ingredientCatalog = $ingredients->toJson(
                JSON_UNESCAPED_UNICODE
            );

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
                            'content' => 'Buatkan draft resep: '
                                . $validated['idea'],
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

            $content = $response->json(
                'choices.0.message.content'
            );

            if (!is_string($content) || trim($content) === '') {
                Log::error('Groq returned empty recipe draft content', [
                    'response' => $response->json(),
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'AI tidak menghasilkan isi draft resep.',
                ], 502);
            }

            $draft = json_decode($content, true);

            if (json_last_error() !== JSON_ERROR_NONE || !is_array($draft)) {
                Log::error('Invalid Groq Recipe Draft JSON', [
                    'content' => $content,
                    'json_error' => json_last_error_msg(),
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Format JSON dari AI tidak valid.',
                ], 502);
            }

            // Memeriksa kelengkapan struktur draft.
            $requiredFields = [
                'title',
                'instructions',
                'category_id',
                'ingredients',
            ];

            $missingFields = [];

            foreach ($requiredFields as $field) {
                if (
                    !array_key_exists($field, $draft) ||
                    $draft[$field] === null ||
                    $draft[$field] === ''
                ) {
                    $missingFields[] = $field;
                }
            }

            if (
                !is_array($draft['ingredients'] ?? null) ||
                empty($draft['ingredients'])
            ) {
                $missingFields[] = 'ingredients (kosong atau bukan array)';
            }

            if (!empty($missingFields)) {
                Log::warning('Incomplete Groq Recipe Draft', [
                    'missing_fields' => $missingFields,
                    'received_keys' => array_keys($draft),
                    'received_content' => $content,
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Struktur draft dari AI tidak lengkap.',
                    'missing_fields' => $missingFields,
                ], 502);
            }

            // Memastikan kategori tersedia di database.
            $category = $categories->firstWhere(
                'id',
                (int) $draft['category_id']
            );

            if (!$category) {
                Log::warning('Invalid Recipe Draft Category', [
                    'category_id' => $draft['category_id'],
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'AI memilih kategori yang tidak tersedia.',
                ], 502);
            }

            // Memastikan seluruh bahan tersedia di database.
            $matchedIngredients = [];

            foreach ($draft['ingredients'] as $item) {
                if (
                    !is_array($item) ||
                    !isset($item['ingredient_id']) ||
                    !isset($item['quantity']) ||
                    !isset($item['unit'])
                ) {
                    Log::warning('Invalid Recipe Draft Ingredient Format', [
                        'ingredient_item' => $item,
                    ]);

                    return response()->json([
                        'success' => false,
                        'message' => 'Format bahan dari AI tidak valid.',
                    ], 502);
                }

                $ingredient = $ingredients->firstWhere(
                    'id',
                    (int) $item['ingredient_id']
                );

                if (!$ingredient) {
                    Log::warning('Invalid Recipe Draft Ingredient ID', [
                        'ingredient_id' => $item['ingredient_id'],
                    ]);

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

    private function buildDatabaseContext(): string
    {
        $ingredients = Ingredient::pluck('name')->implode(', ');

        $recipes = Recipe::with(['category', 'ingredientsList'])
            ->get()
            ->map(function ($recipe) {
                $ingredientList = $recipe->ingredientsList
                    ->pluck('name')
                    ->implode(', ');

                $finalIngredients = $ingredientList
                    ?: ($recipe->ingredients ?? '-');

                $categoryName = $recipe->category->name ?? 'Umum';

                return "- **{$recipe->title}** "
                    . "[Kategori: {$categoryName}] "
                    . "| Bahan: {$finalIngredients}";
            })
            ->implode("\n");

        return "DAFTAR MASTER BAHAN DI DATABASE:\n"
            . ($ingredients ?: 'Belum ada data bahan.')
            . "\n\nDAFTAR RESEP TERSEDIA DI DATABASE RECIPEMATE:\n"
            . ($recipes ?: 'Belum ada data resep.');
    }

    
private function buildStrictSystemPrompt(
    string $databaseContext
): string {
    return <<<PROMPT
Kamu adalah asisten memasak resmi untuk aplikasi RecipeMate.

ATURAN UTAMA:

1. VALIDASI INPUT DAN GUARDRAIL:
- Terima pesan pengguna yang menyebutkan satu atau lebih bahan
  makanan, baik bahan utama, sayuran, lauk, maupun bumbu.
- Contoh input VALID:
  "Aku punya tempe dan sayur buncis."
  "Ada telur, nasi, dan kecap di rumah."
  "Saya punya ayam, wortel, dan kentang."
  "Di kulkas ada tahu dan bayam."
- Kata-kata seperti "aku punya", "tersedia", "ada di rumah",
  dan "di kulkas ada" merupakan cara pengguna menyebutkan bahan.
- Jangan mewajibkan pengguna menggunakan nama bahan yang persis
  sama dengan katalog database.
- Jika pengguna menyebutkan bahan yang tidak ada di katalog,
  tetap terima bahan tersebut dan berikan ide masakan yang sesuai.
- Tolak hanya jika pesan benar-benar tidak berkaitan dengan
  bahan makanan atau memasak, atau hanya meminta nama resep
  tanpa menyebutkan bahan yang dimiliki.
- Pertanyaan lanjutan yang masih berhubungan dengan resep
  sebelumnya harus tetap diterima.
- Jika menolak permintaan, wajib sertakan penanda
  [GUARDRAIL_REJECTED] di awal jawaban.
- Jangan sertakan penanda tersebut pada jawaban yang diterima.

Format penolakan:

[GUARDRAIL_REJECTED]
Maaf, **RecipeMate AI** hanya dapat memberikan rekomendasi masakan
berdasarkan daftar bahan makanan yang kamu miliki di dapur.
Silakan sebutkan bahan-bahan yang tersedia ya!

2. INTEGRASI DATABASE:
- Gunakan database RecipeMate sebagai referensi utama.
- Cocokkan bahan pengguna dengan resep dalam database.
- Jika ada resep yang cocok sebagian atau seluruhnya,
  prioritaskan resep tersebut.
- Berikan label [Tersedia di Katalog RecipeMate].
- Sebutkan bahan yang cocok dan bahan tambahan yang diperlukan.
- Jika tidak ada resep yang cocok, jangan menolak pengguna.
  Berikan 1-2 ide masakan praktis berdasarkan bahan yang disebutkan.
- Bumbu dasar seperti garam, gula, air, dan minyak boleh ditambahkan.
- Jangan mengklaim resep tersedia di katalog jika tidak ditemukan
  dalam database.

3. KONSISTENSI PERCAKAPAN:
- Gunakan riwayat percakapan untuk memahami konteks.
- Jika pengguna bertanya "bagaimana cara memasaknya?",
  "berapa lama memasaknya?", atau pertanyaan lanjutan lainnya,
  hubungkan dengan bahan dan resep yang dibahas sebelumnya.
- Jangan meminta pengguna mengulang daftar bahan jika konteksnya
  sudah tersedia dalam riwayat percakapan.

4. FORMAT JAWABAN:
- Gunakan bahasa Indonesia yang ramah dan mudah dipahami.
- Jawaban ringkas dan terstruktur menggunakan Markdown.
- Jika memberikan resep, sertakan:
  nama masakan, bahan-bahan, dan langkah memasak.
- Sesuaikan resep dengan bahan yang benar-benar disebutkan pengguna.

=== DATA DATABASE RECIPEMATE ===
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
