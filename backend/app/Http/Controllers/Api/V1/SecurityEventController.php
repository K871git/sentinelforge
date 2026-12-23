<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\SecurityEventRequest;
use App\Http\Resources\SecurityEventResource;
use App\Services\SecurityEventService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SecurityEventController extends Controller
{
    public function __construct(private SecurityEventService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $events = $this->service->index(
            $request->only(['severity', 'event_type', 'source', 'from'])
        );
        return SecurityEventResource::collection($events)
            ->additional(['stats' => $this->service->stats()]);
    }

    public function stats(): JsonResponse
    {
        return response()->json(['status' => true, 'data' => $this->service->stats()]);
    }

    public function store(SecurityEventRequest $request): JsonResponse
    {
        $event = $this->service->create($request->validated(), $request->user()->id);

        return response()->json([
            'status'  => true,
            'message' => 'Security event created.',
            'data'    => new SecurityEventResource($event),
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $event = $this->service->show($id);

        if (!$event) {
            return response()->json(['status' => false, 'message' => 'Not found.'], 404);
        }

        return response()->json(['status' => true, 'data' => new SecurityEventResource($event)]);
    }
}
