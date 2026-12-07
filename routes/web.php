<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;   // <-- add this line



// paste this at the bottom
Route::get('/add-client', function () {
    DB::table('client')->insert([
        'CLIENT_ID'      => 'CLT-0003',
        'FIRST_NAME'     => 'Pedro',
        'LAST_NAME'      => 'Reyes',
        'STREET'         => 'Quezon St.',
        'BARANGAY'       => 'Magugpo',
        'CITY'           => 'Tagum City',
        'PROVINCE'       => 'Davao del Norte',
        'LANDMARK'       => null,
        'CONTACT_NUMBER' => '09111222333',
        'EMAIL_ADDRESS'  => 'pedro@example.com',
        'PASSWORD'       => 'password123',
    ]);

    return 'Inserted!';
});