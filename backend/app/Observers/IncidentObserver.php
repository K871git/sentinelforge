<?php

namespace App\Observers;

use App\Models\AuditLog;
use App\Models\Incident;
use Illuminate\Support\Facades\Request;

class IncidentObserver
{
    public function created(Incident $incident): void
    {
        AuditLog::create([
            'user_id'        => auth()->id(),
            'action'         => 'created',
            'auditable_type' => Incident::class,
            'auditable_id'   => $incident->id,
            'old_values'     => null,
            'new_values'     => [
                'incident_number' => $incident->incident_number,
                'title'           => $incident->title,
                'severity'        => $incident->severity,
                'status'          => $incident->status,
            ],
            'ip_address' => Request::ip(),
            'created_at' => now(),
        ]);
    }

    public function updated(Incident $incident): void
    {
        $dirty = $incident->getDirty();
        if (empty($dirty)) {
            return;
        }

        AuditLog::create([
            'user_id'        => auth()->id(),
            'action'         => 'updated',
            'auditable_type' => Incident::class,
            'auditable_id'   => $incident->id,
            'old_values'     => array_intersect_key($incident->getOriginal(), $dirty),
            'new_values'     => $dirty,
            'ip_address'     => Request::ip(),
            'created_at'     => now(),
        ]);
    }

    public function deleted(Incident $incident): void
    {
        AuditLog::create([
            'user_id'        => auth()->id(),
            'action'         => 'deleted',
            'auditable_type' => Incident::class,
            'auditable_id'   => $incident->id,
            'old_values'     => [
                'incident_number' => $incident->incident_number,
                'title'           => $incident->title,
                'severity'        => $incident->severity,
            ],
            'new_values'     => null,
            'ip_address'     => Request::ip(),
            'created_at'     => now(),
        ]);
    }
}
