<?php

namespace App\Http\Controllers\Admin;

use App\Models\CartOrder;
use Carbon\Carbon;
use Illuminate\Http\Request;

class CompletedOrderController extends AdminBaseController
{
    public function index(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        // Indicator: ORDER_STATUS is 'completed'
        $query = CartOrder::where('ORDER_STATUS', 'completed')
            ->with(['client', 'cartItems.companyProduct', 'cartItems.subcompanyProduct', 'modifiedProductCheckouts'])
            ->orderBy('DATE_COMPLETED', 'desc');

        if (!$isMain) {
            $query->where('ADMINISTRATOR_ID', $adminId);
        }

        $list = $query->get()->map(function ($order) {
            $customerName = $order->client 
                ? $order->client->FIRST_NAME . ' ' . $order->client->LAST_NAME 
                : 'Customer';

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
            $productName = !empty($products) ? implode(', ', array_unique($products)) : 'Product';

            // ORDER_DATE (customer checkout date) vs DATE_COMPLETED (admin fulfillment date)
            $completedDate = $order->DATE_COMPLETED;
            try {
                if ($completedDate) {
                    $completedDate = Carbon::parse($completedDate)->format('M d, Y');
                } else {
                    $completedDate = Carbon::parse($order->ORDER_DATE)->format('M d, Y');
                }
            } catch (\Exception $e) {}

            $orderDate = $order->ORDER_DATE;
            try {
                if ($orderDate) {
                    $orderDate = Carbon::parse($orderDate)->format('M d, Y');
                }
            } catch (\Exception $e) {}

            $itemsTotal = $order->cartItems->sum('AMOUNT');
            $modifiedTotal = $order->modifiedProductCheckouts->sum(function ($m) {
                return $m->PRICE * $m->QUANTITY;
            });
            $totalAmount = ($itemsTotal + $modifiedTotal) ?: 0;
            $formattedTotal = number_format($totalAmount, 2);

            return [
                'orderId'        => $order->CART_ID,
                'product'        => $productName,
                'customerName'   => $customerName,
                'orderDate'      => $orderDate,
                'completedDate'  => $completedDate,
                'rawOrderDate'   => $order->ORDER_DATE,
                'rawCompletedDate' => $order->DATE_COMPLETED,
                'total'          => $formattedTotal,
                'amount'         => (float) $totalAmount,
                'paymentStatus'  => $order->PAYMENT_STATUS,
                'orderStatus'    => $order->ORDER_STATUS,
                'deliveryStatus' => $order->DELIVERY_STATUS,
                // Array format compatibility:
                0 => $order->CART_ID,
                1 => $productName,
                2 => $customerName,
                3 => $completedDate,
                4 => $formattedTotal
            ];
        });

        return response()->json($list);
    }
}
