<?php

namespace App\Services;

use App\Models\Incident;
use Illuminate\Pagination\LengthAwarePaginator;

class IncidentService
{
    public function index(array $filters = []): LengthAwarePaginator
    {
        return Incident::query()
            ->with(['reporter', 'assignee'])
            ->when($filters['status'] ?? null, fn($q, $v) => $q->where('status', $v))
            ->when($filters['severity'] ?? null, fn($q, $v) => $q->where('severity', $v))
            ->latest()
            ->paginate(15);
    }

    public function create(array $data, int $userId): Incident
    {
        return Incident::create(array_merge($data, [
            'incident_number' => $this->generateNumber(),
            'reported_by'     => $userId,
        ]));
    }

    public function show(int $id): ?Incident
    {
        return Incident::with(['securityEvent', 'reporter', 'assignee', 'investigations.investigator'])->find($id);
    }

    public function update(Incident $incident, array $data): Incident
    {
        $incident->update($data);
        return $incident->fresh();
    }

    public function stats(): array
    {
        $counts = Incident::query()
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN severity = 'critical'     THEN 1 ELSE 0 END) as critical,
                SUM(CASE WHEN status   = 'open'         THEN 1 ELSE 0 END) as open,
                SUM(CASE WHEN status   = 'investigating' THEN 1 ELSE 0 END) as investigating,
                SUM(CASE WHEN status   = 'resolved'     THEN 1 ELSE 0 END) as resolved
            ")
            ->first();

        return [
            'total'         => (int) $counts->total,
            'critical'      => (int) $counts->critical,
            'open'          => (int) $counts->open,
            'investigating' => (int) $counts->investigating,
            'resolved'      => (int) $counts->resolved,
        ];
    }

    private function generateNumber(): string
    {
        $latest = Incident::latest('id')->first();
        $next   = $latest ? ($latest->id + 1) : 1;
        return 'INC-' . str_pad($next, 5, '0', STR_PAD_LEFT);
    }
}
