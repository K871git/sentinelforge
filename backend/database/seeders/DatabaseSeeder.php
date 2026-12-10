<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            // 1. Roles must exist before users
            RoleSeeder::class,

            // 2. Permissions + role-permission pivot
            PermissionSeeder::class,

            // 3. Users + role-user pivot (depends on roles)
            UserSeeder::class,

            // 4. Security events (depends on users for user_id FK)
            SecurityEventSeeder::class,

            // 5. Incidents (depends on security_events + users)
            IncidentSeeder::class,

            // 6. Investigations (depends on incidents + users)
            IncidentInvestigationSeeder::class,

            // 7. Vulnerabilities (standalone)
            VulnerabilitySeeder::class,

            // 8. Security checklists (standalone)
            SecurityChecklistSeeder::class,

            // 9. Labs (depends on users for created_by)
            LabSeeder::class,

            // 10. Automation runs (depends on users + labs)
            AutomationRunSeeder::class,

            // 11. AI analyses (depends on users + security_events + incidents)
            AiAnalysisSeeder::class,

            // 12. Reports (depends on users)
            ReportSeeder::class,

            // 13. Audit logs (depends on users + security_events + incidents)
            AuditLogSeeder::class,
        ]);
    }
}
