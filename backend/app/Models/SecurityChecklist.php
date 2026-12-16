<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SecurityChecklist extends Model
{
    protected $fillable = [
        'checklist_key',
        'category',
        'title',
        'description',
        'guidance',
        'severity',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'is_active'  => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
