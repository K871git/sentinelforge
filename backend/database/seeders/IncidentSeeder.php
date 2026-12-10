<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class IncidentSeeder extends Seeder
{
    public function run(): void
    {
        $adminId   = DB::table('users')->where('email', 'admin@sentinel.dev')->value('id');
        $analystId = DB::table('users')->where('email', 'analyst@sentinel.dev')->value('id');

        // Get security event IDs by their event_type + occured_at for linking
        $bruteForceEvent   = DB::table('security_events')->where('event_type', 'failed_login')->where('severity', 'critical')->value('id');
        $suspProcEvent     = DB::table('security_events')->where('event_type', 'suspicious_process')->value('id');
        $dataExfilEvent    = DB::table('security_events')->where('event_type', 'large_data_transfer')->value('id');
        $malwareEvent      = DB::table('security_events')->where('event_type', 'malware_detected')->value('id');
        $rdpEvent          = DB::table('security_events')->where('event_type', 'rdp_connection')->value('id');

        $now = now();

        DB::table('incidents')->insert([
            [
                'incident_number'   => 'INC-2026-001',
                'title'             => 'Brute Force Attack on Administrator Account',
                'description'       => '5 consecutive failed login attempts on the administrator account from IP 192.168.1.44 within 36 seconds on CLASSROOM-PC-03. Automated threshold rule triggered. Account has not been locked. Source IP is an internal classroom machine — possible insider threat or compromised student machine.',
                'severity'          => 'critical',
                'status'            => 'investigating',
                'security_event_id' => $bruteForceEvent,
                'reported_by'       => $analystId,
                'assigned_to'       => $adminId,
                'detected_at'       => '2026-12-05 02:15:00',
                'resolved_at'       => null,
                'created_at'        => $now,
                'updated_at'        => $now,
            ],
            [
                'incident_number'   => 'INC-2026-002',
                'title'             => 'Suspicious Lateral Movement — CLASSROOM-PC-07',
                'description'       => 'Chain of events detected on CLASSROOM-PC-07: Excel macro spawned cmd.exe → PowerShell encoded download → Registry persistence key added → LSASS credential dump attempt. This is a full attack chain from initial execution to credential theft. MITRE TTPs: T1059.001, T1547.001, T1003.001.',
                'severity'          => 'critical',
                'status'            => 'investigating',
                'security_event_id' => $suspProcEvent,
                'reported_by'       => $analystId,
                'assigned_to'       => $analystId,
                'detected_at'       => '2026-12-07 14:40:00',
                'resolved_at'       => null,
                'created_at'        => $now,
                'updated_at'        => $now,
            ],
            [
                'incident_number'   => 'INC-2026-003',
                'title'             => 'Potential Data Exfiltration — 487MB Outbound',
                'description'       => 'CLASSROOM-PC-15 transferred 487MB to external IP 45.33.32.156 (port 443) in 8 minutes. Same destination IP appears in the PowerShell download event on PC-07. The IPs are linked — this may be data leaving via C2 channel. Confirmed: 45.33.32.156 is a known malware distribution server (AbuseIPDB score: 97%).',
                'severity'          => 'critical',
                'status'            => 'open',
                'security_event_id' => $dataExfilEvent,
                'reported_by'       => $adminId,
                'assigned_to'       => $analystId,
                'detected_at'       => '2026-12-09 11:10:00',
                'resolved_at'       => null,
                'created_at'        => $now,
                'updated_at'        => $now,
            ],
            [
                'incident_number'   => 'INC-2026-004',
                'title'             => 'Malware Detected and Quarantined — CLASSROOM-PC-23',
                'description'       => 'Windows Defender detected and quarantined Trojan.GenericKD.72841933 on CLASSROOM-PC-23. File was setup_v2.exe downloaded from browser. Trojan attempted to disable Windows Defender before quarantine. Machine has been isolated from the network pending full scan. No lateral movement detected from this machine.',
                'severity'          => 'high',
                'status'            => 'resolved',
                'security_event_id' => $malwareEvent,
                'reported_by'       => $adminId,
                'assigned_to'       => $adminId,
                'detected_at'       => '2026-12-08 11:06:00',
                'resolved_at'       => '2026-12-08 13:30:00',
                'created_at'        => $now,
                'updated_at'        => $now,
            ],
            [
                'incident_number'   => 'INC-2026-005',
                'title'             => 'Unauthorized RDP Access from Tor Exit Node',
                'description'       => 'RDP session opened on CLASSROOM-PC-11 from 185.220.101.47 at 03:17 AM. IP is a known Tor exit node (confirmed via threat intelligence). Student account "student11" was used. Session lasted 23 minutes. Activity during session: unknown — RDP session logging not enabled on this machine. Password may be compromised.',
                'severity'          => 'critical',
                'status'            => 'open',
                'security_event_id' => $rdpEvent,
                'reported_by'       => $analystId,
                'assigned_to'       => $adminId,
                'detected_at'       => '2026-12-08 03:20:00',
                'resolved_at'       => null,
                'created_at'        => $now,
                'updated_at'        => $now,
            ],
        ]);
    }
}
