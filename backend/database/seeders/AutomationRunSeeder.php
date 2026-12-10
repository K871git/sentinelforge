<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class AutomationRunSeeder extends Seeder
{
    public function run(): void
    {
        $adminId   = DB::table('users')->where('email', 'admin@sentinel.dev')->value('id');
        $analystId = DB::table('users')->where('email', 'analyst@sentinel.dev')->value('id');

        $labBruteForce = DB::table('labs')->where('lab_key', 'lab.brute_force_simulation')->value('id');
        $labAi         = DB::table('labs')->where('lab_key', 'lab.ai_threat_analysis')->value('id');

        $now = now();

        DB::table('automation_runs')->insert([
            [
                'user_id'      => $adminId,
                'lab_id'       => $labBruteForce,
                'operation'    => 'brute_force_simulation',
                'status'       => 'completed',
                'input'        => json_encode(['target_machine' => 'CLASSROOM-PC-03', 'target_account' => 'administrator', 'attempt_count' => 6]),
                'result'       => json_encode(['events_generated' => 6, 'incident_created' => true, 'incident_id' => 1, 'detection_time_seconds' => 42]),
                'error_message'=> null,
                'started_at'   => '2026-12-05 02:13:00',
                'completed_at' => '2026-12-05 02:14:50',
                'created_at'   => '2026-12-05 02:13:00',
                'updated_at'   => '2026-12-05 02:14:50',
            ],
            [
                'user_id'      => $analystId,
                'lab_id'       => $labAi,
                'operation'    => 'ai_incident_triage',
                'status'       => 'completed',
                'input'        => json_encode(['incident_id' => 2, 'analysis_type' => 'incident_triage', 'model' => 'llama3.2']),
                'result'       => json_encode(['mitre_techniques' => ['T1059.001', 'T1003.001', 'T1547.001'], 'recommended_action' => 'isolate_machine', 'severity_confirmed' => 'critical', 'ai_confidence' => 0.91]),
                'error_message'=> null,
                'started_at'   => '2026-12-07 15:10:00',
                'completed_at' => '2026-12-07 15:11:38',
                'created_at'   => '2026-12-07 15:10:00',
                'updated_at'   => '2026-12-07 15:11:38',
            ],
            [
                'user_id'      => $adminId,
                'lab_id'       => null,
                'operation'    => 'network_port_scan_check',
                'status'       => 'completed',
                'input'        => json_encode(['target_range' => '192.168.1.0/24', 'ports' => [22, 80, 443, 3389, 445, 1433]]),
                'result'       => json_encode(['machines_scanned' => 40, 'open_rdp' => ['192.168.1.11'], 'open_smb' => ['192.168.1.1', '192.168.1.11'], 'vulnerabilities_found' => 2]),
                'error_message'=> null,
                'started_at'   => '2026-12-09 08:00:00',
                'completed_at' => '2026-12-09 08:00:47',
                'created_at'   => '2026-12-09 08:00:00',
                'updated_at'   => '2026-12-09 08:00:47',
            ],
            [
                'user_id'      => $analystId,
                'lab_id'       => null,
                'operation'    => 'audit_chain_verify',
                'status'       => 'failed',
                'input'        => json_encode(['check_from_id' => 1, 'check_to_id' => 500]),
                'result'       => null,
                'error_message'=> 'AuditLog model not found. Run: php artisan audit:verify after AuditLog model is created.',
                'started_at'   => '2026-12-09 09:00:00',
                'completed_at' => '2026-12-09 09:00:03',
                'created_at'   => '2026-12-09 09:00:00',
                'updated_at'   => '2026-12-09 09:00:03',
            ],
            [
                'user_id'      => $adminId,
                'lab_id'       => null,
                'operation'    => 'weekly_report_generation',
                'status'       => 'pending',
                'input'        => json_encode(['period' => 'week', 'from' => '2026-12-03', 'to' => '2026-12-10', 'format' => 'pdf']),
                'result'       => null,
                'error_message'=> null,
                'started_at'   => null,
                'completed_at' => null,
                'created_at'   => $now,
                'updated_at'   => $now,
            ],
        ]);
    }
}
