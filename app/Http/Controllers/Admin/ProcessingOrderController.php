<?php

namespace App\Http\Controllers\Admin;

use App\Models\CartOrder;
use Carbon\Carbon;
use Illuminate\Http\Request;

class ProcessingOrderController extends AdminBaseController
{
    public function index(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        // Indicator: DELIVERY_STATUS is 'out of delivery' / 'out for delivery' or ORDER_STATUS is 'processing'
        $query = CartOrder::where(function ($q) {
            $q->whereIn('DELIVERY_STATUS', ['out for delivery', 'out of delivery'])
              ->orWhere('ORDER_STATUS', 'processing');
        })
        ->where('ORDER_STATUS', '!=', 'completed')
        ->with(['client', 'cartItems.companyProduct', 'cartItems.subcompanyProduct', 'modifiedProductCheckouts'])
        ->orderBy('ORDER_DATE', 'asc');

        if (!$isMain) {
            $query->where('ADMINISTRATOR_ID', $adminId);
        }

        $list = $query->get()->map(function ($order) {
            $customerName = $order->client 
                ? $order->client->FIRST_NAME . ' ' . $order->client->LAST_NAME 
                : 'Customer';

            // Resolve product names
            $products = [];
            foreach ($order->cartItems as $item) {
                if ($item->companyProduct) {
                    $products[] = $item->companyProduct->PRODUCT_NAME;
                } elseif ($item->subcompanyProduct) {
                    $products[] = $item->subcompanyProduct->PRODUCT_NAME;
                }
            }
            foreach ($order->modifiedProductCheckouts as $mod) {
                $products[] = $mod->SERVICE_CATEGORY;
            }
            $productName = !empty($products) ? implode(', ', array_unique($products)) : 'Custom Product';

            // Format date e.g. Oct 19, 2026 or raw
            $date = $order->ORDER_DATE;
            try {
                $date = Carbon::parse($order->ORDER_DATE)->format('M d, Y');
            } catch (\Exception $e) {}

            $deliveryStatus = $order->DELIVERY_STATUS ?: 'out for delivery';

            return [
                'orderId'        => $order->CART_ID,
                'customerName'   => $customerName,
                'product'        => $productName,
                'orderDate'      => $date,
                'rawOrderDate'   => $order->ORDER_DATE,
                'paymentStatus'  => $order->PAYMENT_STATUS,
                'deliveryStatus' => $deliveryStatus,
                'orderStatus'    => $order->ORDER_STATUS,
                // Array compatibility:
                0 => $order->CART_ID,
                1 => $customerName,
                2 => $productName,
                3 => $date,
                4 => $order->PAYMENT_STATUS === 'paid' ? 1 : 0,
                5 => $deliveryStatus
            ];
        });

        return response()->json($list);
    }

    public function markComplete(Request $request, $cartId)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        $query = CartOrder::where('CART_ID', $cartId);
        if (!$isMain) {
            $query->where('ADMINISTRATOR_ID', $adminId);
        }
        $order = $query->firstOrFail();

        // Admin decides order is made, delivered and paid
        $order->ORDER_STATUS = 'completed';
        $order->DELIVERY_STATUS = 'delivered';
        $order->PAYMENT_STATUS = 'paid';
        $order->DATE_COMPLETED = Carbon::now()->format('m/d/Y');
        $order->save();

        return response()->json([
            'orderId'        => $order->CART_ID,
            'orderStatus'    => 'completed',
            'deliveryStatus' => 'delivered',
            'paymentStatus'  => 'paid',
            'dateCompleted'  => $order->DATE_COMPLETED,
        ]);
    }
}
