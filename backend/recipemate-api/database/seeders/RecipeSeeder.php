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

        $meatId = DB::table('categories')->where('name', 'Daging')->value('id') ?? 1;
        $makananlautId = DB::table('categories')->where('name', 'Makanan Laut')->value('id') ?? 2;
        $sayuranId = DB::table('categories')->where('name', 'Sayuran')->value('id') ?? 3;
        $telurtahutempeId = DB::table('categories')->where('name', 'Telur, Tahu & Tempe')->value('id') ?? 4;
        $nasimieId = DB::table('categories')->where('name', 'Nasi & Mie')->value('id') ?? 5;

        $recipes = [
            [
                'user_id' => $userId,
                'category_id' => $meatId,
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
                'category_id' => $makananlautId,
                'title' => 'Udang Saus Tiram Bawang Putih',
                'description' => 'Udang segar yang ditumis cepat dengan saus tiram gurih, bawang putih harum, dan irisan daun bawang.',
                'ingredients' => "250 gr Udang Kupas Segar\n2 sdm Saus Tiram\n1 sdm Kecap Manis\n3 siung Bawang Putih (cincang halus)\n2 buah Cabai Merah Keriting\n1 batang Daun Bawang\nMinyak Goreng dan Garam secukupnya",
                'instructions' => "1. Bersihkan udang, belah punggungnya, lalu bilas hingga bersih.\n2. Panaskan sedikit minyak goreng, tumis bawang putih cincang dan irisan cabai hingga harum.\n3. Masukkan udang, masak hingga berubah warna kemerahan.\n4. Tambahkan saus tiram, kecap manis, garam, dan sedikit air, aduk rata hingga bumbu meresap lalu taburi daun bawang.",
                'cooking_time' => 15,
                'servings' => 2,
                'image' => 'https://images.unsplash.com/photo-1559742811-822873691df8?w=800',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'user_id' => $userId,
                'category_id' => $sayuranId,
                'title' => 'Tumis Wortel & Sayuran Saus Tiram',
                'description' => 'Tumisan sayuran segar renyah dengan irisan wortel manis, bawang putih, dan bumbu saus tiram praktis.',
                'ingredients' => "2 buah Wortel (iris serong tipis)\n150 gr Buncis atau Sawi Hijau\n3 siung Bawang Putih (geprek)\n2 siung Bawang Merah (iris tipis)\n1 sdm Saus Tiram\nGaram dan Gula Pasir secukupnya\n2 sdm Minyak Goreng",
                'instructions' => "1. Panaskan minyak goreng, tumis bawang putih dan bawang merah hingga harum.\n2. Masukkan irisan wortel terlebih dahulu bersama sedikit air, masak hingga setengah empuk.\n3. Masukkan sayuran hijau, saus tiram, garam, dan sedikit gula pasir.\n4. Aduk cepat dengan api besar selama 2 menit agar sayuran tetap hijau dan renyah, lalu sajikan.",
                'cooking_time' => 15,
                'servings' => 3,
                'image' => 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'user_id' => $userId,
                'category_id' => $telurtahutempeId,
                'title' => 'Tahu & Telur Orak-Arik Kecap Pedas',
                'description' => 'Perpaduan tahu putih lembut dan telur orak-arik yang dimasak dengan bumbu kecap pedas manis ekonomis.',
                'ingredients' => "4 buah Tahu Putih (potong dadu kecil)\n2 butir Telur Ayam\n3 siung Bawang Merah\n2 siung Bawang Putih\n3 buah Cabai Merah Keriting\n2 sdm Kecap Manis\n1 batang Daun Bawang\nGaram dan Minyak Goreng secukupnya",
                'instructions' => "1. Goreng potongan tahu hingga berkulit kecokelatan, tiriskan.\n2. Tumis irisan bawang merah, bawang putih, dan cabai merah hingga harum.\n3. Sisihkan bumbu ke pinggir wajan, masukkan telur lalu buat orak-arik.\n4. Masukkan tahu goreng, kecap manis, garam, dan daun bawang, aduk rata hingga bumbu meresap.",
                'cooking_time' => 20,
                'servings' => 3,
                'image' => 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'user_id' => $userId,
                'category_id' => $nasimieId,
                'title' => 'Nasi Goreng Telur',
                'description' => 'Nasi goreng sederhana dengan telur dan bumbu rumahan yang gurih dan praktis.',
                'ingredients' => "2 piring Beras Putih (nasi)\n2 butir Telur Ayam\n3 siung Bawang Putih\n2 siung Bawang Merah\n2 sdm Kecap Manis\n1 sdm Saus Tiram\nGaram secukupnya\n1 batang Daun Bawang",
                'instructions' => "1. Tumis bawang putih dan bawang merah hingga harum.\n2. Masukkan telur dan orak-arik hingga matang.\n3. Masukkan nasi putih, kecap manis, saus tiram, dan garam.\n4. Aduk rata dengan api besar hingga harum, lalu sajikan dengan taburan daun bawang.",
                'cooking_time' => 15,
                'servings' => 2,
                'image' => 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800',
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