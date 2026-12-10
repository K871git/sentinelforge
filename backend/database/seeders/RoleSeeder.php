<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        DB::table('roles')->insert([
            [
                'name'        => 'admin',
                'description' => 'Full access — manage users, view all data, configure system',
                'created_at'  => $now,
                'updated_at'  => $now,
            ],
            [
                'name'        => 'analyst',
                'description' => 'Security analyst — investigate incidents, run AI analysis, manage events',
                'created_at'  => $now,
                'updated_at'  => $now,
            ],
            [
                'name'        => 'viewer',
                'description' => 'Read-only — view dashboard and reports only',
                'created_at'  => $now,
                'updated_at'  => $now,
            ],
        ]);
    }
}
