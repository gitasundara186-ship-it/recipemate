<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_logs', function (Blueprint $table) {
            $table->id();

            // NULL jika pengguna belum login
            $table->foreignId('user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            // Pesan atau bahan yang dimasukkan pengguna
            $table->text('prompt_bahan');

            // Status pemeriksaan guardrail
            $table->enum('status_validasi', [
                'accepted',
                'rejected'
            ]);

            // Alasan penolakan jika ada
            $table->text('alasan_penolakan')->nullable();

            // Status pemrosesan AI
            $table->string('status_pemrosesan')
                ->default('pending');

            // Ringkasan jawaban AI
            $table->text('response_preview')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_logs');
    }
};
