<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // Akun User standar untuk pengujian
        User::firstOrCreate(
            ['email' => 'userbiasa@example.com'],
            [
                'name' => 'Test User',
                'password' => Hash::make('password123'),
                'role' => 'user',
            ]
        );

        // Akun Admin bawaan agar langsung siap login saat deployment
        User::firstOrCreate(
            ['email' => 'user2@gmail.com'],
            [
                'name' => 'Admin RecipeMate',
                'password' => Hash::make('password123'),
                'role' => 'admin',
            ]
        );

        $this->call([
            CategorySeeder::class,
            IngredientSeeder::class,
            RecipeSeeder::class,
        ]);
    }
}
