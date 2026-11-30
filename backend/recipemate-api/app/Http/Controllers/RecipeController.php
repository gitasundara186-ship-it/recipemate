<?php

namespace App\Http\Controllers;

use App\Models\Recipe;
use Illuminate\Http\Request;

class RecipeController extends Controller
{
    public function index()
    {
        $recipes = Recipe::with('category')
            ->latest()
            ->paginate(10);

        return response()->json([
            'success' => true,
            'data' => $recipes,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'nullable|exists:users,id',
            'category_id' => 'nullable|exists:categories,id',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'ingredients' => 'required|string',
            'instructions' => 'required|string',
            'cooking_time' => 'nullable|integer|min:1',
            'servings' => 'nullable|integer|min:1',
            'image' => 'nullable|string',
        ]);

        $recipe = Recipe::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Resep berhasil ditambahkan',
            'data' => $recipe,
        ], 201);
    }

    public function show($id)
    {
        $recipe = Recipe::with(['category', 'ingredientsList'])
            ->findOrFail($id);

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
            'image' => 'nullable|string',
        ]);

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
        $recipe->delete();

        return response()->json([
            'success' => true,
            'message' => 'Resep berhasil dihapus',
        ]);
    }
}
