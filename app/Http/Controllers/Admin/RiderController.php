<?php

namespace App\Http\Controllers\Admin;

use App\Models\CartOrder;
use App\Models\DeliveryRider;
use App\Services\IdGenerator;
use Illuminate\Http\Request;

class RiderController extends AdminBaseController
{
    /**
     * List all delivery riders for delivery-riders.html.
     */
    public function index(Request $request)
    {
        $riders = DeliveryRider::all()->map(function ($r) {
            $name = trim($r->FIRST_NAME . ' ' . $r->LAST_NAME);
            $statusRaw = strtolower($r->STATUS ?? 'available');
            if ($statusRaw === 'on delivery') $status = 'On delivery';
            elseif ($statusRaw === 'off duty') $status = 'Off duty';
            else $status = 'Available';

            return [
                'id'            => $r->DELIVERY_RIDER_ID,
                'name'          => $name,
                'firstName'     => $r->FIRST_NAME,
                'lastName'      => $r->LAST_NAME,
                'contact'       => $r->CONTACT_NUMBER,
                'contactNumber' => $r->CONTACT_NUMBER,
                'vehicle'       => $r->VEHICLE_TYPE,
                'vehicleType'   => $r->VEHICLE_TYPE,
                'status'        => $status,
                0               => $name,
                1               => $r->CONTACT_NUMBER,
                2               => $r->VEHICLE_TYPE,
                3               => $status,
                4               => $r->DELIVERY_RIDER_ID
            ];
        });

        return response()->json($riders);
    }

    /**
     * Add a new delivery rider.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'first_name'     => 'required|string|max:100',
            'last_name'      => 'required|string|max:100',
            'contact_number' => 'required|string|max:20',
            'vehicle_type'   => 'required|string|max:50',
            'status'         => 'nullable|string|in:Available,On delivery,Off duty,available,on delivery,off duty',
        ]);

        $status = strtolower($validated['status'] ?? 'available');
        $id = IdGenerator::generate('delivery_rider');

        $rider = DeliveryRider::create([
            'DELIVERY_RIDER_ID' => $id,
            'FIRST_NAME'        => $validated['first_name'],
            'LAST_NAME'         => $validated['last_name'],
            'CONTACT_NUMBER'    => $validated['contact_number'],
            'VEHICLE_TYPE'      => $validated['vehicle_type'],
            'STATUS'            => $status
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Rider added successfully.',
            'rider'   => $rider
        ], 201);
    }

    /**
     * Update rider status (Available, On delivery, Off duty).
     */
    public function updateStatus(Request $request, $id)
    {
        $validated = $request->validate([
            'status' => 'required|string|in:Available,On delivery,Off duty,available,on delivery,off duty'
        ]);

        $statusRaw = strtolower($validated['status']);
        $rider = DeliveryRider::where('DELIVERY_RIDER_ID', $id)->firstOrFail();
        $rider->STATUS = $statusRaw;
        $rider->save();

        $displayStatus = ucfirst($statusRaw);
        if ($statusRaw === 'on delivery') $displayStatus = 'On delivery';
        if ($statusRaw === 'off duty') $displayStatus = 'Off duty';

        return response()->json([
            'status'        => 'success',
            'message'       => 'Rider status updated.',
            'displayStatus' => $displayStatus,
            'rider'         => $rider
        ]);
    }

    /**
     * Get riders availability list with count of carried orders and list of unassigned orders.
     */
    public function availability(Request $request)
    {
        $riders = DeliveryRider::withCount(['cartOrders' => function ($q) {
            $q->where('ORDER_STATUS', '!=', 'completed')
              ->where(function ($sq) {
                  $sq->where('DELIVERY_STATUS', 'out for delivery')
                     ->orWhere('ORDER_STATUS', 'processing');
              });
        }])->get()->map(function ($r) {
            $name = trim($r->FIRST_NAME . ' ' . $r->LAST_NAME);
            $statusRaw = strtolower($r->STATUS ?? 'available');
            if ($statusRaw === 'on delivery') $status = 'On delivery';
            elseif ($statusRaw === 'off duty') $status = 'Off duty';
            else $status = 'Available';

            $carrying = (int) ($r->cart_orders_count ?: 0);

            return [
                'id'       => $r->DELIVERY_RIDER_ID,
                'name'     => $name,
                'status'   => $status,
                'carrying' => $carrying,
                0          => $name,
                1          => $status,
                2          => $carrying,
                3          => $r->DELIVERY_RIDER_ID
            ];
        });

        // Orders ready to deliver: processing orders not yet out for delivery with a rider
        $orders = CartOrder::where('ORDER_STATUS', 'processing')
            ->where(function ($q) {
                $q->whereNull('DELIVERY_RIDER_ID')
                  ->orWhere('DELIVERY_RIDER_ID', '')
                  ->orWhereNull('DELIVERY_STATUS')
                  ->orWhere('DELIVERY_STATUS', '!=', 'out for delivery');
            })
            ->with('client')
            ->get()->map(function ($o) {
                $customer = $o->client ? trim($o->client->FIRST_NAME . ' ' . $o->client->LAST_NAME) : 'Customer';
                $isPaid = strtolower($o->PAYMENT_STATUS ?? '') === 'paid' ? 1 : 0;

                return [
                    'id'            => $o->CART_ID,
                    'orderId'       => '#' . $o->CART_ID,
                    'customer'      => $customer,
                    'paymentStatus' => $o->PAYMENT_STATUS ?: 'unpaid',
                    'isPaid'        => $isPaid,
                    0               => '#' . $o->CART_ID,
                    1               => $customer,
                    2               => $isPaid,
                    3               => $o->CART_ID
                ];
            });

        return response()->json([
            'riders'          => $riders,
            'ordersToDeliver' => $orders
        ]);
    }

    /**
     * Assign selected orders to a chosen rider.
     */
    public function assign(Request $request)
    {
        $validated = $request->validate([
            'rider_id'   => 'nullable|string',
            'rider_name' => 'nullable|string',
            'order_ids'  => 'required|array',
        ]);

        $rider = null;
        if (!empty($validated['rider_id'])) {
            $rider = DeliveryRider::where('DELIVERY_RIDER_ID', $validated['rider_id'])->first();
        }
        if (!$rider && !empty($validated['rider_name'])) {
            $cleaned = trim($validated['rider_name']);
            $cleaned = preg_replace('/\s*\(.*?\)$/', '', $cleaned);
            $rider = DeliveryRider::all()->first(function ($r) use ($cleaned) {
                return trim($r->FIRST_NAME . ' ' . $r->LAST_NAME) === $cleaned;
            });
        }

        if (!$rider) {
            return response()->json(['status' => 'error', 'message' => 'Please select a valid delivery rider.'], 404);
        }

        $assignedCount = 0;
        foreach ($validated['order_ids'] as $rawId) {
            $cleanId = ltrim(trim($rawId), '#');
            $updated = CartOrder::where('CART_ID', $cleanId)->update([
                'DELIVERY_RIDER_ID' => $rider->DELIVERY_RIDER_ID,
                'DELIVERY_STATUS'   => 'out for delivery'
            ]);
            if ($updated) $assignedCount++;
        }

        $rider->STATUS = 'on delivery';
        $rider->save();

        return response()->json([
            'status'   => 'success',
            'message'  => "Assigned {$assignedCount} order(s) to {$rider->FIRST_NAME} {$rider->LAST_NAME}.",
            'assigned' => $assignedCount
        ]);
    }
}
