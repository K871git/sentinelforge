<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class SecurityChecklistSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        DB::table('security_checklists')->insert([
            [
                'checklist_key' => 'endpoint.antivirus_enabled',
                'category'      => 'Endpoint Security',
                'title'         => 'Antivirus / EDR Active on All Machines',
                'description'   => 'All classroom machines must have Windows Defender or equivalent EDR solution active and updated.',
                'guidance'      => 'Verify via: Get-MpComputerStatus | Select-Object AMServiceEnabled, AntispywareEnabled, RealTimeProtectionEnabled. Policy: auto-remediate machines where protection is disabled.',
                'severity'      => 'critical',
                'is_active'     => true,
                'sort_order'    => 1,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'checklist_key' => 'endpoint.auto_updates',
                'category'      => 'Endpoint Security',
                'title'         => 'Windows Automatic Updates Enabled',
                'description'   => 'All machines must have Windows Update enabled and be within 30 days of latest patch release.',
                'guidance'      => 'Check last update date via: (Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 1).InstalledOn. Alert if older than 30 days.',
                'severity'      => 'high',
                'is_active'     => true,
                'sort_order'    => 2,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'checklist_key' => 'endpoint.usb_policy',
                'category'      => 'Endpoint Security',
                'title'         => 'USB Storage Devices Restricted',
                'description'   => 'USB mass storage should be disabled on all machines by Group Policy to prevent data theft and malware introduction.',
                'guidance'      => 'Group Policy: Computer Configuration → Administrative Templates → System → Removable Storage Access → All Removable Storage classes: Deny all access. Set to Enabled.',
                'severity'      => 'medium',
                'is_active'     => true,
                'sort_order'    => 3,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'checklist_key' => 'network.rdp_disabled',
                'category'      => 'Network Security',
                'title'         => 'RDP Disabled on Non-Server Machines',
                'description'   => 'Remote Desktop Protocol should be disabled on all classroom workstations. Only servers and admin machines should allow RDP, and only from specific IPs.',
                'guidance'      => 'Disable via Group Policy: Computer Configuration → Administrative Templates → Windows Components → Remote Desktop Services → Allow users to connect remotely → Disabled. Or: Set-ItemProperty -Path "HKLM:\\System\\CurrentControlSet\\Control\\Terminal Server" -Name "fDenyTSConnections" -Value 1',
                'severity'      => 'high',
                'is_active'     => true,
                'sort_order'    => 4,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'checklist_key' => 'network.firewall_enabled',
                'category'      => 'Network Security',
                'title'         => 'Windows Firewall Active on All Profiles',
                'description'   => 'Windows Firewall must be active on Domain, Private, and Public profiles on all machines.',
                'guidance'      => 'Verify: Get-NetFirewallProfile | Select-Object Name, Enabled. All three profiles should show Enabled: True. Configure via Group Policy for centralized management.',
                'severity'      => 'high',
                'is_active'     => true,
                'sort_order'    => 5,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'checklist_key' => 'auth.strong_passwords',
                'category'      => 'Authentication',
                'title'         => 'Password Policy: Minimum 12 Characters',
                'description'   => 'All accounts must have minimum 12-character passwords with complexity requirements. No passwords older than 90 days.',
                'guidance'      => 'Group Policy: Computer Configuration → Windows Settings → Security Settings → Account Policies → Password Policy. Min length: 12, Max age: 90 days, Complexity: Enabled, History: 10 passwords.',
                'severity'      => 'high',
                'is_active'     => true,
                'sort_order'    => 6,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'checklist_key' => 'auth.account_lockout',
                'category'      => 'Authentication',
                'title'         => 'Account Lockout Policy Configured',
                'description'   => 'Accounts must lock after 5 failed login attempts for 15 minutes. This prevents brute force attacks.',
                'guidance'      => 'Group Policy: Account Policies → Account Lockout Policy. Lockout threshold: 5, Duration: 15 minutes, Reset counter: 15 minutes. This directly prevents the brute force pattern seen in INC-2026-001.',
                'severity'      => 'critical',
                'is_active'     => true,
                'sort_order'    => 7,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'checklist_key' => 'logging.sysmon_installed',
                'category'      => 'Logging & Monitoring',
                'title'         => 'Sysmon Installed and Configured',
                'description'   => 'Microsoft Sysmon must be installed on all machines with a comprehensive configuration file for enhanced process, network, and registry monitoring.',
                'guidance'      => 'Download Sysmon from Microsoft Sysinternals. Use SwiftOnSecurity or Neo23x0 Sysmon config. Deploy via Group Policy or SCCM. Verify: Get-Service Sysmon64. SentinelForge agent should read Sysmon event log.',
                'severity'      => 'high',
                'is_active'     => true,
                'sort_order'    => 8,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'checklist_key' => 'logging.powershell_logging',
                'category'      => 'Logging & Monitoring',
                'title'         => 'PowerShell Script Block Logging Enabled',
                'description'   => 'PowerShell Script Block Logging captures the full content of all PowerShell scripts executed, including obfuscated/encoded commands after they are decoded — critical for detecting encoded commands like those in INC-2026-002.',
                'guidance'      => 'Group Policy: Computer Configuration → Administrative Templates → Windows Components → Windows PowerShell → Turn on PowerShell Script Block Logging → Enabled. Set "Log script block invocation start/stop events" = Enabled.',
                'severity'      => 'high',
                'is_active'     => true,
                'sort_order'    => 9,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'checklist_key' => 'backup.regular_backup',
                'category'      => 'Backup & Recovery',
                'title'         => 'Daily Backup to Isolated Storage',
                'description'   => 'All critical data must be backed up daily to storage that is not accessible from the classroom network. Prevents ransomware from encrypting backups (3-2-1 backup rule: 3 copies, 2 media types, 1 offsite).',
                'guidance'      => 'Implement 3-2-1: local copy + NAS on separate VLAN + cloud (or offline media). Test restore monthly. Verify backups are not accessible via SMB from workstations — ransomware targets accessible network shares.',
                'severity'      => 'critical',
                'is_active'     => true,
                'sort_order'    => 10,
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
        ]);
    }
}
