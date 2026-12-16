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

    private function generateNumber(): string
    {
        $latest = Incident::latest('id')->first();
        $next   = $latest ? ($latest->id + 1) : 1;
        return 'INC-' . str_pad($next, 5, '0', STR_PAD_LEFT);
    }
}
