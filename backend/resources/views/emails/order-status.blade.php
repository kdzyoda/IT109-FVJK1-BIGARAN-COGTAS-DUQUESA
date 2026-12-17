<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>PaddlerGo Order Update</title>
</head>
<body style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.5;">
    <h2>PaddlerGo — {{ $statusTitle }}</h2>
    <p>Hello {{ $order->recipient_name }},</p>
    <p>Your order <strong>{{ $order->order_number }}</strong> from <strong>{{ $order->canteen?->name ?? 'Campus Canteen' }}</strong> has been updated.</p>
    <ul>
        <li><strong>Status:</strong> {{ strtoupper(str_replace('_', ' ', $order->status)) }}</li>
        <li><strong>Subtotal:</strong> PHP {{ number_format((float) $order->subtotal, 2) }}</li>
        <li><strong>Delivery Fee:</strong> PHP {{ number_format((float) $order->delivery_fee, 2) }}</li>
        <li><strong>Total:</strong> PHP {{ number_format((float) $order->total_amount, 2) }}</li>
        <li><strong>Drop-off:</strong> {{ $order->delivery_address }}</li>
    </ul>
    <p>Thank you for using PaddlerGo!</p>
</body>
</html>
