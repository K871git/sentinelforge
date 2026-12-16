<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class IncidentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'              => $this->id,
            'incident_number' => $this->incident_number,
            'title'           => $this->title,
            'description'     => $this->description,
            'severity'        => $this->severity,
            'status'          => $this->status,
            'security_event'  => $this->whenLoaded('securityEvent', fn() => [
                'id'         => $this->securityEvent->id,
                'event_type' => $this->securityEvent->event_type,
            ]),
            'investigations'  => $this->whenLoaded('investigations', fn() =>
                InvestigationResource::collection($this->investigations)
            ),
            'reported_by'     => $this->reporter?->name,
            'assigned_to'     => $this->assignee?->name,
            'detected_at'     => $this->detected_at?->toISOString(),
            'resolved_at'     => $this->resolved_at?->toISOString(),
            'created_at'      => $this->created_at->toISOString(),
        ];
    }
}
