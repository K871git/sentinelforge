<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\IncidentRequest;
use App\Http\Requests\IncidentUpdateRequest;
use App\Http\Resources\IncidentResource;
use App\Models\Incident;
use App\Services\IncidentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class IncidentController extends Controller
{
    public function __construct(private IncidentService $service) {}

    public function stats(): JsonResponse
    {
        return response()->json(['status' => true, 'data' => $this->service->stats()]);
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $incidents = $this->service->index($request->only(['status', 'severity']));
        return IncidentResource::collection($incidents)
            ->additional(['stats' => $this->service->stats()]);
    }

    public function store(IncidentRequest $request): JsonResponse
    {
        $incident = $this->service->create($request->validated(), $request->user()->id);

        return response()->json([
            'status'  => true,
            'message' => 'Incident created.',
            'data'    => new IncidentResource($incident),
        ], 201);
    }

    public function show(int $incident): JsonResponse
    {
        $incident = $this->service->show($incident);

        if (!$incident) {
            return response()->json(['status' => false, 'message' => 'Not found.'], 404);
        }

        return response()->json(['status' => true, 'data' => new IncidentResource($incident)]);
    }

    public function update(IncidentUpdateRequest $request, Incident $incident): JsonResponse
    {
        $incident = $this->service->update($incident, $request->validated());

        return response()->json(['status' => true, 'data' => new IncidentResource($incident)]);
    }
}
