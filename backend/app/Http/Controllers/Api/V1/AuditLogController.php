<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuditLogResource;
use App\Models\AuditLog;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AuditLogController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $logs = AuditLog::with('user')
            ->when($request->action, fn($q, $v) => $q->where('action', $v))
            ->when($request->model,  fn($q, $v) => $q->where('auditable_type', 'like', "%{$v}%"))
            ->orderByDesc('created_at')
            ->paginate(20);

        return AuditLogResource::collection($logs);
    }
}
