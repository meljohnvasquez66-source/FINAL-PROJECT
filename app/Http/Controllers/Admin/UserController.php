<?php

namespace App\Http\Controllers\Admin;

use App\Models\CartOrder;
use App\Models\Client;
use App\Services\IdGenerator;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends AdminBaseController
{
    /**
     * List all registered client users.
     */
    public function index(Request $request)
    {
        $users = Client::all()->map(function ($c) {
            $name = trim($c->FIRST_NAME . ' ' . $c->LAST_NAME);
            $locationParts = array_filter([$c->BARANGAY, $c->CITY, $c->PROVINCE]);
            $location = implode(', ', $locationParts) ?: 'Philippines';

            return [
                'id'            => $c->CLIENT_ID,
                'name'          => $name,
                'firstName'     => $c->FIRST_NAME,
                'lastName'      => $c->LAST_NAME,
                'contact'       => $c->CONTACT_NUMBER,
                'contactNumber' => $c->CONTACT_NUMBER,
                'email'         => $c->EMAIL_ADDRESS,
                'emailAddress'  => $c->EMAIL_ADDRESS,
                'location'      => $location,
                'street'        => $c->STREET,
                'barangay'      => $c->BARANGAY,
                'city'          => $c->CITY,
                'province'      => $c->PROVINCE,
                'landmark'      => $c->LANDMARK,
                0               => $c->CLIENT_ID,
                1               => $name,
                2               => $c->CONTACT_NUMBER,
                3               => $c->EMAIL_ADDRESS,
                4               => $location,
                5               => $c->CLIENT_ID
            ];
        });

        return response()->json($users);
    }

    /**
     * Get order history of a specific client categorized into Pending, Processing, and Completed.
     */
    public function orders(Request $request, $userId)
    {
        $client = Client::where('CLIENT_ID', $userId)->firstOrFail();
        $name = trim($client->FIRST_NAME . ' ' . $client->LAST_NAME);

        $orders = CartOrder::where('CLIENT_ID', $userId)
            ->with(['cartItems.companyProduct', 'cartItems.subcompanyProduct', 'modifiedProductCheckouts'])
            ->orderBy('ORDER_DATE', 'desc')
            ->get();

        $format = function ($order) {
            $products = [];
            foreach ($order->cartItems as $item) {
                if ($item->companyProduct) {
                    $pName = $item->companyProduct->PRODUCT_NAME;
                    if ($item->SIZE) $pName .= " ({$item->SIZE})";
                    $products[] = $pName;
                }
                if ($item->subcompanyProduct) {
                    $pName = $item->subcompanyProduct->PRODUCT_NAME;
                    if ($item->SIZE) $pName .= " ({$item->SIZE})";
                    $products[] = $pName;
                }
            }
            foreach ($order->modifiedProductCheckouts as $mod) {
                $products[] = $mod->SERVICE_CATEGORY;
            }
            $productName = !empty($products) ? implode(', ', array_unique($products)) : 'Product';

            $date = $order->ORDER_DATE;
            try { $date = Carbon::parse($date)->format('M d, Y'); } catch (\Exception $e) {}

            $isPaid = strtolower($order->PAYMENT_STATUS ?? '') === 'paid' ? 1 : 0;

            return [
                'orderId'       => '#' . $order->CART_ID,
                'id'            => $order->CART_ID,
                'product'       => $productName,
                'date'          => $date,
                'paymentStatus' => $order->PAYMENT_STATUS ?: 'unpaid',
                'isPaid'        => $isPaid,
                0               => '#' . $order->CART_ID,
                1               => $productName,
                2               => $date,
                3               => $isPaid
            ];
        };

        return response()->json([
            'id'         => $client->CLIENT_ID,
            'name'       => $name,
            'pending'    => $orders->where('ORDER_STATUS', 'pending')->map($format)->values(),
            'processing' => $orders->where('ORDER_STATUS', 'processing')->map($format)->values(),
            'completed'  => $orders->where('ORDER_STATUS', 'completed')->map($format)->values(),
        ]);
    }

    /**
     * Register a new client customer into the CLIENT table.
     */
    public function registerClient(Request $request)
    {
        $firstName = trim($request->input('first_name') ?: $request->input('firstName') ?: '');
        $lastName = trim($request->input('last_name') ?: $request->input('lastName') ?: '');
        $email = strtolower(trim($request->input('email_address') ?: $request->input('email') ?: ''));
        $contactNumber = trim($request->input('contact_number') ?: $request->input('contactNumber') ?: '');
        $password = $request->input('password') ?: '';
        $location = trim($request->input('location') ?: '');

        if (!$firstName || !$lastName) {
            return response()->json(['message' => 'First and last name are required.'], 422);
        }
        if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return response()->json(['message' => 'A valid email address is required.'], 422);
        }
        if (!$password || strlen($password) < 4) {
            return response()->json(['message' => 'Password must be at least 4 characters.'], 422);
        }
        if (!$contactNumber) {
            return response()->json(['message' => 'Contact number is required.'], 422);
        }

        // Check if email already exists
        if (Client::where('EMAIL_ADDRESS', $email)->exists()) {
            return response()->json(['message' => 'This email address is already registered.'], 422);
        }

        // Resolve location & address attributes
        $city = trim($request->input('city') ?: '');
        $barangay = trim($request->input('barangay') ?: '');
        $street = trim($request->input('street') ?: '');
        $province = trim($request->input('province') ?: '');
        $landmark = trim($request->input('landmark') ?: '');

        if ($location) {
            $parts = array_map('trim', explode(',', $location));
            if (!$city && isset($parts[0])) $city = $parts[0];
            if (!$barangay && isset($parts[1])) $barangay = $parts[1];
            if (!$province && isset($parts[2])) $province = $parts[2];
        }

        if (!$city) $city = 'Island Garden City of Samal';
        if (!$barangay) $barangay = 'Poblacion';
        if (!$province) $province = 'Davao del Norte';
        if (!$street) $street = 'Brgy. ' . $barangay . ', ' . $city;

        $clientId = IdGenerator::generate('client');

        $client = Client::create([
            'CLIENT_ID'      => $clientId,
            'FIRST_NAME'     => $firstName,
            'LAST_NAME'      => $lastName,
            'STREET'         => $street,
            'BARANGAY'       => $barangay,
            'CITY'           => $city,
            'PROVINCE'       => $province,
            'LANDMARK'       => $landmark ?: null,
            'CONTACT_NUMBER' => $contactNumber,
            'EMAIL_ADDRESS'  => $email,
            'PASSWORD'       => Hash::make($password),
        ]);

        $fullName = trim($client->FIRST_NAME . ' ' . $client->LAST_NAME);

        return response()->json([
            'status'  => 'success',
            'message' => 'Account created successfully! Welcome to NNic Prints & Crafts.',
            'client'  => [
                'id'            => $client->CLIENT_ID,
                'clientId'      => $client->CLIENT_ID,
                'name'          => $fullName,
                'fullName'      => $fullName,
                'firstName'     => $client->FIRST_NAME,
                'lastName'      => $client->LAST_NAME,
                'email'         => $client->EMAIL_ADDRESS,
                'contact'       => $client->CONTACT_NUMBER,
                'address'       => implode(', ', array_filter([$client->STREET, $client->BARANGAY, $client->CITY, $client->PROVINCE])),
                'role'          => 'customer',
            ]
        ], 201);
    }

    /**
     * Customer login against CLIENT table.
     */
    public function loginClient(Request $request)
    {
        $validated = $request->validate([
            'email'    => 'required|string',
            'password' => 'required|string',
        ]);

        $email = strtolower(trim($validated['email']));
        $client = Client::where('EMAIL_ADDRESS', $email)->first();

        if (!$client) {
            return response()->json(['message' => 'Invalid email or password.'], 401);
        }

        $valid = Hash::check($validated['password'], $client->PASSWORD)
            || $client->PASSWORD === $validated['password'];

        if (!$valid) {
            return response()->json(['message' => 'Invalid email or password.'], 401);
        }

        $fullName = trim($client->FIRST_NAME . ' ' . $client->LAST_NAME);

        return response()->json([
            'status' => 'success',
            'client' => [
                'id'            => $client->CLIENT_ID,
                'clientId'      => $client->CLIENT_ID,
                'name'          => $fullName,
                'fullName'      => $fullName,
                'firstName'     => $client->FIRST_NAME,
                'lastName'      => $client->LAST_NAME,
                'email'         => $client->EMAIL_ADDRESS,
                'contact'       => $client->CONTACT_NUMBER,
                'address'       => implode(', ', array_filter([$client->STREET, $client->BARANGAY, $client->CITY, $client->PROVINCE])),
                'role'          => 'customer',
            ]
        ]);
    }
}
