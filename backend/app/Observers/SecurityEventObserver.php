<?php

namespace App\Observers;

use App\Models\AuditLog;
use App\Models\SecurityEvent;
use Illuminate\Support\Facades\Request;

class SecurityEventObserver
{
    public function created(SecurityEvent $event): void
    {
        AuditLog::create([
            'user_id'        => auth()->id(),
            'action'         => 'created',
            'auditable_type' => SecurityEvent::class,
            'auditable_id'   => $event->id,
            'old_values'     => null,
            'new_values'     => [
                'event_type' => $event->event_type,
                'severity'   => $event->severity,
                'source'     => $event->source,
                'action'     => $event->action,
            ],
            'ip_address' => Request::ip(),
            'created_at' => now(),
        ]);
    }

    public function updated(SecurityEvent $event): void
    {
        $dirty = $event->getDirty();
        if (empty($dirty)) {
            return;
        }

        AuditLog::create([
            'user_id'        => auth()->id(),
            'action'         => 'updated',
            'auditable_type' => SecurityEvent::class,
            'auditable_id'   => $event->id,
            'old_values'     => array_intersect_key($event->getOriginal(), $dirty),
            'new_values'     => $dirty,
            'ip_address'     => Request::ip(),
            'created_at'     => now(),
        ]);
    }

    public function deleted(SecurityEvent $event): void
    {
        AuditLog::create([
            'user_id'        => auth()->id(),
            'action'         => 'deleted',
            'auditable_type' => SecurityEvent::class,
            'auditable_id'   => $event->id,
            'old_values'     => [
                'event_type' => $event->event_type,
                'severity'   => $event->severity,
                'source'     => $event->source,
            ],
            'new_values'     => null,
            'ip_address'     => Request::ip(),
            'created_at'     => now(),
        ]);
    }
}
