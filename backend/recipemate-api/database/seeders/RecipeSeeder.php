<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RecipeSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();
        $userId = DB::table('users')->value('id') ?? 1;

        $breakfastId = DB::table('categories')->where('name', 'Breakfast')->value('id') ?? 1;
        $lunchId = DB::table('categories')->where('name', 'Lunch')->value('id') ?? 2;
        $dinnerId = DB::table('categories')->where('name', 'Dinner')->value('id') ?? 3;
        $dessertId = DB::table('categories')->where('name', 'Dessert')->value('id') ?? 4;

        $recipes = [
            [
                'user_id' => $userId,
                'category_id' => $breakfastId,
                'title' => 'Nasi Goreng Telur',
                'description' => 'Nasi goreng sederhana dengan telur dan bumbu rumahan yang gurih dan praktis untuk sarapan.',
                'ingredients' => "2 piring Beras Putih (nasi)\n2 butir Telur Ayam\n3 siung Bawang Putih\n2 siung Bawang Merah\n2 sdm Kecap Manis\n1 sdm Saus Tiram\nGaram secukupnya\n1 batang Daun Bawang",
                'instructions' => "1. Tumis bawang putih dan bawang merah hingga harum.\n2. Masukkan telur dan orak-arik hingga matang.\n3. Masukkan nasi putih, kecap manis, saus tiram, dan garam.\n4. Aduk rata dengan api besar hingga harum, lalu sajikan dengan taburan daun bawang.",
                'cooking_time' => 15,
                'servings' => 2,
                'image' => 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'user_id' => $userId,
                'category_id' => $lunchId,
                'title' => 'Ayam Kecap Pedas Manis',
                'description' => 'Potongan daging ayam fillet empuk yang dimasak dengan bumbu kecap manis dan cabai merah.',
                'ingredients' => "300 gr Daging Ayam Fillet\n4 sdm Kecap Manis\n1 sdm Saus Tiram\n3 buah Cabai Merah Keriting\n3 siung Bawang Merah\n2 siung Bawang Putih\nGaram dan Gula Pasir secukupnya",
                'instructions' => "1. Marinasi daging ayam fillet dengan sedikit garam dan bawang putih halus selama 10 menit.\n2. Tumis ayam hingga berubah warna kecokelatan.\n3. Masukkan irisan cabai merah, bawang merah, kecap manis, saus tiram, dan sedikit air.\n4. Masak hingga kuah mengental dan bumbu meresap sempurna.",
                'cooking_time' => 25,
                'servings' => 3,
                'image' => 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=800',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'user_id' => $userId,
                'category_id' => $dinnerId,
                'title' => 'Sup Ayam Wortel Hangat',
                'description' => 'Sup bening segar berisi potongan daging ayam fillet, wortel manis, dan daun bawang.',
                'ingredients' => "250 gr Daging Ayam Fillet\n2 buah Wortel\n3 siung Bawang Putih\n1 batang Daun Bawang\nGaram secukupnya\n1/2 sdt Gula Pasir",
                'instructions' => "1. Didihkan air di dalam panci lalu masukkan potongan daging ayam fillet.\n2. Masukkan bawang putih geprek dan potongan wortel, masak hingga wortel empuk.\n3. Bumbui dengan garam dan sedikit gula pasir sesuai selera.\n4. Taburkan irisan daun bawang sesaat sebelum diangkat.",
                'cooking_time' => 30,
                'servings' => 4,
                'image' => 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'user_id' => $userId,
                'category_id' => $dessertId,
                'title' => 'Puding Cokelat Susu Lembut',
                'description' => 'Hidangan penutup cokelat creamy yang manis dan dingin untuk menemani waktu santai.',
                'ingredients' => "500 ml Susu Cair Full Cream\n3 sdm Bubuk Cokelat\n4 sdm Gula Pasir\n1 bungkus agar-agar bubuk bening",
                'instructions' => "1. Campurkan susu cair full cream, bubuk cokelat, agar-agar, dan gula pasir ke dalam panci.\n2. Aduk rata di atas api kecil hingga larut sempurna dan mulai mendidih.\n3. Tuang ke dalam cetakan dan biarkan uap panasnya hilang.\n4. Simpan di kulkas selama 2 jam sebelum disajikan.",
                'cooking_time' => 20,
                'servings' => 4,
                'image' => 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800',
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        foreach ($recipes as $recipe) {
            DB::table('recipes')->updateOrInsert(
                ['title' => $recipe['title']],
                $recipe
            );
        }
    }
}