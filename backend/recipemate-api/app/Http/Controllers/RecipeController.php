<?php

namespace App\Http\Controllers;

use App\Models\Recipe;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class RecipeController extends Controller
{
    public function index()
    {
        $recipes = Recipe::with('category')
            ->latest()
            ->paginate(50);

        return response()->json([
            'success' => true,
            'data' => $recipes,
        ]);
    }

    public function store(Request $request)
    {
        // Validasi data utama resep.
        $validated = $request->validate([
            'user_id' => 'nullable|exists:users,id',
            'category_id' => 'nullable|exists:categories,id',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'ingredients' => 'required|string',
            'instructions' => 'required|string',
            'cooking_time' => 'nullable|integer|min:1',
            'servings' => 'nullable|integer|min:1',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:2048',
            'ingredient_items' => 'nullable|json',
        ]);

        // Siapkan bahan terstruktur jika dikirim dari frontend.
        $ingredientItems = [];

        if ($request->filled('ingredient_items')) {
            $ingredientItems = json_decode(
                $request->input('ingredient_items'),
                true
            );

            // Validasi struktur data bahan.
            Validator::make(
                ['ingredient_items' => $ingredientItems],
                [
                    'ingredient_items' => 'required|array|min:1',
                    'ingredient_items.*.ingredient_id' => [
                        'required',
                        'integer',
                        'distinct',
                        'exists:ingredients,id',
                    ],
                    'ingredient_items.*.quantity' => 'required|string',
                    'ingredient_items.*.unit' => 'required|string',
                ]
            )->validate();
        }

        // Simpan gambar jika tersedia.
        if ($request->hasFile('image')) {
            $validated['image'] = $request->file('image')
                ->store('recipes', 'public');
        }

        // Jangan masukkan ingredient_items ke tabel recipes.
        unset($validated['ingredient_items']);

        // Simpan resep dan relasi bahan dalam satu transaksi.
        $recipe = DB::transaction(function () use (
            $validated,
            $ingredientItems
        ) {
            $recipe = Recipe::create($validated);

            if (!empty($ingredientItems)) {
                $syncData = [];

                foreach ($ingredientItems as $item) {
                    $syncData[$item['ingredient_id']] = [
                        'quantity' => $item['quantity'],
                        'unit' => $item['unit'],
                    ];
                }

                $recipe->ingredientsList()->sync($syncData);
            }

            return $recipe->load([
                'category',
                'ingredientsList',
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Resep berhasil ditambahkan',
            'data' => $recipe,
        ], 201);
    }

    public function show($id)
    {
        $recipe = Recipe::with([
            'category',
            'ingredientsList',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $recipe,
        ]);
    }

    public function update(Request $request, $id)
    {
        $recipe = Recipe::findOrFail($id);

        $validated = $request->validate([
            'category_id' => 'nullable|exists:categories,id',
            'title' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'ingredients' => 'sometimes|required|string',
            'instructions' => 'sometimes|required|string',
            'cooking_time' => 'nullable|integer|min:1',
            'servings' => 'nullable|integer|min:1',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:2048',
        ]);

        if ($request->hasFile('image')) {
            if (
                $recipe->image &&
                Storage::disk('public')->exists($recipe->image)
            ) {
                Storage::disk('public')->delete($recipe->image);
            }

            $validated['image'] = $request->file('image')
                ->store('recipes', 'public');
        }

        $recipe->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Resep berhasil diperbarui',
            'data' => $recipe,
        ]);
    }

    public function destroy($id)
    {
        $recipe = Recipe::findOrFail($id);

        if (
            $recipe->image &&
            Storage::disk('public')->exists($recipe->image)
        ) {
            Storage::disk('public')->delete($recipe->image);
        }

        $recipe->delete();

        return response()->json([
            'success' => true,
            'message' => 'Resep berhasil dihapus',
        ]);
    }
}
