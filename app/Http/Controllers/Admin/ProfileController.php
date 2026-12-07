<?php

namespace App\Http\Controllers\Admin;

use App\Models\AdministratorAccount;
use Illuminate\Http\Request;

class ProfileController extends AdminBaseController
{
    /**
     * Fetch and present the logged-in administrator's business information from ADMINISTRATOR_ACCOUNT.
     */
    public function show(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $admin = AdministratorAccount::where('ADMINISTRATOR_ID', $adminId)->first();

        if (!$admin) {
            return response()->json(['message' => 'Business profile not found.'], 404);
        }

        return response()->json([
            'id'            => $admin->ADMINISTRATOR_ID,
            'name'          => $admin->BUSINESS_NAME,
            'businessName'  => $admin->BUSINESS_NAME,
            'type'          => $admin->BUSINESS_TYPE,
            'businessType'  => $admin->BUSINESS_TYPE,
            'status'        => ucfirst($admin->ACCOUNT_STATUS),
            'accountStatus' => ucfirst($admin->ACCOUNT_STATUS),
            'street'        => $admin->STREET,
            'barangay'      => $admin->BARANGAY,
            'city'          => $admin->CITY,
            'province'      => $admin->PROVINCE,
            'landmark'      => $admin->LANDMARK ?: '—',
            'contact'       => $admin->CONTACT_NUMBER,
            'contactNumber' => $admin->CONTACT_NUMBER,
            'email'         => $admin->EMAIL_ADDRESS,
            'emailAddress'  => $admin->EMAIL_ADDRESS,
        ]);
    }
}
