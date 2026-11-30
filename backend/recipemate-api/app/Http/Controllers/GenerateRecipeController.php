<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GenerateRecipeController extends Controller
{
    public function generate(Request $request)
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
}
