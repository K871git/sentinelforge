<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\SecurityChecklistResource;
use App\Models\SecurityChecklist;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SecurityChecklistController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $items = SecurityChecklist::where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        return SecurityChecklistResource::collection($items);
    }

    public function toggle(SecurityChecklist $checklist): JsonResponse
    {
        if ($checklist->completed_at) {
            $checklist->update(['completed_at' => null, 'completed_by' => null]);
        } else {
            $checklist->update([
                'completed_at' => now(),
                'completed_by' => auth()->user()->name ?? auth()->user()->email,
            ]);
        }

        return response()->json([
            'status' => true,
            'data'   => new SecurityChecklistResource($checklist->fresh()),
        ]);
    }
}
