<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        // Insert users (DB::table skips observers — no audit log side-effect)
        DB::table('users')->insert([
            [
                'name'          => 'Admin User',
                'email'         => 'admin@sentinel.dev',
                'password'      => Hash::make('password'),
                'is_active'     => true,
                'last_login_at' => now()->subHours(2),
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'name'          => 'Security Analyst',
                'email'         => 'analyst@sentinel.dev',
                'password'      => Hash::make('password'),
                'is_active'     => true,
                'last_login_at' => now()->subHours(5),
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
            [
                'name'          => 'Dashboard Viewer',
                'email'         => 'viewer@sentinel.dev',
                'password'      => Hash::make('password'),
                'is_active'     => true,
                'last_login_at' => now()->subDay(),
                'created_at'    => $now,
                'updated_at'    => $now,
            ],
        ]);

        // Attach roles via pivot table
        $adminId   = DB::table('users')->where('email', 'admin@sentinel.dev')->value('id');
        $analystId = DB::table('users')->where('email', 'analyst@sentinel.dev')->value('id');
        $viewerId  = DB::table('users')->where('email', 'viewer@sentinel.dev')->value('id');

        $roleAdmin   = DB::table('roles')->where('name', 'admin')->value('id');
        $roleAnalyst = DB::table('roles')->where('name', 'analyst')->value('id');
        $roleViewer  = DB::table('roles')->where('name', 'viewer')->value('id');

        DB::table('role_user')->insert([
            ['user_id' => $adminId,   'role_id' => $roleAdmin,   'created_at' => $now, 'updated_at' => $now],
            ['user_id' => $analystId, 'role_id' => $roleAnalyst, 'created_at' => $now, 'updated_at' => $now],
            ['user_id' => $viewerId,  'role_id' => $roleViewer,  'created_at' => $now, 'updated_at' => $now],
        ]);
    }
}
