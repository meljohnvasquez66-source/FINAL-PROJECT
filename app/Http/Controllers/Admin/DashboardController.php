<?php

namespace App\Http\Controllers\Admin;

use App\Models\AdministratorAccount;
use App\Models\CartOrder;
use App\Models\CompanyProduct;
use App\Models\DeliveryRider;
use App\Models\SubcompanyProduct;
use Carbon\Carbon;
use Illuminate\Http\Request;

class DashboardController extends AdminBaseController
{
    public function stats(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        $orderQuery = CartOrder::query();
        if (!$isMain) {
            $orderQuery->where('ADMINISTRATOR_ID', $adminId);
        }

        $paymentsToVerify = (clone $orderQuery)->where('PAYMENT_STATUS', 'unpaid')->count();
        $pendingModified = (clone $orderQuery)->where('ORDER_STATUS', 'pending')
            ->where('PRODUCT_CATEGORY', 'Modified Product')
            ->count();
        $outForDelivery = (clone $orderQuery)->where('DELIVERY_STATUS', 'out for delivery')->count();

        $partnerRequests = $isMain 
            ? AdministratorAccount::where('ACCOUNT_STATUS', 'pending')->count() 
            : 0;

        $lowStock = $isMain
            ? \App\Models\CompanyProductSizeStock::where('STOCKS', '<=', 5)->count()
            : \App\Models\SubcompanyProductSizeStock::whereHas('product', function($q) use ($adminId) {
                $q->where('ADMINISTRATOR_ID', $adminId);
            })->where('STOCKS', '<=', 5)->count();

        return response()->json([
            'paymentsToVerify' => $paymentsToVerify,
            'pendingModified'  => $pendingModified,
            'outForDelivery'   => $outForDelivery,
            'partnerRequests'  => $partnerRequests,
            'lowStock'         => $lowStock,
        ]);
    }

    public function completedOrders(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);
        $weekStartStr = $request->query('week_start'); // 'MM/DD/YYYY'

        $query = CartOrder::query()
            ->where('ORDER_STATUS', 'completed')
            ->whereNotNull('DATE_COMPLETED');

        if (!$isMain) {
            $query->where('ADMINISTRATOR_ID', $adminId);
        }

        // Calculate 7 days of dates for the week
        $dates = [];
        if ($weekStartStr) {
            try {
                $start = Carbon::createFromFormat('m/d/Y', $weekStartStr)->startOfDay();
                for ($i = 0; $i < 7; $i++) {
                    $dates[] = $start->copy()->addDays($i)->format('m/d/Y');
                }
                $query->whereIn('DATE_COMPLETED', $dates);
            } catch (\Exception $e) {
                // If parsing fails, proceed without filter
            }
        }

        $orders = $query->selectRaw('DATE_COMPLETED as date, COUNT(*) as count')
            ->groupBy('DATE_COMPLETED')
            ->get();

        return response()->json($orders);
    }

    public function riderCounts(Request $request)
    {
        $available = DeliveryRider::whereRaw('LOWER(STATUS) = ?', ['available'])->count();
        $onDelivery = DeliveryRider::whereRaw('LOWER(STATUS) = ?', ['on delivery'])->count();
        $offDuty = DeliveryRider::whereRaw('LOWER(STATUS) = ?', ['off duty'])->count();

        return response()->json([
            'available'  => $available,
            'onDelivery' => $onDelivery,
            'offDuty'    => $offDuty,
        ]);
    }
}
