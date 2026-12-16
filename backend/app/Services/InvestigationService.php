<?php

namespace App\Services;

use App\Models\Incident;
use App\Models\IncidentInvestigation;
use Illuminate\Database\Eloquent\Collection;

class InvestigationService
{
    public function index(Incident $incident): Collection
    {
        return $incident->investigations()->with('investigator')->latest()->get();
    }

    public function create(Incident $incident, array $data, int $userId): IncidentInvestigation
    {
        return $incident->investigations()->create(array_merge($data, [
            'investigator_id' => $userId,
        ]));
    }

    public function show(int $id): ?IncidentInvestigation
    {
        return IncidentInvestigation::with('investigator')->find($id);
    }
}
