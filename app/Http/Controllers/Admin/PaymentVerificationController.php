<?php

namespace App\Http\Controllers\Admin;

use App\Models\CartOrder;
use Illuminate\Http\Request;

class PaymentVerificationController extends AdminBaseController
{
    public function index(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        // Indicator: PAYMENT_STATUS is 'unpaid'
        $query = CartOrder::where('PAYMENT_STATUS', 'unpaid')
            ->with(['client', 'cartItems', 'modifiedProductCheckouts'])
            ->orderBy('ORDER_DATE', 'desc');

        if (!$isMain) {
            $query->where('ADMINISTRATOR_ID', $adminId);
        }

        $orders = $query->get()->map(function ($order) {
            $customerName = $order->client 
                ? $order->client->FIRST_NAME . ' ' . $order->client->LAST_NAME 
                : 'Customer';

            // Calculate total amount from cart items or modified product checkout
            $itemsTotal = $order->cartItems->sum('AMOUNT');
            $modifiedTotal = $order->modifiedProductCheckouts->sum(function ($m) {
                return $m->PRICE * $m->QUANTITY;
            });
            $totalAmount = ($itemsTotal + $modifiedTotal) ?: 0;

            return [
                'orderId'          => $order->CART_ID,
                'customerName'     => $customerName,
                'amount'           => (float) $totalAmount,
                'receiptImageName' => $order->RECEIPT_IMAGE_NAME,
                'paymentStatus'    => $order->PAYMENT_STATUS,
                'orderStatus'      => $order->ORDER_STATUS,
            ];
        });

        return response()->json($orders);
    }

    public function confirm(Request $request, $cartId)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        $query = CartOrder::where('CART_ID', $cartId);
        if (!$isMain) {
            $query->where('ADMINISTRATOR_ID', $adminId);
        }

        $order = $query->firstOrFail();
        $order->PAYMENT_STATUS = 'paid';
        $order->save();

        return response()->json([
            'orderId'       => $order->CART_ID,
            'paymentStatus' => 'paid',
        ]);
    }
}
