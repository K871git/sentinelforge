<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SecurityEventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'event_type'  => $this->event_type,
            'severity'    => $this->severity,
            'source'      => $this->source,
            'action'      => $this->action,
            'description' => $this->description,
            'ip_address'  => $this->ip_address,
            'metadata'    => $this->metadata,
            'occured_at'  => $this->occured_at?->toISOString(),
            'reported_by' => $this->user?->name,
            'created_at'  => $this->created_at->toISOString(),
        ];
    }
}
