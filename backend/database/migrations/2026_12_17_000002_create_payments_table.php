<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')
                ->unique()
                ->constrained('orders')
                ->cascadeOnDelete();
            $table->string('provider', 30)->default('paymongo');
            $table->string('paymongo_checkout_id', 120)->unique();
            $table->string('paymongo_payment_id', 120)->nullable()->index();
            $table->string('payment_method', 50)->nullable();
            $table->unsignedBigInteger('amount_centavos');
            $table->string('status', 30)->default('pending')->index();
            $table->text('checkout_url')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
