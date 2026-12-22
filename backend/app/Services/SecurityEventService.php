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
            ->when($filters['severity']   ?? null, fn($q, $v) => $q->where('severity', $v))
            ->when($filters['event_type'] ?? null, fn($q, $v) => $q->where('event_type', $v))
            ->when($filters['source']     ?? null, fn($q, $v) => $q->where('source', $v))
            ->when($filters['from']       ?? null, fn($q, $v) => $q->where('occured_at', '>=', $v))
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

    public function stats(): array
    {
        $since24h = now()->subHours(24)->toDateTimeString();

        $counts = SecurityEvent::query()
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) as critical,
                SUM(CASE WHEN severity = 'high'     THEN 1 ELSE 0 END) as high,
                SUM(CASE WHEN severity = 'medium'   THEN 1 ELSE 0 END) as medium,
                SUM(CASE WHEN severity = 'low'      THEN 1 ELSE 0 END) as low,
                SUM(CASE WHEN occured_at >= ?        THEN 1 ELSE 0 END) as last_24h
            ", [$since24h])
            ->first();

        $topTypes = SecurityEvent::query()
            ->selectRaw('event_type, COUNT(*) as cnt')
            ->groupBy('event_type')
            ->orderByDesc('cnt')
            ->limit(12)
            ->pluck('cnt', 'event_type')
            ->toArray();

        return [
            'total'       => (int) $counts->total,
            'critical'    => (int) $counts->critical,
            'high'        => (int) $counts->high,
            'medium'      => (int) $counts->medium,
            'low'         => (int) $counts->low,
            'last_24h'    => (int) $counts->last_24h,
            'event_types' => $topTypes,
        ];
    }
}
