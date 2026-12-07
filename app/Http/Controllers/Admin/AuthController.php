<?php

namespace App\Http\Controllers\Admin;

use App\Models\AdministratorAccount;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends AdminBaseController
{
    public function login(Request $request)
    {
        $validated = $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        $admin = AdministratorAccount::where('EMAIL_ADDRESS', strtolower(trim($validated['email'])))->first();

        if (!$admin) {
            return response()->json(['message' => 'Invalid email or password.'], 401);
        }

        // Check password (supports Bcrypt or plain if legacy)
        $passwordMatches = Hash::check($validated['password'], $admin->PASSWORD) 
            || $validated['password'] === $admin->PASSWORD;

        if (!$passwordMatches) {
            return response()->json(['message' => 'Invalid email or password.'], 401);
        }

        if ($admin->ACCOUNT_STATUS === 'pending') {
            return response()->json([
                'message' => 'Your account request is still pending approval by the main administrator.'
            ], 403);
        }

        if ($admin->ACCOUNT_STATUS === 'declined') {
            return response()->json([
                'message' => 'Your partner account request has been declined.'
            ], 403);
        }

        return response()->json([
            'status'          => 'success',
            'administratorId' => $admin->ADMINISTRATOR_ID,
            'role'            => $admin->ADMINISTRATOR_ID === self::MAIN_ADMIN_ID ? 'main' : 'partner',
            'businessName'    => $admin->BUSINESS_NAME,
            'email'           => $admin->EMAIL_ADDRESS,
        ]);
    }

    public function register(Request $request)
    {
        $validated = $request->validate([
            'business_name'  => 'required|string|max:150',
            'business_type'  => 'required|string|max:20',
            'street'         => 'required|string|max:150',
            'barangay'       => 'required|string|max:100',
            'city'           => 'required|string|max:100',
            'province'       => 'required|string|max:100',
            'landmark'       => 'nullable|string|max:150',
            'contact_number' => 'required|string|max:20',
            'email_address'  => 'required|email|max:150|unique:administrator_account,EMAIL_ADDRESS',
            'password'       => 'required|string|min:8',
        ]);

        // Generate partner ID safely (handles gaps and prevents primary key collisions)
        $maxNum = AdministratorAccount::where('ADMINISTRATOR_ID', 'like', 'PTR-%')
            ->get()
            ->map(function ($acc) {
                return (int) preg_replace('/\D/', '', $acc->ADMINISTRATOR_ID);
            })
            ->max() ?? 0;

        do {
            $maxNum++;
            $partnerId = sprintf('PTR-%03d', $maxNum);
        } while (AdministratorAccount::where('ADMINISTRATOR_ID', $partnerId)->exists());

        $admin = AdministratorAccount::create([
            'ADMINISTRATOR_ID' => $partnerId,
            'BUSINESS_NAME'    => $validated['business_name'],
            'BUSINESS_TYPE'    => $validated['business_type'],
            'ACCOUNT_STATUS'   => 'pending',
            'STREET'           => $validated['street'],
            'BARANGAY'         => $validated['barangay'],
            'CITY'             => $validated['city'],
            'PROVINCE'         => $validated['province'],
            'LANDMARK'         => $validated['landmark'] ?? null,
            'CONTACT_NUMBER'   => $validated['contact_number'],
            'EMAIL_ADDRESS'    => strtolower(trim($validated['email_address'])),
            'PASSWORD'         => Hash::make($validated['password']),
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Account request sent. You can log in once the main administrator accepts it.',
            'id'      => $partnerId,
        ], 201);
    }
}
