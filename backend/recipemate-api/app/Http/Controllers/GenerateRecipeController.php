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
            'ingredients' => 'required|string|max:1000',
        ]);

        $apiKey = config('services.groq.key');

        if (!$apiKey) {
            return response()->json([
                'success' => false,
                'message' => 'Groq API Key belum dikonfigurasi.',
            ], 500);
        }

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
                    'temperature' => 0.7,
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

            $recipe = json_decode($output, true);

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
