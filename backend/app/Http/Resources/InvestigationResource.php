<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InvestigationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'            => $this->id,
            'incident_id'   => $this->incident_id,
            'activity_type' => $this->activity_type,
            'notes'         => $this->notes,
            'findings'      => $this->findings,
            'status'        => $this->status,
            'investigator'  => $this->investigator?->name,
            'created_at'    => $this->created_at->toISOString(),
        ];
    }
}
