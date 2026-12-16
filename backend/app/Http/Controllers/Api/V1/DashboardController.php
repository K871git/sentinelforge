<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AiAnalysis;
use App\Models\AuditLog;
use App\Models\Incident;
use App\Models\SecurityEvent;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function stats(): JsonResponse
    {
        return response()->json([
            'status' => true,
            'data'   => [
                'total_events'        => SecurityEvent::count(),
                'critical_events'     => SecurityEvent::where('severity', 'critical')->count(),
                'open_incidents'      => Incident::where('status', 'open')->count(),
                'investigating'       => Incident::where('status', 'investigating')->count(),
                'ai_analyses'         => AiAnalysis::count(),
                'audit_logs'          => AuditLog::count(),
            ],
        ]);
    }
}
