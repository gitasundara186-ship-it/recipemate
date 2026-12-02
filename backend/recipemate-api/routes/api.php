<?php

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Route;
use App\Models\User;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\RecipeController;
use App\Http\Controllers\IngredientController;
use App\Http\Controllers\FavoriteController;
use App\Http\Controllers\GenerateRecipeController;
use App\Http\Controllers\AuthController;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::get('/categories', [CategoryController::class, 'index']);
Route::post('/categories', [CategoryController::class, 'store']);
Route::delete('/categories/{id}', [CategoryController::class, 'destroy']);

Route::get('/recipes', [RecipeController::class, 'index']);
Route::post('/recipes', [RecipeController::class, 'store']);
Route::get('/recipes/{id}', [RecipeController::class, 'show']);
Route::put('/recipes/{id}', [RecipeController::class, 'update']);
Route::delete('/recipes/{id}', [RecipeController::class, 'destroy']);

Route::get('/ingredients', [IngredientController::class, 'index']);
Route::post('/ingredients', [IngredientController::class, 'store']);
Route::delete('/ingredients/{id}', [IngredientController::class, 'destroy']);

Route::post('/generate-recipe', [GenerateRecipeController::class, 'generate']);

// Route Admin (Data Pengguna & Riwayat AI)
Route::get('/users', function () {
    return response()->json([
        'success' => true,
        'data' => User::latest()->get(),
    ]);
});

Route::delete('/users/{id}', function ($id) {
    User::findOrFail($id)->delete();
    return response()->json([
        'success' => true,
        'message' => 'Pengguna berhasil dihapus',
    ]);
});

Route::get('/ai-histories', function () {
    return response()->json([
        'success' => true,
        'data' => Cache::get('ai_chat_logs', []),
    ]);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/favorites', [FavoriteController::class, 'index']);
    Route::post('/favorites', [FavoriteController::class, 'store']);
    Route::delete('/favorites/{id}', [FavoriteController::class, 'destroy']);
});