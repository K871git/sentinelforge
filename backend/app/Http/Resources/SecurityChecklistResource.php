<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SecurityChecklistResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'            => $this->id,
            'checklist_key' => $this->checklist_key,
            'category'      => $this->category,
            'title'         => $this->title,
            'description'   => $this->description,
            'guidance'      => $this->guidance,
            'severity'      => $this->severity,
            'is_active'     => $this->is_active,
            'sort_order'    => $this->sort_order,
            'completed'     => (bool) $this->completed_at,
            'completed_at'  => $this->completed_at?->toISOString(),
            'completed_by'  => $this->completed_by,
        ];
    }
}
