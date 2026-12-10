<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiLog extends Model
{
    protected $fillable = [
        'user_id',
        'prompt_bahan',
        'status_validasi',
        'alasan_penolakan',
        'status_pemrosesan',
        'response_preview',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}