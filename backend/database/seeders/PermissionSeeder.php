<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        $permissions = [
            // Security Events
            ['name' => 'events.view',   'description' => 'View security events'],
            ['name' => 'events.create', 'description' => 'Create security events (agent ingest)'],
            ['name' => 'events.delete', 'description' => 'Delete security events'],

            // Incidents
            ['name' => 'incidents.view',   'description' => 'View incidents'],
            ['name' => 'incidents.create', 'description' => 'Create new incidents'],
            ['name' => 'incidents.update', 'description' => 'Update incident status and details'],
            ['name' => 'incidents.delete', 'description' => 'Delete incidents'],

            // Investigations
            ['name' => 'investigations.view',   'description' => 'View investigation notes'],
            ['name' => 'investigations.create', 'description' => 'Add investigation notes'],

            // Vulnerabilities
            ['name' => 'vulnerabilities.view',   'description' => 'View vulnerabilities'],
            ['name' => 'vulnerabilities.manage', 'description' => 'Create and update vulnerabilities'],

            // Checklists
            ['name' => 'checklists.view',   'description' => 'View security checklists'],
            ['name' => 'checklists.manage', 'description' => 'Manage checklist items'],

            // Labs
            ['name' => 'labs.view', 'description' => 'View available labs'],
            ['name' => 'labs.run',  'description' => 'Execute lab scenarios'],

            // AI Analysis
            ['name' => 'analyses.view',   'description' => 'View AI analysis results'],
            ['name' => 'analyses.create', 'description' => 'Submit new AI analysis requests'],

            // Reports
            ['name' => 'reports.view',   'description' => 'View generated reports'],
            ['name' => 'reports.create', 'description' => 'Generate new reports'],

            // Audit Logs
            ['name' => 'audit.view', 'description' => 'View audit log trail'],

            // User Management
            ['name' => 'users.view',   'description' => 'View user accounts'],
            ['name' => 'users.manage', 'description' => 'Create, edit and deactivate users'],
        ];

        $rows = array_map(fn($p) => array_merge($p, [
            'created_at' => $now,
            'updated_at' => $now,
        ]), $permissions);

        DB::table('permissions')->insert($rows);

        // Assign permissions to roles
        $adminId   = DB::table('roles')->where('name', 'admin')->value('id');
        $analystId = DB::table('roles')->where('name', 'analyst')->value('id');
        $viewerId  = DB::table('roles')->where('name', 'viewer')->value('id');

        $all = DB::table('permissions')->pluck('id')->toArray();

        $analystPermissions = DB::table('permissions')
            ->whereIn('name', [
                'events.view', 'events.create',
                'incidents.view', 'incidents.create', 'incidents.update',
                'investigations.view', 'investigations.create',
                'vulnerabilities.view',
                'checklists.view',
                'labs.view', 'labs.run',
                'analyses.view', 'analyses.create',
                'reports.view', 'reports.create',
                'audit.view',
            ])
            ->pluck('id')
            ->toArray();

        $viewerPermissions = DB::table('permissions')
            ->whereIn('name', [
                'events.view',
                'incidents.view',
                'vulnerabilities.view',
                'checklists.view',
                'reports.view',
                'analyses.view',
            ])
            ->pluck('id')
            ->toArray();

        $pivotRows = [];

        foreach ($all as $permId) {
            $pivotRows[] = ['permission_id' => $permId, 'role_id' => $adminId, 'created_at' => $now, 'updated_at' => $now];
        }
        foreach ($analystPermissions as $permId) {
            $pivotRows[] = ['permission_id' => $permId, 'role_id' => $analystId, 'created_at' => $now, 'updated_at' => $now];
        }
        foreach ($viewerPermissions as $permId) {
            $pivotRows[] = ['permission_id' => $permId, 'role_id' => $viewerId, 'created_at' => $now, 'updated_at' => $now];
        }

        DB::table('permission_role')->insert($pivotRows);
    }
}
