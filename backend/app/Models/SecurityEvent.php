<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SecurityEvent extends Model
{
    protected $fillable = [
        'user_id',
        'event_type',
        'severity',
        'source',
        'action',
        'description',
        'ip_address',
        'user_agent',
        'metadata',
        'occured_at',
    ];

    protected function casts(): array
    {
        return [
            'metadata'   => 'array',
            'occured_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
