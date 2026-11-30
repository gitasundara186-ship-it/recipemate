<?php

namespace App\Http\Controllers;

use App\Models\Favorite;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    public function index()
    {
        $favorites = Favorite::where('user_id', 1)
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
            'user_id' => 'required|exists:users,id',
            'recipe_id' => 'required|exists:recipes,id',
        ]);

        $favorite = Favorite::firstOrCreate($validated);

        return response()->json([
            'success' => true,
            'message' => 'Resep berhasil ditambahkan ke favorit',
            'data' => $favorite,
        ], 201);
    }

    public function destroy($id)
    {
        $favorite = Favorite::findOrFail($id);
        $favorite->delete();

        return response()->json([
            'success' => true,
            'message' => 'Resep berhasil dihapus dari favorit',
        ]);
    }
}
