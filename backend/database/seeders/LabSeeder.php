<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class LabSeeder extends Seeder
{
    public function run(): void
    {
        $adminId = DB::table('users')->where('email', 'admin@sentinel.dev')->value('id');
        $now     = now();

        DB::table('labs')->insert([
            [
                'lab_key'       => 'lab.brute_force_simulation',
                'title'         => 'Brute Force Attack Detection Lab',
                'description'   => 'Simulate a brute force attack against a Windows account and verify that SentinelForge detects and raises an incident automatically. Tests Event ID 4625 collection and rule engine threshold detection.',
                'category'      => 'Threat Detection',
                'difficulty'    => 'beginner',
                'instructions'  => "1. Ensure SentinelForge agent is running on target machine.\n2. Run simulation: trigger 6+ failed logins on any account within 60 seconds.\n3. Verify: Security Events list shows 4625 events with critical severity.\n4. Verify: Incident created automatically (INC-XXXX) with title containing 'Brute Force'.\n5. Check audit log: confirms events were logged with correct timestamps.",
                'configuration' => json_encode([
                    'target_event_type'   => 'failed_login',
                    'threshold'           => 5,
                    'window_seconds'      => 60,
                    'expected_severity'   => 'critical',
                    'expected_incident'   => true,
                ]),
                'is_active'     => true,
                'created_by'    => $adminId,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'lab_key'       => 'lab.powershell_encoded',
                'title'         => 'Encoded PowerShell Command Detection',
                'description'   => 'Test detection of encoded PowerShell execution — the technique seen in INC-2026-002. Verifies that Sysmon Event ID 4104 is collected and severity is correctly assigned as critical.',
                'category'      => 'Threat Detection',
                'difficulty'    => 'intermediate',
                'instructions'  => "1. Enable PowerShell Script Block Logging (see Checklist: logging.powershell_logging).\n2. Run (in a sandboxed VM only): powershell -enc SUVYIChOZXctT2JqZWN0IE5ldC5XZWJDbGllbnQp\n3. Verify Event ID 4104 appears in SentinelForge Security Events.\n4. Verify severity is set to 'critical' (PowerShell encoded command rule).\n5. Verify AI analysis can decode the base64 and explain what it does.\n6. WARNING: Run this in isolated VM only — do not run on production machine.",
                'configuration' => json_encode([
                    'event_type'      => 'powershell_execution',
                    'required_sysmon' => true,
                    'sandbox_required'=> true,
                    'mitre_technique' => 'T1059.001',
                ]),
                'is_active'     => true,
                'created_by'    => $adminId,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'lab_key'       => 'lab.lateral_movement_rdp',
                'title'         => 'RDP Lateral Movement Detection Lab',
                'description'   => 'Simulate network logon (Logon Type 3) from one classroom machine to another and verify detection. Tests whether the agent correctly captures Event ID 4624 with Logon Type 3 and flags it as suspicious lateral movement.',
                'category'      => 'Lateral Movement',
                'difficulty'    => 'intermediate',
                'instructions'  => "1. From CLASSROOM-PC-01, open cmd and run: net use \\\\CLASSROOM-PC-02\\C$ /user:domain\\student01\n2. Verify on PC-02: Event ID 4624 with Logon Type 3 appears.\n3. Verify SentinelForge agent on PC-02 collects this event.\n4. Verify event appears in Security Events list with event_type=rdp_connection or lateral_movement.\n5. Analyst manually creates incident from this event to practice the workflow.",
                'configuration' => json_encode([
                    'event_id'          => 4624,
                    'logon_type'        => 3,
                    'expected_severity' => 'high',
                    'mitre_technique'   => 'T1021',
                ]),
                'is_active'     => true,
                'created_by'    => $adminId,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'lab_key'       => 'lab.ai_threat_analysis',
                'title'         => 'AI Threat Analysis — Incident Triage',
                'description'   => 'Practice using the AI Analysis feature to triage a security incident. Submit the details of a real incident to Ollama and evaluate the quality of the AI response — MITRE mapping, recommended actions, and severity assessment.',
                'category'      => 'AI Security',
                'difficulty'    => 'beginner',
                'instructions'  => "1. Ensure Ollama is running: ollama serve\n2. Ensure queue worker is running: php artisan queue:work\n3. Navigate to AI Analysis → New Analysis.\n4. Select analysis_type: incident_triage.\n5. Paste: 'On CLASSROOM-PC-07, Excel.exe spawned cmd.exe at 09:47. At 14:33, encoded PowerShell downloaded from 45.33.32.156. At 14:35, lsass.exe was accessed by helper.exe. What MITRE techniques are involved and what should the admin do first?'\n6. Wait for result (30-60 seconds with llama3.2).\n7. Evaluate: Does AI correctly identify T1059.001, T1003.001? Does it recommend isolating the machine?",
                'configuration' => json_encode([
                    'required_service'  => 'ollama',
                    'required_model'    => 'llama3.2',
                    'analysis_type'     => 'incident_triage',
                    'expected_mitre'    => ['T1059.001', 'T1003.001', 'T1547.001'],
                ]),
                'is_active'     => true,
                'created_by'    => $adminId,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
        ]);
    }
}
