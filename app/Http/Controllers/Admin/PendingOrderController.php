<?php

namespace App\Http\Controllers\Admin;

use App\Models\CartOrder;
use App\Models\ModifiedProductCheckout;
use Illuminate\Http\Request;

class PendingOrderController extends AdminBaseController
{
    public function index(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        $query = CartOrder::where('ORDER_STATUS', 'pending')
            ->where('PRODUCT_CATEGORY', 'Modified Product')
            ->with(['client', 'modifiedProductCheckouts'])
            ->orderBy('ORDER_DATE', 'asc')
            ->orderBy('CART_ID', 'asc');

        if (!$isMain) {
            $query->where('ADMINISTRATOR_ID', $adminId);
        }

        $list = $query->get()->map(function ($order) {
            $customerName = $order->client 
                ? $order->client->FIRST_NAME . ' ' . $order->client->LAST_NAME 
                : '(unknown customer)';

            $services = $order->modifiedProductCheckouts->pluck('SERVICE_CATEGORY')->unique()->implode(', ');

            return [
                'orderId'       => $order->CART_ID,
                'customerName'  => $customerName,
                'product'       => $services ?: 'Modified Product',
                'orderDate'     => $order->ORDER_DATE,
                'paymentStatus' => $order->PAYMENT_STATUS,
                'orderStatus'   => $order->ORDER_STATUS,
            ];
        });

        return response()->json($list);
    }

    public function details(Request $request, $cartId)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        $order = CartOrder::where('CART_ID', $cartId);
        if (!$isMain) {
            $order->where('ADMINISTRATOR_ID', $adminId);
        }
        $order = $order->firstOrFail();

        $items = ModifiedProductCheckout::where('CART_ORDER_ID', $cartId)->get()->map(function ($m) {
            return [
                'serviceCategory'     => $m->SERVICE_CATEGORY,
                'personalDescription' => $m->PERSONAL_DESCRIPTION,
                'quantity'            => (int) $m->QUANTITY,
                'price'               => (float) $m->PRICE,
                'imageName'           => $m->IMAGE_NAME,
                'imageUrl'            => $m->IMAGE_NAME ? asset('storage/modified-product-images/' . $m->IMAGE_NAME) : null,
                'backToBack'          => (bool) $m->BACK_TO_BACK,
            ];
        });

        return response()->json($items);
    }

    public function markProcessing(Request $request, $cartId)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        $order = CartOrder::where('CART_ID', $cartId);
        if (!$isMain) {
            $order->where('ADMINISTRATOR_ID', $adminId);
        }
        $order = $order->firstOrFail();

        $order->ORDER_STATUS = 'processing';
        $order->DELIVERY_STATUS = 'out for delivery';
        $order->save();

        return response()->json([
            'orderId'        => $order->CART_ID,
            'orderStatus'    => 'processing',
            'deliveryStatus' => $order->DELIVERY_STATUS,
        ]);
    }
}
