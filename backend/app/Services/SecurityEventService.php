<?php

namespace App\Services;

use App\Models\SecurityEvent;
use Illuminate\Pagination\LengthAwarePaginator;

class SecurityEventService
{
    public function index(array $filters = []): LengthAwarePaginator
    {
        return SecurityEvent::query()
            ->with('user')
            ->when($filters['severity'] ?? null, fn($q, $v) => $q->where('severity', $v))
            ->when($filters['event_type'] ?? null, fn($q, $v) => $q->where('event_type', $v))
            ->latest('occured_at')
            ->paginate(15);
    }

    public function create(array $data, int $userId): SecurityEvent
    {
        return SecurityEvent::create(array_merge($data, ['user_id' => $userId]));
    }

    public function show(int $id): ?SecurityEvent
    {
        return SecurityEvent::with('user')->find($id);
    }
}
