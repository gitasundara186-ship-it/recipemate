<?php

namespace App\Http\Controllers;

use App\Models\Recipe;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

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

        $validated['slug'] = $this->generateUniqueSlug($validated['title']);

        $ingredientItems = [];

        if ($request->filled('ingredient_items')) {
            $ingredientItems = json_decode(
                $request->input('ingredient_items'),
                true
            );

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

        if ($request->hasFile('image')) {
            $validated['image'] = $request->file('image')
                ->store('recipes', 'public');
        }

        unset($validated['ingredient_items']);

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

    public function show($slug)
    {
        $recipe = $this->findRecipeBySlugOrFallback((string) $slug, true);

        return response()->json([
            'success' => true,
            'data' => $recipe,
        ]);
    }

    public function update(Request $request, $slug)
    {
        $recipe = $this->findRecipeBySlugOrFallback((string) $slug, false);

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

        if (isset($validated['title']) && empty($recipe->slug)) {
            $validated['slug'] = $this->generateUniqueSlug($validated['title'], $recipe->id);
        }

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

    public function destroy($slug)
    {
        $recipe = $this->findRecipeBySlugOrFallback((string) $slug, false);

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

    /**
     * Mencari resep berdasarkan kolom slug, ID, atau hasil slug dari title.
     */
    private function findRecipeBySlugOrFallback(string $slug, bool $withRelations = false): Recipe
    {
        $query = $withRelations
            ? Recipe::with(['category', 'ingredientsList'])
            : Recipe::query();

        $recipe = (clone $query)
            ->where('slug', $slug)
            ->when(is_numeric($slug), fn ($q) => $q->orWhere('id', (int) $slug))
            ->first();

        if (!$recipe) {
            $recipe = (clone $query)
                ->get()
                ->first(fn ($item) => Str::slug($item->title) === $slug);
        }

        if (!$recipe) {
            abort(404, 'Resep tidak ditemukan.');
        }

        return $recipe;
    }

    /**
     * Membuat slug unik dari judul resep.
     */
    private function generateUniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $baseSlug = Str::slug($title);
        $slug = $baseSlug;
        $counter = 2;

        while (
            Recipe::where('slug', $slug)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
