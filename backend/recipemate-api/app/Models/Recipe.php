<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;

class Recipe extends Model
{
    protected $fillable = [
        'user_id',
        'category_id',
        'title',
        'slug',
        'description',
        'ingredients',
        'instructions',
        'cooking_time',
        'servings',
        'image',
    ];

    protected static function booted(): void
    {
        // Membuat slug otomatis ketika resep baru ditambahkan
        static::creating(function ($recipe) {
            $recipe->slug = static::generateUniqueSlug(
                $recipe->title
            );
        });

        // Memperbarui slug jika judul resep berubah
        static::updating(function ($recipe) {
            if ($recipe->isDirty('title')) {
                $recipe->slug = static::generateUniqueSlug(
                    $recipe->title,
                    $recipe->id
                );
            }
        });
    }

    /**
     * Membuat slug unik berdasarkan judul resep.
     */
    protected static function generateUniqueSlug(
        string $title,
        ?int $ignoreId = null
    ): string {
        $baseSlug = Str::slug($title);

        // Antisipasi judul yang tidak menghasilkan slug
        if (empty($baseSlug)) {
            $baseSlug = 'resep';
        }

        $slug = $baseSlug;
        $counter = 2;

        while (
            static::where('slug', $slug)
                ->when(
                    $ignoreId,
                    fn ($query) => $query->where('id', '!=', $ignoreId)
                )
                ->exists()
        ) {
            $slug = $baseSlug . '-' . $counter;
            $counter++;
        }

        return $slug;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function ingredientsList(): BelongsToMany
    {
        return $this->belongsToMany(
            Ingredient::class,
            'recipe_ingredients'
        )->withTimestamps();
    }
}
