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
                'name' => 'Breakfast',
                'description' => 'Resep untuk sarapan',
            ],
            [
                'name' => 'Lunch',
                'description' => 'Resep untuk makan siang',
            ],
            [
                'name' => 'Dinner',
                'description' => 'Resep untuk makan malam',
            ],
            [
                'name' => 'Dessert',
                'description' => 'Resep makanan penutup',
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
