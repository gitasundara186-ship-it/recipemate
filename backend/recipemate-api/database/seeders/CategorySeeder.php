<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Category;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'name' => 'Daging',
                'description' => 'Resep untuk masakan berbahan dasar daging',
            ],
            [
                'name' => 'Makanan Laut',
                'description' => 'Resep untuk masakan berbahan dasar makanan laut',
            ],
            [
                'name' => 'Sayuran',
                'description' => 'Resep untuk masakan sayuran',
            ],
            [
                'name' => 'Telur, Tahu & Tempe',
                'description' => 'Resep untuk masakan berbahan dasar telur, tahu, dan tempe',
            ],
            [
                'name' => 'Nasi & Mie',
                'description' => 'Resep untuk masakan berbahan dasar nasi & mie',
            ],
        ];

        foreach ($categories as $category) {
            Category::firstOrCreate(
                ['name' => $category['name']],
                ['description' => $category['description']]
            );
        }
    }
}
