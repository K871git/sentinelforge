<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function stats(): JsonResponse
    {
        // Single round-trip via correlated subqueries (was 6 separate COUNT queries)
        $rows = DB::select("SELECT
            (SELECT COUNT(*)                              FROM security_events)                 AS total_events,
            (SELECT COUNT(*) FROM security_events        WHERE severity = 'critical')           AS critical_events,
            (SELECT COUNT(*) FROM incidents              WHERE status   = 'open')               AS open_incidents,
            (SELECT COUNT(*) FROM incidents              WHERE status   = 'investigating')      AS investigating,
            (SELECT COUNT(*)                              FROM ai_analyses)                     AS ai_analyses,
            (SELECT COUNT(*)                              FROM audit_logs)                      AS audit_logs
        ");
        $row = $rows[0] ?? (object)[];

        return response()->json([
            'status' => true,
            'data'   => [
                'total_events'    => (int) ($row->total_events    ?? 0),
                'critical_events' => (int) ($row->critical_events ?? 0),
                'open_incidents'  => (int) ($row->open_incidents  ?? 0),
                'investigating'   => (int) ($row->investigating   ?? 0),
                'ai_analyses'     => (int) ($row->ai_analyses     ?? 0),
                'audit_logs'      => (int) ($row->audit_logs      ?? 0),
            ],
        ]);
    }
}
