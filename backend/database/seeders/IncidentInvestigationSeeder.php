<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class IncidentInvestigationSeeder extends Seeder
{
    public function run(): void
    {
        $adminId   = DB::table('users')->where('email', 'admin@sentinel.dev')->value('id');
        $analystId = DB::table('users')->where('email', 'analyst@sentinel.dev')->value('id');

        $inc001 = DB::table('incidents')->where('incident_number', 'INC-2026-001')->value('id');
        $inc002 = DB::table('incidents')->where('incident_number', 'INC-2026-002')->value('id');
        $inc003 = DB::table('incidents')->where('incident_number', 'INC-2026-003')->value('id');
        $inc004 = DB::table('incidents')->where('incident_number', 'INC-2026-004')->value('id');
        $inc005 = DB::table('incidents')->where('incident_number', 'INC-2026-005')->value('id');

        $now = now();

        DB::table('incident_investigations')->insert([
            // INC-2026-001 — Brute Force
            [
                'incident_id'    => $inc001,
                'investigator_id'=> $analystId,
                'activity_type'  => 'log_review',
                'notes'          => 'Pulled all Event ID 4625 logs from CLASSROOM-PC-03 for the past 24 hours. Found 5 failed attempts in a 36-second window from 192.168.1.44 (CLASSROOM-PC-05). All targeted the administrator account.',
                'findings'       => 'Source IP 192.168.1.44 is CLASSROOM-PC-05 — a student machine. Suggests student is running an automated tool or was himself compromised. CLASSROOM-PC-05 needs to be investigated next.',
                'status'         => 'completed',
                'created_at'     => '2026-12-05 08:30:00',
                'updated_at'     => '2026-12-05 09:00:00',
            ],
            [
                'incident_id'    => $inc001,
                'investigator_id'=> $adminId,
                'activity_type'  => 'containment',
                'notes'          => 'Reset administrator account password. Disabled RDP on CLASSROOM-PC-03. Isolated CLASSROOM-PC-05 from network pending investigation. Reviewed last 7 days of CLASSROOM-PC-05 logs.',
                'findings'       => 'CLASSROOM-PC-05 shows Hydra tool signatures in process history. Student was running a brute force tool against classroom network. Disciplinary action initiated.',
                'status'         => 'completed',
                'created_at'     => '2026-12-05 10:15:00',
                'updated_at'     => '2026-12-05 11:00:00',
            ],

            // INC-2026-002 — Lateral Movement Chain
            [
                'incident_id'    => $inc002,
                'investigator_id'=> $analystId,
                'activity_type'  => 'log_review',
                'notes'          => 'Reconstructed the full attack timeline on CLASSROOM-PC-07: 09:47 Excel macro → cmd.exe; 09:48 Registry Run key added (helper.exe); 14:33 PowerShell download from 45.33.32.156; 14:35 LSASS memory access attempt. All under student07 account context.',
                'findings'       => 'The Excel file (Budget_Q4_2026.xlsx) was opened from Downloads folder. File was likely a phishing document. Payload downloaded from known malware server. LSASS access confirms credential harvesting attempt.',
                'status'         => 'completed',
                'created_at'     => '2026-12-07 15:00:00',
                'updated_at'     => '2026-12-07 16:30:00',
            ],
            [
                'incident_id'    => $inc002,
                'investigator_id'=> $adminId,
                'activity_type'  => 'containment',
                'notes'          => 'Isolated CLASSROOM-PC-07. Removed malicious registry key. Terminated helper.exe process. Quarantined Budget_Q4_2026.xlsx. Changed passwords for student07 account and all accounts that may have been in LSASS at the time.',
                'findings'       => 'Registry key successfully removed. Process terminated. File hash (a3f5b2c1...) matches known Cobalt Strike dropper from threat intel feed. Machine being reimaged.',
                'status'         => 'in_progress',
                'created_at'     => '2026-12-07 17:00:00',
                'updated_at'     => '2026-12-08 09:00:00',
            ],

            // INC-2026-003 — Data Exfiltration
            [
                'incident_id'    => $inc003,
                'investigator_id'=> $analystId,
                'activity_type'  => 'log_review',
                'notes'          => 'Correlated the destination IP 45.33.32.156 with PowerShell event on PC-07 (Dec 7) and large transfer on PC-15 (Dec 9). Same IP. This machine (PC-15) may also be compromised via the same campaign. Reviewing PC-15 event history now.',
                'findings'       => 'CLASSROOM-PC-15 shows helper.exe in process list starting Dec 6 — same day as PC-07 compromise. Lateral movement confirmed: attacker pivoted from PC-07 to PC-15. 487MB transfer is likely exfiltration of local documents.',
                'status'         => 'in_progress',
                'created_at'     => '2026-12-09 12:00:00',
                'updated_at'     => '2026-12-09 14:00:00',
            ],

            // INC-2026-004 — Malware (Resolved)
            [
                'incident_id'    => $inc004,
                'investigator_id'=> $adminId,
                'activity_type'  => 'remediation',
                'notes'          => 'Windows Defender quarantined file at 11:05 AM. Machine isolated from network at 11:08 AM. Full AV scan run — no additional threats found. Machine reimaged from clean backup at 13:00. Student notified not to download executables.',
                'findings'       => 'Trojan was a dropper — if quarantine had not caught it, it would have installed a RAT. No data exfiltration detected from this machine. No lateral movement. Incident contained to single machine.',
                'status'         => 'completed',
                'created_at'     => '2026-12-08 11:10:00',
                'updated_at'     => '2026-12-08 13:30:00',
            ],

            // INC-2026-005 — RDP External
            [
                'incident_id'    => $inc005,
                'investigator_id'=> $analystId,
                'activity_type'  => 'log_review',
                'notes'          => 'RDP session from 185.220.101.47 (Tor exit node, country: Germany, ASN: AS4766) at 03:17 AM. Session lasted 23 minutes. No RDP session logging configured on PC-11 — cannot see what was done during session. Reviewing file system changes and new processes after 03:17.',
                'findings'       => 'Two new files found in C:\\Temp created at 03:19 AM: svc_update.exe (hash not in known-good list) and config.dat. Both created after RDP session started. Machine is likely fully compromised. student11 password was possibly obtained via credential stuffing from leaked database.',
                'status'         => 'in_progress',
                'created_at'     => '2026-12-08 08:00:00',
                'updated_at'     => '2026-12-09 09:00:00',
            ],
        ]);
    }
}
