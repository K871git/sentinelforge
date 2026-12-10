<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ReportSeeder extends Seeder
{
    public function run(): void
    {
        $adminId   = DB::table('users')->where('email', 'admin@sentinel.dev')->value('id');
        $analystId = DB::table('users')->where('email', 'analyst@sentinel.dev')->value('id');

        $now = now();

        DB::table('reports')->insert([
            [
                'user_id'      => $adminId,
                'title'        => 'Weekly Security Summary — Dec 3-10 2026',
                'report_type'  => 'weekly_summary',
                'status'       => 'completed',
                'filters'      => json_encode(['from' => '2026-12-03', 'to' => '2026-12-10', 'machines' => 'all']),
                'data'         => json_encode([
                    'period'              => '2026-12-03 to 2026-12-10',
                    'total_events'        => 15,
                    'critical_events'     => 5,
                    'high_events'         => 6,
                    'medium_events'       => 3,
                    'low_events'          => 1,
                    'incidents_created'   => 5,
                    'incidents_resolved'  => 1,
                    'top_threat_machines' => ['CLASSROOM-PC-07', 'CLASSROOM-PC-03', 'CLASSROOM-PC-11'],
                    'top_event_types'     => ['failed_login', 'suspicious_process', 'credential_access'],
                    'ai_analyses_run'     => 3,
                    'summary'             => 'High-risk week. Active attack chain detected on CLASSROOM-PC-07 involving macro execution, encoded PowerShell, registry persistence, and LSASS dump. Correlated with data exfiltration from CLASSROOM-PC-15. External RDP access from Tor exit node on CLASSROOM-PC-11. Recommend network segmentation and emergency patch cycle.',
                ]),
                'file_path'    => 'reports/weekly_2026_12_10.pdf',
                'file_format'  => 'pdf',
                'error_message'=> null,
                'generated_at' => '2026-12-10 06:00:00',
                'created_at'   => '2026-12-10 05:59:00',
                'updated_at'   => '2026-12-10 06:00:00',
            ],
            [
                'user_id'      => $analystId,
                'title'        => 'Incident Report — INC-2026-002 (CLASSROOM-PC-07 Attack Chain)',
                'report_type'  => 'incident_report',
                'status'       => 'completed',
                'filters'      => json_encode(['incident_id' => 2, 'include_timeline' => true, 'include_mitre' => true]),
                'data'         => json_encode([
                    'incident_number'  => 'INC-2026-002',
                    'title'            => 'Suspicious Lateral Movement — CLASSROOM-PC-07',
                    'severity'         => 'critical',
                    'timeline'         => [
                        '2026-12-06 09:47' => 'Excel macro executed — cmd.exe spawned',
                        '2026-12-06 09:48' => 'Registry Run key persistence added',
                        '2026-12-07 14:33' => 'Encoded PowerShell download from C2 server',
                        '2026-12-07 14:35' => 'LSASS memory access — credential dump attempt',
                        '2026-12-09 11:04' => 'Data exfiltration detected on linked machine PC-15',
                    ],
                    'mitre_techniques' => ['T1566.001', 'T1059.003', 'T1059.001', 'T1547.001', 'T1003.001', 'T1041'],
                    'affected_machines'=> ['CLASSROOM-PC-07', 'CLASSROOM-PC-15'],
                    'containment'      => 'Machines isolated, registry key removed, process terminated, passwords reset',
                    'status'           => 'investigating',
                ]),
                'file_path'    => 'reports/incident_INC_2026_002.pdf',
                'file_format'  => 'pdf',
                'error_message'=> null,
                'generated_at' => '2026-12-09 16:00:00',
                'created_at'   => '2026-12-09 15:58:00',
                'updated_at'   => '2026-12-09 16:00:00',
            ],
            [
                'user_id'      => $adminId,
                'title'        => 'Monthly Compliance Report — November 2026',
                'report_type'  => 'compliance_report',
                'status'       => 'pending',
                'filters'      => json_encode(['month' => '2026-11', 'checklist_coverage' => true, 'audit_trail' => true]),
                'data'         => null,
                'file_path'    => null,
                'file_format'  => 'pdf',
                'error_message'=> null,
                'generated_at' => null,
                'created_at'   => $now,
                'updated_at'   => $now,
            ],
        ]);
    }
}
