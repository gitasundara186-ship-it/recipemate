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

// PUBLIC: tidak perlu login
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/recipes', [RecipeController::class, 'index']);
Route::get('/recipes/{slug}', [RecipeController::class, 'show']);
Route::get('/ingredients', [IngredientController::class, 'index']);

// Chat AI tetap publik
Route::post('/generate-recipe', [GenerateRecipeController::class, 'generate']);

// USER LOGIN: harus sudah login
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/favorites', [FavoriteController::class, 'index']);
    Route::post('/favorites', [FavoriteController::class, 'store']);
    Route::delete('/favorites/{id}', [FavoriteController::class, 'destroy']);
});

// ADMIN: harus login dan memiliki role admin
Route::middleware(['auth:sanctum', 'admin'])->group(function () {
    Route::post('/categories', [CategoryController::class, 'store']);
    Route::delete('/categories/{id}', [CategoryController::class, 'destroy']);

    Route::post('/recipes', [RecipeController::class, 'store']);
    Route::put('/recipes/{slug}', [RecipeController::class, 'update']);
    Route::delete('/recipes/{slug}', [RecipeController::class, 'destroy']);

    Route::post('/ingredients', [IngredientController::class, 'store']);
    Route::delete('/ingredients/{id}', [IngredientController::class, 'destroy']);
    Route::post('/admin/generate-recipe-draft', [GenerateRecipeController::class, 'generateDraft']);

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
    $logs = \App\Models\AiLog::with('user')
        ->latest()
        ->get();

    return response()->json([
        'success' => true,
        'data' => $logs,
    ]);
});
});
