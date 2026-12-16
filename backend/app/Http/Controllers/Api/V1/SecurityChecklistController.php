<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\SecurityChecklistResource;
use App\Models\SecurityChecklist;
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
}
