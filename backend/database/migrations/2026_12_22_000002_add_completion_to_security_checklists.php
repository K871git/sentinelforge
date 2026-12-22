<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('security_checklists', function (Blueprint $table) {
            $table->timestamp('completed_at')->nullable()->after('sort_order');
            $table->string('completed_by', 100)->nullable()->after('completed_at');
        });
    }

    public function down(): void
    {
        Schema::table('security_checklists', function (Blueprint $table) {
            $table->dropColumn(['completed_at', 'completed_by']);
        });
    }
};
