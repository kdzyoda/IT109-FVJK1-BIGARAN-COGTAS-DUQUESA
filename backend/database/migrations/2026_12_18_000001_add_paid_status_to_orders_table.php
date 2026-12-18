<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const STATUSES = [
        'pending',
        'paid',
        'accepted',
        'preparing',
        'ready_for_pickup',
        'out_for_delivery',
        'delivered',
        'cancelled',
        'rejected',
    ];

    public function up(): void
    {
        $driver = DB::getDriverName();

        if ($driver === 'pgsql') {
            $quoted = implode(', ', array_map(fn (string $s) => "'{$s}'", self::STATUSES));
            DB::statement('ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check');
            DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (status IN ({$quoted}))");
            return;
        }

        if (in_array($driver, ['mysql', 'mariadb'], true)) {
            $quoted = implode(', ', array_map(fn (string $s) => "'{$s}'", self::STATUSES));
            DB::statement("ALTER TABLE orders MODIFY COLUMN status ENUM({$quoted}) NOT NULL DEFAULT 'pending'");
            return;
        }

        // SQLite (and other drivers): Laravel rebuilds the table non-destructively, preserving all existing rows.
        Schema::table('orders', function (Blueprint $table) {
            $table->enum('status', self::STATUSES)->default('pending')->change();
        });
    }

    public function down(): void
    {
        $oldStatuses = [
            'pending',
            'accepted',
            'preparing',
            'ready_for_pickup',
            'out_for_delivery',
            'delivered',
            'cancelled',
            'rejected',
        ];

        $driver = DB::getDriverName();

        if ($driver === 'pgsql') {
            $quoted = implode(', ', array_map(fn (string $s) => "'{$s}'", $oldStatuses));
            DB::statement('ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check');
            DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (status IN ({$quoted}))");
            return;
        }

        if (in_array($driver, ['mysql', 'mariadb'], true)) {
            $quoted = implode(', ', array_map(fn (string $s) => "'{$s}'", $oldStatuses));
            DB::statement("ALTER TABLE orders MODIFY COLUMN status ENUM({$quoted}) NOT NULL DEFAULT 'pending'");
            return;
        }

        Schema::table('orders', function (Blueprint $table) use ($oldStatuses) {
            $table->enum('status', $oldStatuses)->default('pending')->change();
        });
    }
};
