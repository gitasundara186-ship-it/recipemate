<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GenerateRecipeController extends Controller
{
    public function generate(Request $request)
    {
        $apiKey = config('services.groq.key');

        if (!$apiKey) {
            return response()->json([
                'success' => false,
                'message' => 'Groq API Key belum dikonfigurasi.',
            ], 500);
        }

        // Mode 1: Chat Interaktif (kode terbaru temanmu)
        if ($request->has('message')) {
            $validated = $request->validate([
                'message' => 'required|string|max:1000',
                'history' => 'nullable|array|max:20',
                'history.*.role' => 'required|in:user,assistant',
                'history.*.content' => 'required|string|max:3000',
            ]);

            $messages = [
                [
                    'role' => 'system',
                    'content' => 'Kamu adalah RecipeMate AI, asisten memasak yang ramah dan membantu. Gunakan bahasa Indonesia yang natural. Tugasmu membantu pengguna menemukan resep berdasarkan bahan yang tersedia, menjelaskan cara memasak, memberikan alternatif bahan, dan menjawab pertanyaan seputar masakan. Jika pengguna menyebutkan bahan makanan, berikan rekomendasi resep yang sesuai. Jawablah pertanyaan lanjutan dengan memperhatikan riwayat percakapan. Jangan mengarang informasi yang tidak relevan. Jika pengguna bertanya di luar topik memasak atau resep, arahkan kembali dengan sopan ke topik tersebut. Gunakan format teks biasa yang mudah dibaca, bukan JSON.'
                ],
            ];

            foreach ($validated['history'] ?? [] as $message) {
                $messages[] = [
                    'role' => $message['role'],
                    'content' => $message['content'],
                ];
            }

            $messages[] = [
                'role' => 'user',
                'content' => $validated['message'],
            ];

            try {
                $response = Http::withToken($apiKey)
                    ->timeout(90)
                    ->post('https://api.groq.com/openai/v1/chat/completions', [
                        'model' => 'openai/gpt-oss-20b',
                        'messages' => $messages,
                        'temperature' => 0.7,
                    ]);

                if ($response->failed()) {
                    Log::error('Groq Chat Error', [
                        'status' => $response->status(),
                        'response' => $response->json(),
                    ]);

                    return response()->json([
                        'success' => false,
                        'message' => 'Gagal mendapatkan jawaban dari AI.',
                        'error' => $response->json('error.message'),
                    ], 502);
                }

                $answer = $response->json('choices.0.message.content');

                if (!$answer) {
                    return response()->json([
                        'success' => false,
                        'message' => 'AI tidak memberikan jawaban.',
                    ], 502);
                }

                // Catat log ringkas untuk halaman Admin Riwayat AI
                $logs = Cache::get('ai_chat_logs', []);
                array_unshift($logs, [
                    'prompt' => $validated['message'],
                    'reply' => mb_strimwidth($answer, 0, 180, '...'),
                    'time' => now()->format('d M Y H:i'),
                ]);
                Cache::put('ai_chat_logs', array_slice($logs, 0, 50), now()->addDays(30));

                return response()->json([
                    'success' => true,
                    'message' => 'AI berhasil memberikan jawaban.',
                    'data' => [
                        'reply' => $answer,
                    ],
                ]);
            } catch (\Throwable $e) {
                Log::error('RecipeMate Chat Error: ' . $e->getMessage());

                return response()->json([
                    'success' => false,
                    'message' => 'Terjadi kesalahan saat menghubungi AI.',
                ], 500);
            }
        }

        // Mode 2: Fallback Generate Resep JSON (kode lamamu)
        $validated = $request->validate([
            'ingredients' => 'required|string|max:1000',
        ]);

        try {
            $response = Http::withToken($apiKey)
                ->timeout(90)
                ->post('https://api.groq.com/openai/v1/chat/completions', [
                    'model' => 'openai/gpt-oss-20b',
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => 'Kamu adalah AI chef untuk aplikasi RecipeMate. Buat satu resep masakan berdasarkan bahan yang diberikan pengguna. Gunakan bahasa Indonesia. Kembalikan hanya JSON valid tanpa markdown dengan struktur: {"title":"nama resep","description":"deskripsi singkat","ingredients":["takaran dan nama bahan"],"instructions":["langkah memasak"],"cooking_time":20,"servings":2}. cooking_time harus angka dalam menit dan servings berupa angka. Gunakan bahan yang tersedia sebagai bahan utama. Boleh menambahkan bumbu dasar yang wajar. Jangan membuat resep yang tidak berkaitan dengan bahan pengguna.'
                        ],
                        [
                            'role' => 'user',
                            'content' => 'Buatkan satu resep dari bahan berikut: '
                                . $validated['ingredients']
                                . '. Kembalikan hasil dalam format JSON yang valid.'
                        ],
                    ],
                    'temperature' => 0.5,
                    'response_format' => [
                        'type' => 'json_object',
                    ],
                ]);

            if ($response->failed()) {
                Log::error('Groq API Error', [
                    'status' => $response->status(),
                    'response' => $response->json(),
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Gagal membuat resep menggunakan AI.',
                    'error' => $response->json('error.message'),
                ], 502);
            }

            $output = $response->json('choices.0.message.content');
            $cleanOutput = preg_replace('/^```(?:json)?\s*|\s*```$/m', '', trim($output));
            $recipe = json_decode($cleanOutput, true);

            if (
                !is_array($recipe) ||
                !isset(
                    $recipe['title'],
                    $recipe['description'],
                    $recipe['ingredients'],
                    $recipe['instructions'],
                    $recipe['cooking_time'],
                    $recipe['servings']
                ) ||
                !is_array($recipe['ingredients']) ||
                !is_array($recipe['instructions'])
            ) {
                Log::warning('Raw AI Output Invalid:', ['output' => $output]);

                return response()->json([
                    'success' => false,
                    'message' => 'Format resep dari AI tidak valid.',
                ], 502);
            }

            return response()->json([
                'success' => true,
                'message' => 'Resep berhasil dibuat oleh AI.',
                'data' => $recipe,
            ]);
        } catch (\Throwable $e) {
            Log::error('Generate Recipe Error: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan saat menghubungi AI.',
            ], 500);
        }
    }
}