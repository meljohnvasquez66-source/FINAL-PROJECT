<?php

namespace App\Http\Controllers\Admin;

use App\Models\AdministratorAccount;
use Illuminate\Http\Request;

class PartnerController extends AdminBaseController
{
    public function requests(Request $request)
    {
        $requests = AdministratorAccount::where('ACCOUNT_STATUS', 'pending')
            ->where('ADMINISTRATOR_ID', '!=', self::MAIN_ADMIN_ID)
            ->get()->map(function ($p) {
                return [
                    'id'       => $p->ADMINISTRATOR_ID,
                    'name'     => $p->BUSINESS_NAME,
                    'type'     => $p->BUSINESS_TYPE,
                    'street'   => $p->STREET,
                    'barangay' => $p->BARANGAY,
                    'city'     => $p->CITY,
                    'province' => $p->PROVINCE,
                    'landmark' => $p->LANDMARK ?: '—',
                    'contact'  => $p->CONTACT_NUMBER,
                    'email'    => $p->EMAIL_ADDRESS,
                    'status'   => 'Pending',
                ];
            });

        return response()->json($requests);
    }

    public function accepted(Request $request)
    {
        $accepted = AdministratorAccount::where('ACCOUNT_STATUS', 'accepted')
            ->where('ADMINISTRATOR_ID', '!=', self::MAIN_ADMIN_ID)
            ->get()->map(function ($p) {
                return [
                    'id'       => $p->ADMINISTRATOR_ID,
                    'name'     => $p->BUSINESS_NAME,
                    'type'     => $p->BUSINESS_TYPE,
                    'street'   => $p->STREET,
                    'barangay' => $p->BARANGAY,
                    'city'     => $p->CITY,
                    'province' => $p->PROVINCE,
                    'landmark' => $p->LANDMARK ?: '—',
                    'contact'  => $p->CONTACT_NUMBER,
                    'email'    => $p->EMAIL_ADDRESS,
                    'status'   => 'Accepted',
                ];
            });

        return response()->json($accepted);
    }

    public function info(Request $request, $id)
    {
        $p = AdministratorAccount::where('ADMINISTRATOR_ID', $id)->firstOrFail();
        return response()->json([
            'id'       => $p->ADMINISTRATOR_ID,
            'name'     => $p->BUSINESS_NAME,
            'type'     => $p->BUSINESS_TYPE,
            'street'   => $p->STREET,
            'barangay' => $p->BARANGAY,
            'city'     => $p->CITY,
            'province' => $p->PROVINCE,
            'landmark' => $p->LANDMARK ?: '—',
            'contact'  => $p->CONTACT_NUMBER,
            'email'    => $p->EMAIL_ADDRESS,
            'status'   => ucfirst($p->ACCOUNT_STATUS),
        ]);
    }

    public function accept(Request $request, $id)
    {
        $p = AdministratorAccount::where('ADMINISTRATOR_ID', $id)->firstOrFail();
        $p->ACCOUNT_STATUS = 'accepted';
        $p->save();

        return response()->json(['status' => 'success', 'message' => 'Partner account accepted.']);
    }

    public function decline(Request $request, $id)
    {
        $p = AdministratorAccount::where('ADMINISTRATOR_ID', $id)->firstOrFail();
        $p->ACCOUNT_STATUS = 'declined';
        $p->save();

        return response()->json(['status' => 'success', 'message' => 'Partner account declined.']);
    }
}
