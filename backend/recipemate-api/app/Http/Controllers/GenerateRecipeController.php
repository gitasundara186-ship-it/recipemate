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
    private const PANTRY = [
        'minyak goreng', 'bawang merah', 'bawang putih',
        'garam', 'gula', 'air', 'cabai',
    ];

    private const EXTRA_INGREDIENTS = [
        'daging ayam fillet', 'ayam fillet', 'daging ayam', 'ayam',
        'telur ayam', 'telur', 'udang kupas segar', 'udang segar', 'udang',
        'tahu putih', 'tahu', 'tempe', 'daging sapi', 'sapi', 'ikan',
        'wortel', 'buncis', 'sawi hijau', 'sawi', 'bayam', 'kangkung',
        'kentang', 'brokoli', 'kol', 'pakcoy', 'tomat', 'jagung',
        'terong', 'jamur', 'daun bawang', 'beras putih', 'beras', 'nasi',
        'mie', 'mi', 'tepung terigu', 'tepung maizena', 'susu cair',
        'susu', 'keju', 'cabai merah keriting', 'cabai merah',
        'cabai rawit', 'cabai', 'cabe', 'kecap manis', 'kecap asin',
        'saus tiram', 'saus tomat', 'saus sambal', 'merica',
        'lada', 'kaldu bubuk', 'bawang bombay',
    ];

    public function generate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'message' => 'required|string|max:1000',
            'history' => 'nullable|array|max:20',
            'history.*.role' => 'required|in:user,assistant',
            'history.*.content' => 'required|string|max:3000',
        ]);

        $message = trim($data['message']);
        $history = $data['history'] ?? [];
        $followUp = !empty($history) && $this->isFollowUp($message);

        $ingredients = $this->extractIngredients($message);

        if (empty($ingredients) && !$followUp) {
            return $this->reply(
                $message,
                'Silakan sebutkan bahan makanan yang kamu miliki terlebih dahulu ya! 🍳',
                'rejected'
            );
        }

        // Periksa katalog sebelum menggunakan Groq.
        if (!$followUp) {
            $matched = $this->findMatchingCatalogRecipes($message);

            if (!empty($matched)) {
                $titles = collect($matched)->pluck('title')->implode(', ');

                return $this->reply(
                    $message,
                    'Aku menemukan resep yang seluruh bahan wajibnya cocok di katalog RecipeMate! 🍳',
                    'accepted',
                    $matched,
                    "[Katalog cocok: {$titles}]"
                );
            }
        }

        // Groq digunakan jika tidak ada resep katalog yang cocok.
        $apiKey = config('services.groq.key');

        if (!$apiKey) {
            return response()->json([
                'success' => false,
                'message' => 'Groq API Key belum dikonfigurasi.',
            ], 500);
        }

        try {
            $prompt = $this->buildStrictSystemPrompt(
                $this->buildDatabaseContext()
            );

            $messages = $this->formatConversationPayload(
                $prompt,
                $history,
                $message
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

            $answer = $response->json('choices.0.message.content');

            if (!is_string($answer) || trim($answer) === '') {
                return response()->json([
                    'success' => false,
                    'message' => 'AI tidak memberikan jawaban.',
                ], 502);
            }

            $rejected = str_contains($answer, '[GUARDRAIL_REJECTED]');
            $answer = trim(str_replace('[GUARDRAIL_REJECTED]', '', $answer));

            return $this->reply(
                $message,
                $answer,
                $rejected ? 'rejected' : 'accepted'
            );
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

    private function reply(
        string $prompt,
        string $answer,
        string $status,
        array $recipes = [],
        ?string $logReply = null
    ): JsonResponse {
        $this->recordAiInteraction(
            $prompt,
            $logReply ?? $answer,
            $status,
            null
        );

        return response()->json([
            'success' => true,
            'message' => 'AI berhasil memproses permintaan.',
            'data' => [
                'reply' => $answer,
                'matched_recipes' => $recipes,
            ],
        ]);
    }

    private function isFollowUp(string $message): bool
    {
        return preg_match(
            '/cara masak|cara memasak|langkah|berapa lama|pengganti|alternatif|tips|resep kedua|lainnya|takaran/i',
            $message
        ) === 1;
    }

    private function ingredientNames(): array
    {
        return Cache::remember('recipemate_ingredient_names', 300, function () {
            return Ingredient::pluck('name')
                ->merge(self::EXTRA_INGREDIENTS)
                ->merge(self::PANTRY)
                ->filter()
                ->map(fn ($name) => mb_strtolower(trim($name)))
                ->unique()
                ->sortByDesc(fn ($name) => mb_strlen($name))
                ->values()
                ->all();
        });
    }

    /**
     * Mencocokkan nama bahan terpanjang terlebih dahulu.
     * Telur Ayam tidak akan terbaca sebagai Ayam.
     */
    private function extractIngredients(string $message): array
    {
        $text = mb_strtolower($message);
        $found = [];
        $used = [];

        foreach ($this->ingredientNames() as $name) {
            $pattern = '/(?<![\p{L}\p{N}])'
                . preg_quote($name, '/')
                . '(?![\p{L}\p{N}])/iu';

            if (!preg_match_all($pattern, $text, $matches, PREG_OFFSET_CAPTURE)) {
                continue;
            }

            foreach ($matches[0] as [$matched, $start]) {
                $end = $start + strlen($matched);
                $overlap = false;

                foreach ($used as [$a, $b]) {
                    if ($start < $b && $end > $a) {
                        $overlap = true;
                        break;
                    }
                }

                if (!$overlap) {
                    $used[] = [$start, $end];
                    $found[] = $this->normalizeIngredient($name);
                }
            }
        }

        return array_values(array_unique($found));
    }

    private function normalizeIngredient(string $name): string
    {
        $name = mb_strtolower(trim(preg_replace('/\s+/', ' ', $name)));

        return match ($name) {
            'cabe', 'cabe merah', 'cabe rawit',
            'cabai merah', 'cabai rawit',
            'cabai merah keriting' => 'cabai',
            'gula pasir' => 'gula',
            'minyak' => 'minyak goreng',
            'mi' => 'mie',
            'lada' => 'merica',
            default => $name,
        };
    }

    /**
     * Variasi nama bahan yang boleh dianggap sama.
     * Telur dan ayam tetap dibedakan.
     */
    private function ingredientAliases(string $name): array
    {
        $name = mb_strtolower(trim($name));

        return match ($name) {
            'daging ayam fillet', 'ayam fillet', 'daging ayam' =>
                ['daging ayam fillet', 'ayam fillet', 'daging ayam', 'ayam'],

            'telur ayam', 'telur' =>
                ['telur ayam', 'telur'],

            'udang kupas segar', 'udang segar', 'udang kupas', 'udang' =>
                ['udang kupas segar', 'udang segar', 'udang kupas', 'udang'],

            'tahu putih', 'tahu' => ['tahu putih', 'tahu'],

            'beras putih', 'beras', 'nasi' =>
                ['beras putih', 'beras', 'nasi'],

            'cabai', 'cabe', 'cabai merah', 'cabai rawit',
            'cabai merah keriting' =>
                ['cabai', 'cabe', 'cabai merah', 'cabai rawit', 'cabai merah keriting'],

            'gula', 'gula pasir' => ['gula', 'gula pasir'],

            default => [$name],
        };
    }

    private function ingredientMatches(
        string $required,
        array $available
    ): bool {
        foreach ($this->ingredientAliases($required) as $alias) {
            if (in_array($alias, $available, true)) {
                return true;
            }
        }

        return false;
    }

    private function isPantry(string $name): bool
    {
        return in_array(
            $this->normalizeIngredient($name),
            self::PANTRY,
            true
        );
    }

    /**
     * Menghapus jumlah dan satuan untuk pencocokan saja.
     * Data asli resep tidak diubah.
     */
    private function cleanIngredient(string $name): string
    {
        $units = 'kilogram|kg|gram|gr|g|ml|liter|sdm|sdt|sendok makan|sendok teh|siung|butir|buah|batang|lembar|ikat|bungkus|sachet|potong|ekor|cm|gelas|cangkir|porsi';

        $name = trim(preg_replace(
            '/^\s*(?:[-*•]|\d+[.)])\s*/u',
            '',
            $name
        ));

        // Hapus takaran di awal nama bahan.
        $name = preg_replace(
            '/^\s*\d+(?:[.,]\d+)?\s*(?:' . $units . ')\s+/iu',
            '',
            $name
        );

        // Hapus takaran di akhir nama bahan.
        $name = preg_replace(
            '/\s+\d+(?:[.,]\d+)?\s*(?:' . $units . ')\s*$/iu',
            '',
            $name
        );

        return trim(preg_replace(
            '/\s+(?:secukupnya|sesuai selera)\s*$/iu',
            '',
            $name
        ));
    }

    /**
     * Membentuk kelompok bahan wajib dari resep.
     * A atau B = salah satu cukup.
     * A dan B = keduanya wajib.
     */
    private function parseIngredientGroups(string $text): array
    {
        // Pisahkan koma antar bahan, tetapi jangan memotong angka desimal.
        $items = preg_split('/[\r\n;]+|,(?!\s*\d)/u', $text);
        $groups = [];
        $knownNames = $this->ingredientNames();

        foreach ($items as $item) {
            $item = trim(preg_replace(
                '/^\s*(?:[-*•]|\d+[.)])\s*/u',
                '',
                $item
            ));

            if ($item === '') {
                continue;
            }

            $alternatives = preg_split('/\s+atau\s+/iu', $item);
            $group = [];

            foreach ($alternatives as $alternative) {
                $alternative = mb_strtolower(trim($alternative));

                // Ambil nama bahan yang dikenal, bukan takaran/keterangannya.
                foreach ($knownNames as $name) {
                    $pattern = '/(?<![\p{L}\p{N}])'
                        . preg_quote($name, '/')
                        . '(?![\p{L}\p{N}])/iu';

                    if (preg_match($pattern, $alternative)) {
                        $group[] = $this->normalizeIngredient($name);
                        break;
                    }
                }
            }

            $group = array_values(array_unique($group));

            // Bahan yang tidak dikenali tidak boleh dianggap cocok.
            $groups[] = !empty($group)
                ? $group
                : ['__unknown_ingredient__'];
        }

        return $groups;
    }

    /**
     * Ambil bahan dari relasi master atau teks resep lama.
     */
    private function getRecipeIngredientGroups(Recipe $recipe): array
    {
        $relations = $recipe->ingredientsList->pluck('name')->filter();

        if ($relations->isNotEmpty()) {
            return $relations->map(fn ($name) => [
                $this->normalizeIngredient($name),
            ])->all();
        }

        $raw = $recipe->ingredients ?? '';
        $decoded = json_decode($raw, true);

        if (is_array($decoded)) {
            $items = array_map(function ($item) {
                return is_array($item)
                    ? ($item['name'] ?? $item['ingredient'] ?? '')
                    : $item;
            }, $decoded);

            $raw = implode("\n", $items);
        }

        return $this->parseIngredientGroups((string) $raw);
    }

    /**
     * Hanya tampilkan resep jika semua bahan wajib tersedia.
     */
    private function findMatchingCatalogRecipes(string $message): array
    {
        $available = $this->extractIngredients($message);

        return Recipe::with(['category', 'ingredientsList'])
            ->get()
            ->filter(function (Recipe $recipe) use ($available) {
                $groups = $this->getRecipeIngredientGroups($recipe);

                if (empty($groups)) {
                    return false;
                }

                foreach ($groups as $alternatives) {
                    $matched = false;

                    foreach ($alternatives as $required) {
                        if (
                            $required !== '__unknown_ingredient__' &&
                            (
                                $this->isPantry($required) ||
                                $this->ingredientMatches($required, $available)
                            )
                        ) {
                            $matched = true;
                            break;
                        }
                    }

                    if (!$matched) {
                        return false;
                    }
                }

                return true;
            })
            ->take(2)
            ->map(function (Recipe $recipe) {
                $image = $recipe->image;

                if ($image && !str_starts_with($image, 'http')) {
                    $path = ltrim($image, '/');

                    $image = url(
                        str_starts_with($path, 'storage/') ||
                        str_starts_with($path, 'images/')
                            ? $path
                            : 'storage/' . $path
                    );
                }

                return [
                    'id' => $recipe->id,
                    'title' => $recipe->title,
                    'slug' => $recipe->slug,
                    'description' => trim(html_entity_decode(
                        strip_tags($recipe->description ?? ''),
                        ENT_QUOTES,
                        'UTF-8'
                    )),
                    'image' => $image,
                    'category' => $recipe->category->name ?? 'Umum',
                ];
            })
            ->values()
            ->all();
    }

    private function recordAiInteraction(
        string $prompt,
        string $reply,
        string $status,
        ?string $reason
    ): void {
        try {
            AiLog::create([
                'user_id' => auth('sanctum')->user()?->id,
                'prompt_bahan' => $prompt,
                'status_validasi' => $status,
                'alasan_penolakan' => $reason,
                'status_pemrosesan' => 'success',
                'response_preview' => mb_strimwidth($reply, 0, 180, '...'),
            ]);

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
        } catch (\Throwable $e) {
            Log::warning('Gagal menyimpan interaksi AI: ' . $e->getMessage());
        }
    }

    private function buildDatabaseContext(): string
    {
        return 'DAFTAR MASTER BAHAN RECIPEMATE: ' .
            Ingredient::pluck('name')->implode(', ');
    }

    private function buildStrictSystemPrompt(string $databaseContext): string
    {
        return <<<PROMPT
Kamu adalah RecipeMate AI, asisten memasak yang ramah dan praktis.

Backend sudah memeriksa katalog resep terlebih dahulu.
Jika tidak ada resep katalog yang cocok, buat rekomendasi resep baru.

ATURAN BAHAN:
- Gunakan bahan yang disebutkan pengguna.
- Bahan dasar yang boleh diasumsikan tersedia: minyak goreng, bawang merah, bawang putih, garam, gula, air, dan cabai.
- Jangan menganggap kecap, saus tiram, merica, kaldu bubuk, atau bahan utama lainnya tersedia jika tidak disebutkan.
- Jangan menambahkan bahan utama yang tidak dimiliki pengguna.
- Jika bahan tidak cukup, jelaskan dengan jujur.
- Bahan opsional harus diberi label opsional.

Gunakan bahasa Indonesia dan format:
## Nama Masakan
Deskripsi singkat.
### Bahan-bahan
### Cara Membuat

Jika pertanyaan tidak berkaitan dengan memasak atau bahan makanan, awali dengan [GUARDRAIL_REJECTED].

{$databaseContext}
PROMPT;
    }

    private function formatConversationPayload(
        string $systemPrompt,
        array $history,
        string $latestMessage
    ): array {
        $messages = [
            ['role' => 'system', 'content' => $systemPrompt],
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

    /**
     * Membuat draft resep untuk Admin.
     */
    public function generateDraft(Request $request): JsonResponse
    {
        $data = $request->validate([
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
                    'message' => 'Data kategori atau bahan masih kosong.',
                ], 422);
            }

            $prompt = <<<PROMPT
Buat draft resep berdasarkan ide admin: {$data['idea']}

KATEGORI:
{$categories->toJson(JSON_UNESCAPED_UNICODE)}

BAHAN:
{$ingredients->toJson(JSON_UNESCAPED_UNICODE)}

Gunakan hanya ID yang tersedia. Setiap bahan wajib memiliki ingredient_id, quantity, dan unit.
Keluarkan JSON saja dengan format:
{
 "title": "Nama resep",
 "description": "Deskripsi",
 "category_id": 1,
 "ingredients": [
   {"ingredient_id": 1, "quantity": "250", "unit": "gram"}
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
                            'content' => 'Keluarkan JSON valid saja.',
                        ],
                        [
                            'role' => 'user',
                            'content' => $prompt,
                        ],
                    ],
                    'temperature' => 0.3,
                    'response_format' => ['type' => 'json_object'],
                ]);

            if ($response->failed()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Gagal membuat draft resep.',
                ], 502);
            }

            $draft = json_decode(
                $response->json('choices.0.message.content'),
                true
            );

            if (
                !is_array($draft) ||
                empty($draft['title']) ||
                empty($draft['instructions']) ||
                empty($draft['ingredients']) ||
                empty($draft['category_id'])
            ) {
                return response()->json([
                    'success' => false,
                    'message' => 'Format draft dari AI tidak lengkap.',
                ], 502);
            }

            $category = $categories->firstWhere(
                'id',
                (int) $draft['category_id']
            );

            if (!$category) {
                return response()->json([
                    'success' => false,
                    'message' => 'Kategori tidak ditemukan.',
                ], 422);
            }

            $matchedIngredients = [];

            foreach ($draft['ingredients'] as $item) {
                $ingredient = $ingredients->firstWhere(
                    'id',
                    (int) ($item['ingredient_id'] ?? 0)
                );

                if (
                    !$ingredient ||
                    !isset($item['quantity'], $item['unit'])
                ) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Bahan draft tidak valid.',
                    ], 422);
                }

                $matchedIngredients[] = [
                    'ingredient_id' => $ingredient->id,
                    'name' => $ingredient->name,
                    'quantity' => (string) $item['quantity'],
                    'unit' => (string) $item['unit'],
                ];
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
                'line' => $e->getLine(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan saat membuat draft.',
            ], 500);
        }
    }
}