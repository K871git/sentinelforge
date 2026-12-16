<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\InvestigationRequest;
use App\Http\Resources\InvestigationResource;
use App\Models\Incident;
use App\Services\InvestigationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class InvestigationController extends Controller
{
    public function __construct(private InvestigationService $service) {}

    public function index(Incident $incident): AnonymousResourceCollection
    {
        $investigations = $this->service->index($incident);
        return InvestigationResource::collection($investigations);
    }

    public function store(InvestigationRequest $request, Incident $incident): JsonResponse
    {
        $investigation = $this->service->create($incident, $request->validated(), $request->user()->id);

        return response()->json([
            'status'  => true,
            'message' => 'Investigation added.',
            'data'    => new InvestigationResource($investigation),
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $investigation = $this->service->show($id);

        if (!$investigation) {
            return response()->json(['status' => false, 'message' => 'Not found.'], 404);
        }

        return response()->json(['status' => true, 'data' => new InvestigationResource($investigation)]);
    }
}
