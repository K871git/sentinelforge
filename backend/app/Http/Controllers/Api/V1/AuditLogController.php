<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuditLogResource;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AuditLogController extends Controller
{
    public function stats(): JsonResponse
    {
        $counts = AuditLog::query()
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN action = 'created' THEN 1 ELSE 0 END) as created,
                SUM(CASE WHEN action = 'updated' THEN 1 ELSE 0 END) as updated,
                SUM(CASE WHEN action = 'deleted' THEN 1 ELSE 0 END) as deleted
            ")
            ->first();

        return response()->json([
            'status' => true,
            'data'   => [
                'total'   => (int) $counts->total,
                'created' => (int) $counts->created,
                'updated' => (int) $counts->updated,
                'deleted' => (int) $counts->deleted,
            ],
        ]);
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $logs = AuditLog::with('user')
            ->when($request->action, fn($q, $v) => $q->where('action', $v))
            ->when($request->model,  fn($q, $v) => $q->where('auditable_type', 'like', "%{$v}%"))
            ->when($request->from,   fn($q, $v) => $q->where('created_at', '>=', $v))
            ->when($request->to,     fn($q, $v) => $q->where('created_at', '<=', $v))
            ->orderByDesc('created_at')
            ->paginate(20);

        $counts = AuditLog::query()
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN action = 'created' THEN 1 ELSE 0 END) as created,
                SUM(CASE WHEN action = 'updated' THEN 1 ELSE 0 END) as updated,
                SUM(CASE WHEN action = 'deleted' THEN 1 ELSE 0 END) as deleted
            ")
            ->first();

        return AuditLogResource::collection($logs)
            ->additional(['stats' => [
                'total'   => (int) ($counts->total   ?? 0),
                'created' => (int) ($counts->created ?? 0),
                'updated' => (int) ($counts->updated ?? 0),
                'deleted' => (int) ($counts->deleted ?? 0),
            ]]);
    }
}
