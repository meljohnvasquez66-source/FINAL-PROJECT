<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class AdminBaseController extends Controller
{
    const MAIN_ADMIN_ID = 'ADM-001';

    protected function getAdminId(Request $request): string
    {
        return $request->header('X-Administrator-Id') 
            ?: $request->input('admin_id') 
            ?: self::MAIN_ADMIN_ID;
    }

    protected function isMainAdmin(Request $request): bool
    {
        return $this->getAdminId($request) === self::MAIN_ADMIN_ID;
    }

    protected function scopeAdmin($query, Request $request, string $column = 'ADMINISTRATOR_ID')
    {
        $adminId = $this->getAdminId($request);
        if (!$this->isMainAdmin($request)) {
            $query->where($column, $adminId);
        }
        return $query;
    }
}
