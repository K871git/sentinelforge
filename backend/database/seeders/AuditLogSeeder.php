<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class AuditLogSeeder extends Seeder
{
    public function run(): void
    {
        $adminId   = DB::table('users')->where('email', 'admin@sentinel.dev')->value('id');
        $analystId = DB::table('users')->where('email', 'analyst@sentinel.dev')->value('id');

        $inc001 = DB::table('incidents')->where('incident_number', 'INC-2026-001')->value('id');
        $inc002 = DB::table('incidents')->where('incident_number', 'INC-2026-002')->value('id');
        $inc004 = DB::table('incidents')->where('incident_number', 'INC-2026-004')->value('id');

        $ev1 = DB::table('security_events')->where('event_type', 'failed_login')->where('severity', 'critical')->value('id');
        $ev6 = DB::table('security_events')->where('event_type', 'suspicious_process')->value('id');

        // audit_logs has only created_at (no updated_at) — immutable records
        DB::table('audit_logs')->insert([
            [
                'user_id'        => $analystId,
                'action'         => 'created',
                'auditable_type' => 'App\\Models\\Incident',
                'auditable_id'   => $inc001,
                'old_values'     => null,
                'new_values'     => json_encode(['incident_number' => 'INC-2026-001', 'title' => 'Brute Force Attack on Administrator Account', 'severity' => 'critical', 'status' => 'open']),
                'ip_address'     => '192.168.1.1',
                'user_agent'     => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'created_at'     => '2026-12-05 08:25:00',
            ],
            [
                'user_id'        => $adminId,
                'action'         => 'updated',
                'auditable_type' => 'App\\Models\\Incident',
                'auditable_id'   => $inc001,
                'old_values'     => json_encode(['status' => 'open', 'assigned_to' => null]),
                'new_values'     => json_encode(['status' => 'investigating', 'assigned_to' => $adminId]),
                'ip_address'     => '192.168.1.1',
                'user_agent'     => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'created_at'     => '2026-12-05 08:30:00',
            ],
            [
                'user_id'        => $analystId,
                'action'         => 'created',
                'auditable_type' => 'App\\Models\\SecurityEvent',
                'auditable_id'   => $ev6,
                'old_values'     => null,
                'new_values'     => json_encode(['event_type' => 'suspicious_process', 'severity' => 'high', 'source' => 'CLASSROOM-PC-07', 'action' => 'EXCEL.EXE spawned cmd.exe']),
                'ip_address'     => '192.168.1.1',
                'user_agent'     => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'created_at'     => '2026-12-06 09:47:40',
            ],
            [
                'user_id'        => $analystId,
                'action'         => 'created',
                'auditable_type' => 'App\\Models\\Incident',
                'auditable_id'   => $inc002,
                'old_values'     => null,
                'new_values'     => json_encode(['incident_number' => 'INC-2026-002', 'title' => 'Suspicious Lateral Movement — CLASSROOM-PC-07', 'severity' => 'critical', 'status' => 'open']),
                'ip_address'     => '192.168.1.1',
                'user_agent'     => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'created_at'     => '2026-12-07 14:42:00',
            ],
            [
                'user_id'        => $adminId,
                'action'         => 'updated',
                'auditable_type' => 'App\\Models\\Incident',
                'auditable_id'   => $inc002,
                'old_values'     => json_encode(['status' => 'open']),
                'new_values'     => json_encode(['status' => 'investigating']),
                'ip_address'     => '192.168.1.1',
                'user_agent'     => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'created_at'     => '2026-12-07 15:00:00',
            ],
            [
                'user_id'        => $adminId,
                'action'         => 'updated',
                'auditable_type' => 'App\\Models\\Incident',
                'auditable_id'   => $inc004,
                'old_values'     => json_encode(['status' => 'investigating']),
                'new_values'     => json_encode(['status' => 'resolved', 'resolved_at' => '2026-12-08 13:30:00']),
                'ip_address'     => '192.168.1.1',
                'user_agent'     => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'created_at'     => '2026-12-08 13:30:05',
            ],
            [
                'user_id'        => $adminId,
                'action'         => 'deleted',
                'auditable_type' => 'App\\Models\\SecurityEvent',
                'auditable_id'   => $ev1,
                'old_values'     => json_encode(['event_type' => 'failed_login', 'severity' => 'critical', 'source' => 'CLASSROOM-PC-03', 'ip_address' => '192.168.1.44']),
                'new_values'     => null,
                'ip_address'     => '192.168.1.1',
                'user_agent'     => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'created_at'     => '2026-12-09 10:00:00',
            ],
            [
                'user_id'        => $analystId,
                'action'         => 'updated',
                'auditable_type' => 'App\\Models\\SecurityEvent',
                'auditable_id'   => $ev6,
                'old_values'     => json_encode(['severity' => 'high']),
                'new_values'     => json_encode(['severity' => 'critical']),
                'ip_address'     => '192.168.1.1',
                'user_agent'     => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'created_at'     => '2026-12-07 14:45:00',
            ],
        ]);
    }
}
