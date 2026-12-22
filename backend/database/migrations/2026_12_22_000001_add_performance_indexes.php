<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // cvss_score: used in ORDER BY in VulnerabilityController
        // created_at on each table: used in latest() / orderByDesc('created_at')
        Schema::table('vulnerabilities', function (Blueprint $table) {
            $table->index('cvss_score',  'idx_vuln_cvss_score');
            $table->index('created_at',  'idx_vuln_created_at');
        });

        Schema::table('incidents', function (Blueprint $table) {
            $table->index('created_at', 'idx_incidents_created_at');
        });

        Schema::table('security_events', function (Blueprint $table) {
            $table->index('created_at', 'idx_sevt_created_at');
        });

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->index('created_at', 'idx_audit_created_at');
        });
    }

    public function down(): void
    {
        Schema::table('vulnerabilities', function (Blueprint $table) {
            $table->dropIndex('idx_vuln_cvss_score');
            $table->dropIndex('idx_vuln_created_at');
        });
        Schema::table('incidents', function (Blueprint $table) {
            $table->dropIndex('idx_incidents_created_at');
        });
        Schema::table('security_events', function (Blueprint $table) {
            $table->dropIndex('idx_sevt_created_at');
        });
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropIndex('idx_audit_created_at');
        });
    }
};
