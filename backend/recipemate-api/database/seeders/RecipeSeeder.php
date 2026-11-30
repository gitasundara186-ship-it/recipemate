<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Recipe;
use App\Models\Category;

class RecipeSeeder extends Seeder
{
    public function run(): void
    {
        $recipes = [
            [
                'category' => 'Breakfast',
                'title' => 'Nasi Goreng Telur',
                'description' => 'Nasi goreng sederhana dengan telur dan bumbu rumahan.',
                'ingredients' => 'Nasi putih, telur, bawang putih, kecap manis, garam, minyak goreng',
                'instructions' => '1. Tumis bawang putih hingga harum. 2. Masukkan telur dan orak-arik. 3. Masukkan nasi dan bumbu. 4. Aduk hingga matang.',
                'cooking_time' => 15,
                'servings' => 1,
            ],
            [
                'category' => 'Lunch',
                'title' => 'Ayam Kecap',
                'description' => 'Olahan ayam dengan bumbu kecap manis yang gurih.',
                'ingredients' => 'Ayam, bawang merah, bawang putih, kecap manis, garam, merica',
                'instructions' => '1. Tumis bawang merah dan bawang putih. 2. Masukkan ayam. 3. Tambahkan kecap dan bumbu. 4. Masak hingga ayam matang.',
                'cooking_time' => 30,
                'servings' => 2,
            ],
            [
                'category' => 'Dinner',
                'title' => 'Sup Sayur',
                'description' => 'Sup hangat dengan aneka sayuran yang sederhana.',
                'ingredients' => 'Wortel, kentang, kol, daun bawang, bawang putih, garam',
                'instructions' => '1. Rebus air hingga mendidih. 2. Masukkan wortel dan kentang. 3. Tambahkan kol dan bumbu. 4. Masak hingga sayuran empuk.',
                'cooking_time' => 25,
                'servings' => 2,
            ],
            [
                'category' => 'Dessert',
                'title' => 'Puding Cokelat',
                'description' => 'Puding cokelat lembut sebagai hidangan penutup.',
                'ingredients' => 'Bubuk agar-agar, susu cair, gula, bubuk cokelat',
                'instructions' => '1. Campurkan semua bahan dalam panci. 2. Aduk hingga mendidih. 3. Tuang ke cetakan. 4. Dinginkan hingga mengeras.',
                'cooking_time' => 20,
                'servings' => 4,
            ],
        ];

        foreach ($recipes as $data) {
            $category = Category::where('name', $data['category'])->first();

            Recipe::firstOrCreate(
                ['title' => $data['title']],
                [
                    'category_id' => $category->id,
                    'description' => $data['description'],
                    'ingredients' => $data['ingredients'],
                    'instructions' => $data['instructions'],
                    'cooking_time' => $data['cooking_time'],
                    'servings' => $data['servings'],
                ]
            );
        }
    }
}
