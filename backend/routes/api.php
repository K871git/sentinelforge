<?php

use App\Http\Controllers\Api\V1\AgentController;
use App\Http\Controllers\Api\V1\AiAnalysisController;
use App\Http\Controllers\Api\V1\AuditLogController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\IncidentController;
use App\Http\Controllers\Api\V1\InvestigationController;
use App\Http\Controllers\Api\V1\SecurityChecklistController;
use App\Http\Controllers\Api\V1\SecurityEventController;
use App\Http\Controllers\Api\V1\VulnerabilityController;
use Illuminate\Support\Facades\Route;

// ─── Public ──────────────────────────────────────────────────────────────────
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:register');
Route::post('/login',    [AuthController::class, 'login'])->middleware('throttle:login');

// ─── Authenticated (session OR Bearer token) ─────────────────────────────────
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::get('/user',    [AuthController::class, 'user']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Dashboard
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);

    // Security Events
    Route::get('/security-events/stats', [SecurityEventController::class, 'stats']);  // must be before {id}
    Route::get('/security-events',       [SecurityEventController::class, 'index']);
    Route::post('/security-events',      [SecurityEventController::class, 'store']);
    Route::get('/security-events/{id}',  [SecurityEventController::class, 'show']);

    // Incidents
    Route::get('/incidents/stats',      [IncidentController::class, 'stats']);  // must be before {incident}
    Route::get('/incidents',            [IncidentController::class, 'index']);
    Route::post('/incidents',           [IncidentController::class, 'store']);
    Route::get('/incidents/{incident}', [IncidentController::class, 'show']);
    Route::put('/incidents/{incident}', [IncidentController::class, 'update']);

    // Investigations (nested under incident)
    Route::get('/incidents/{incident}/investigations',  [InvestigationController::class, 'index']);
    Route::post('/incidents/{incident}/investigations', [InvestigationController::class, 'store']);
    Route::get('/investigations/{id}',                 [InvestigationController::class, 'show']);

    // AI Analyses
    Route::get('/ai-analyses',      [AiAnalysisController::class, 'index']);
    Route::post('/ai-analyses',     [AiAnalysisController::class, 'store']);
    Route::get('/ai-analyses/{id}', [AiAnalysisController::class, 'show']);

    // Audit Logs (read-only)
    Route::get('/audit-logs/stats', [AuditLogController::class, 'stats']);
    Route::get('/audit-logs',       [AuditLogController::class, 'index']);

    // Vulnerabilities (read-only)
    Route::get('/vulnerabilities/stats',           [VulnerabilityController::class, 'stats']);  // must be before {vulnerability}
    Route::get('/vulnerabilities',                 [VulnerabilityController::class, 'index']);
    Route::get('/vulnerabilities/{vulnerability}', [VulnerabilityController::class, 'show']);

    // Security Checklist
    Route::get('/checklists',                           [SecurityChecklistController::class, 'index']);
    Route::patch('/checklists/{checklist}/toggle',      [SecurityChecklistController::class, 'toggle']);

    // Agent (register machine → get token, then ingest events with Bearer token)
    Route::post('/agent/register',    [AgentController::class, 'register']);
    Route::post('/agent/events/bulk', [AgentController::class, 'ingest']);
});
