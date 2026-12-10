<?php

namespace App\Http\Controllers;

use App\Models\Ingredient;
use App\Models\Recipe;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class GenerateRecipeController extends Controller
{
    /**
     * Endpoint utama: Generate rekomendasi resep HANYA berdasarkan bahan yang diinput user
     * dan terintegrasi dengan data resep & bahan di database RecipeMate.
     */
    public function generate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => 'required|string|max:1000',
            'history' => 'nullable|array',
            'history.*.role' => 'required_with:history|string|in:user,assistant',
            'history.*.content' => 'required_with:history|string',
        ]);

        // 1. Ambil konteks data nyata dari database MySQL (RAG ringan)
        $databaseContext = $this->buildDatabaseContext();

        // 2. Susun system prompt ketat (hanya terima daftar bahan + prioritaskan database)
        $systemPrompt = $this->buildStrictSystemPrompt($databaseContext);

        // 3. Susun rangkaian pesan (System + History + Pesan Terbaru)
        $messages = $this->formatConversationPayload(
            $systemPrompt,
            $validated['history'] ?? [],
            $validated['message']
        );

        // 4. Kirim ke Groq API (model openai/gpt-oss-20b)
        $response = Http::withToken(env('GROQ_API_KEY'))
            ->timeout(30)
            ->post('https://api.groq.com/openai/v1/chat/completions', [
                'model' => 'openai/gpt-oss-20b',
                'messages' => $messages,
                'temperature' => 0.4,
            ]);

        if ($response->failed()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menghubungi layanan RecipeMate AI. Silakan coba beberapa saat lagi.',
            ], 502);
        }

        $reply = $response->json('choices.0.message.content', 'Maaf, tidak ada respons dari AI.');

        return response()->json([
            'status' => 'success',
            'data' => [
                'reply' => $reply,
            ],
        ]);
    }

    /**
     * Mengambil daftar master bahan dan resep beserta relasi bahannya dari database.
     */
    private function buildDatabaseContext(): string
    {
        $ingredients = Ingredient::pluck('name')->implode(', ');

        $recipes = Recipe::with(['category', 'ingredientsList'])
            ->get()
            ->map(function ($recipe) {
                $ingredientList = $recipe->ingredientsList
                    ->pluck('name')
                    ->implode(', ');

                $finalIngredients = $ingredientList ?: ($recipe->ingredients ?? '-');    
                $categoryName = $recipe->category->name ?? 'Umum';
                return "- **{$recipe->title}** [Kategori: {$categoryName}] | Bahan: {$finalIngredients}";
            })
            ->implode("\n");

        return "DAFTAR MASTER BAHAN DI DATABASE:\n"
            . ($ingredients ?: 'Belum ada data bahan.')
            . "\n\nDAFTAR RESEP TERSEDIA DI DATABASE RECIPEMATE:\n"
            . ($recipes ?: 'Belum ada data resep.');
    }

    /**
     * Membangun instruksi ketat agar AI HANYA memproses input berupa daftar bahan
     * dan memprioritaskan resep yang tersedia di database RecipeMate.
     */
    private function buildStrictSystemPrompt(string $databaseContext): string
    {
        return <<<PROMPT
Kamu adalah asisten memasak resmi untuk aplikasi **RecipeMate**.

TUGAS UTAMA & ATURAN KETAT (WAJIB DIPATUHI):
1. **VALIDASI INPUT HANYA DARI BAHAN:**
   - Kamu HANYA boleh memproses pesan jika pengguna menyebutkan **daftar bahan makanan** yang mereka miliki di dapur (contoh: "telur, bawang putih, kecap", "saya punya ayam dan kentang").
   - Jika pengguna hanya meminta resep berdasarkan nama masakan TANPA menyebutkan daftar bahan yang dimiliki (contoh: "aku pengen buat ayam kecap", "cara masak rendang", "buatkan resep nasi goreng") atau bertanya di luar topik memasak, **TOLAK DENGAN SOPAN**.
   - Format penolakan wajib:
     "Maaf, **RecipeMate AI** hanya dapat memberikan rekomendasi masakan berdasarkan **daftar bahan makanan** yang kamu miliki di dapur. Silakan sebutkan bahan-bahan apa saja yang tersedia ya! 🍳"

2. **INTEGRASI DATABASE RECIPEMATE (PRIORITAS UTAMA):**
   - Gunakan data database RecipeMate di bawah ini sebagai rujukan utama.
   - Cocokkan bahan yang disebutkan pengguna dengan **DAFTAR RESEP TERSEDIA DI DATABASE RECIPEMATE**.
   - Jika ada resep di database kita yang cocok (sebagian atau seluruh bahannya sesuai), **WAJIB rekomendasikan resep dari database RecipeMate tersebut terlebih dahulu** dengan menandai label **[Tersedia di Katalog RecipeMate]**, sebutkan bahan yang cocok, serta bahan tambahan (jika ada) yang diperlukan.
   - Jika tidak ada resep yang cocok di database kita, barulah kamu boleh menyusun 1–2 ide resep praktis menggunakan bahan-bahan yang disebutkan pengguna tersebut (dengan bumbu dasar dapur wajar seperti garam, gula, air, minyak).

3. **FORMAT JAWABAN:**
   - Gunakan bahasa Indonesia yang ramah, ringkas, dan terstruktur dengan Markdown (judul resep, daftar bahan, dan langkah singkat).

=== DATA DATABASE RECIPEMATE ===
{$databaseContext}
PROMPT;
    }

    /**
     * Menggabungkan system prompt, riwayat percakapan, dan pesan terbaru user.
     */
    private function formatConversationPayload(string $systemPrompt, array $history, string $latestMessage): array
    {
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
}
