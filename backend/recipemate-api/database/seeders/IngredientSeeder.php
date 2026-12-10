<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class IngredientSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        $ingredients = [
            'Beras Putih',
            'Telur Ayam',
            'Daging Ayam Fillet',
            'Bawang Merah',
            'Bawang Putih',
            'Cabai Merah Keriting',
            'Kecap Manis',
            'Saus Tiram',
            'Garam',
            'Gula Pasir',
            'Minyak Goreng',
            'Wortel',
            'Daun Bawang',
            'Susu Cair Full Cream',
            'Bubuk Cokelat',
            'Tahu Putih',
            'Tempe',
            'Udang Segar',
        ];

        foreach ($ingredients as $name) {
            DB::table('ingredients')->updateOrInsert(
                ['name' => $name],
                ['created_at' => $now, 'updated_at' => $now]
            );
        }
    }
}
