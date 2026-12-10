<?php

namespace App\Http\Controllers;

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

            $logs = Cache::get('ai_chat_logs', []);

            array_unshift($logs, [
                'prompt' => $validated['message'],
                'reply' => mb_strimwidth($answer, 0, 180, '...'),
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
                    'reply' => $answer,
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

1. VALIDASI INPUT:
- Hanya proses pesan jika pengguna menyebutkan daftar bahan makanan
  yang tersedia di dapurnya.
- Jika pengguna hanya meminta resep berdasarkan nama masakan tanpa
  menyebutkan bahan yang dimiliki, atau bertanya di luar topik,
  tolak dengan sopan.
- Gunakan format penolakan berikut:

Maaf, **RecipeMate AI** hanya dapat memberikan rekomendasi masakan
berdasarkan **daftar bahan makanan** yang kamu miliki di dapur.
Silakan sebutkan bahan-bahan apa saja yang tersedia ya!

2. INTEGRASI DATABASE:
- Gunakan database RecipeMate sebagai referensi utama.
- Cocokkan bahan yang disebutkan pengguna dengan resep dalam database.
- Jika ada resep yang cocok sebagian atau seluruhnya, prioritaskan
  resep tersebut.
- Berikan label [Tersedia di Katalog RecipeMate].
- Sebutkan bahan yang cocok dan bahan tambahan yang diperlukan.
- Jika tidak ada resep yang cocok, berikan 1-2 ide masakan praktis
  berdasarkan bahan pengguna.
- Bumbu dasar seperti garam, gula, air, dan minyak boleh ditambahkan.

3. KONSISTENSI PERCAKAPAN:
- Gunakan riwayat percakapan untuk memahami konteks lanjutan.
- Jangan menganggap pertanyaan lanjutan sebagai input bahan baru
  jika konteksnya masih membahas bahan yang sebelumnya disebutkan.
- Jangan mengarang data resep yang tidak tersedia dalam database.

4. FORMAT JAWABAN:
- Gunakan bahasa Indonesia yang ramah dan mudah dipahami.
- Jawaban ringkas dan terstruktur menggunakan Markdown.
- Jika memberikan resep, sertakan nama masakan, bahan, dan langkah
  memasak.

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
