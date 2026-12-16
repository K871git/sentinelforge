<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AgentController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'machine_name' => ['required', 'string', 'max:100'],
            'machine_ip'   => ['required', 'ip'],
        ]);

        $tokenName = "agent:{$validated['machine_name']}:{$validated['machine_ip']}";

        $request->user()->tokens()->where('name', $tokenName)->delete();

        $token = $request->user()->createToken($tokenName);

        Log::info('[Agent] Registered', [
            'machine_name' => $validated['machine_name'],
            'machine_ip'   => $validated['machine_ip'],
        ]);

        return response()->json([
            'status'       => true,
            'message'      => 'Agent registered. Store this token securely.',
            'token'        => $token->plainTextToken,
            'machine_name' => $validated['machine_name'],
        ], 201);
    }

    public function ingest(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'events'                  => ['required', 'array', 'min:1', 'max:500'],
            'events.*.event_type'     => ['required', 'string', 'max:100'],
            'events.*.severity'       => ['required', 'string', 'in:low,medium,high,critical'],
            'events.*.source'         => ['required', 'string', 'max:100'],
            'events.*.action'         => ['required', 'string', 'max:150'],
            'events.*.description'    => ['nullable', 'string'],
            'events.*.ip_address'     => ['nullable', 'ip'],
            'events.*.metadata'       => ['nullable', 'array'],
            'events.*.occured_at'     => ['required', 'date'],
        ]);

        $userId = $request->user()->id;
        $now    = now();

        $rows = array_map(fn($event) => array_merge($event, [
            'user_id'    => $userId,
            'metadata'   => isset($event['metadata']) ? json_encode($event['metadata']) : null,
            'created_at' => $now,
            'updated_at' => $now,
        ]), $validated['events']);

        DB::table('security_events')->insert($rows);

        $count = count($rows);

        Log::info('[Agent] Events ingested', ['count' => $count, 'user_id' => $userId]);

        return response()->json([
            'status'  => true,
            'created' => $count,
            'message' => "{$count} events ingested.",
        ]);
    }
}
