<?php

namespace App\Http\Controllers;

use App\Models\Favorite;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    public function index(Request $request)
    {
        $favorites = $request->user()
            ->favorites()
            ->with('recipe.category', 'recipe.ingredientsList')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $favorites,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'recipe_id' => 'required|exists:recipes,id',
        ]);

        $favorite = $request->user()
            ->favorites()
            ->firstOrCreate([
                'recipe_id' => $validated['recipe_id'],
            ]);

        $favorite->load('recipe.category');

        return response()->json([
            'success' => true,
            'message' => 'Resep berhasil ditambahkan ke favorit.',
            'data' => $favorite,
        ], 201);
    }

    public function destroy(Request $request, $id)
    {
        $favorite = $request->user()
            ->favorites()
            ->findOrFail($id);

        $favorite->delete();

        return response()->json([
            'success' => true,
            'message' => 'Resep berhasil dihapus dari favorit.',
        ]);
    }
}
