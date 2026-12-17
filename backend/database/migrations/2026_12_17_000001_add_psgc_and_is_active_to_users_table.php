<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_active')->default(true)->after('role');
            $table->string('psgc_region_code', 20)->nullable()->after('is_active');
            $table->string('psgc_region_name', 120)->nullable()->after('psgc_region_code');
            $table->string('psgc_province_code', 20)->nullable()->after('psgc_region_name');
            $table->string('psgc_province_name', 120)->nullable()->after('psgc_province_code');
            $table->string('psgc_city_code', 20)->nullable()->after('psgc_province_name');
            $table->string('psgc_city_name', 120)->nullable()->after('psgc_city_code');
            $table->string('psgc_barangay_code', 20)->nullable()->after('psgc_city_name');
            $table->string('psgc_barangay_name', 120)->nullable()->after('psgc_barangay_code');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'is_active',
                'psgc_region_code',
                'psgc_region_name',
                'psgc_province_code',
                'psgc_province_name',
                'psgc_city_code',
                'psgc_city_name',
                'psgc_barangay_code',
                'psgc_barangay_name',
            ]);
        });
    }
};
