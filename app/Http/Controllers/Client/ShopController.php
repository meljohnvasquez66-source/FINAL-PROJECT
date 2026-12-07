<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\CompanyProduct;
use App\Models\CompanyProductSizeStock;
use App\Models\SubcompanyProduct;
use App\Models\SubcompanyProductSizeStock;
use App\Models\AdministratorAccount;
use App\Models\LikeProduct;
use App\Services\IdGenerator;
use Illuminate\Support\Facades\DB;

class ShopController extends Controller
{
    /**
     * Get the navigation categories: All Products, NNic Official, and Partner Businesses.
     */
    public function categories()
    {
        $partners = AdministratorAccount::where('ACCOUNT_STATUS', 'accepted')
            ->where('ADMINISTRATOR_ID', '!=', 'ADM-001')
            ->orderBy('BUSINESS_NAME')
            ->get(['ADMINISTRATOR_ID', 'BUSINESS_NAME']);

        $list = [
            [
                'id'    => 'all',
                'name'  => 'All Products',
                'type'  => 'all'
            ],
            [
                'id'    => 'ADM-001',
                'name'  => 'NNic Official Products',
                'type'  => 'company'
            ]
        ];

        foreach ($partners as $p) {
            $list[] = [
                'id'    => $p->ADMINISTRATOR_ID,
                'name'  => $p->BUSINESS_NAME,
                'type'  => 'partner'
            ];
        }

        return response()->json($list);
    }

    /**
     * Get products matching the category / partner filter and optional search.
     */
    public function products(Request $request)
    {
        $filter = $request->query('filter', 'all');
        $search = trim($request->query('search', ''));
        $clientId = $request->query('client_id');

        // Fetch liked product IDs for this client if logged in
        $likedCompany = [];
        $likedSubcompany = [];
        if ($clientId) {
            $likes = LikeProduct::where('CLIENT_ID', $clientId)->get();
            $likedCompany = $likes->pluck('COMPANY_PRODUCT_ID')->filter()->toArray();
            $likedSubcompany = $likes->pluck('SUBCOMPANY_PRODUCT_ID')->filter()->toArray();
        }

        $results = [];

        // 1. COMPANY PRODUCTS (NNic Official)
        if ($filter === 'all' || $filter === 'company' || $filter === 'ADM-001') {
            $compQuery = CompanyProduct::where('IS_ACTIVE', 1);

            if ($search !== '') {
                $compQuery->where(function ($q) use ($search) {
                    $q->where('PRODUCT_NAME', 'LIKE', "%{$search}%")
                      ->orWhere('SHORT_DESCRIPTION', 'LIKE', "%{$search}%");
                });
            }

            $compProducts = $compQuery->get();

            // Load size stocks
            $compIds = $compProducts->pluck('COMPANY_PRODUCT_ID')->toArray();
            $allCompSizes = CompanyProductSizeStock::whereIn('COMPANY_PRODUCT_ID', $compIds)->get();

            foreach ($compProducts as $cp) {
                $sizes = $allCompSizes->where('COMPANY_PRODUCT_ID', $cp->COMPANY_PRODUCT_ID)->values();
                $minPrice = $sizes->count() ? floatval($sizes->min('PRICE')) : 0.00;
                $totalStocks = $sizes->count() ? intval($sizes->sum('STOCKS')) : 0;

                $sizeList = $sizes->map(function ($s) {
                    return [
                        'sizeStockId' => $s->SIZE_STOCK_ID,
                        'id'          => $s->SIZE_STOCK_ID,
                        'size'        => $s->SIZE,
                        'price'       => floatval($s->PRICE),
                        'stocks'      => intval($s->STOCKS),
                        'isOutOfStock'=> intval($s->STOCKS) <= 0
                    ];
                });

                $results[] = [
                    'id'           => $cp->COMPANY_PRODUCT_ID,
                    'type'         => 'company',
                    'businessId'   => 'ADM-001',
                    'businessName' => 'NNic Prints & Crafts',
                    'name'         => $cp->PRODUCT_NAME,
                    'description'  => $cp->SHORT_DESCRIPTION,
                    'imageName'    => $cp->IMAGE_NAME,
                    'label'        => $cp->PRODUCT_LABEL,
                    'minPrice'     => $minPrice,
                    'totalStocks'  => $totalStocks,
                    'sizes'        => $sizeList,
                    'isLiked'      => in_array($cp->COMPANY_PRODUCT_ID, $likedCompany)
                ];
            }
        }

        // 2. SUBCOMPANY PRODUCTS (Partner Micro-Enterprises)
        if ($filter === 'all' || $filter === 'partner' || str_starts_with($filter, 'PTR-')) {
            $subQuery = SubcompanyProduct::where('IS_ACTIVE', 1);

            if (str_starts_with($filter, 'PTR-')) {
                $subQuery->where('ADMINISTRATOR_ID', $filter);
            }

            if ($search !== '') {
                $subQuery->where(function ($q) use ($search) {
                    $q->where('PRODUCT_NAME', 'LIKE', "%{$search}%")
                      ->orWhere('SHORT_DESCRIPTION', 'LIKE', "%{$search}%");
                });
            }

            $subProducts = $subQuery->get();

            // Load partner names
            $adminIds = $subProducts->pluck('ADMINISTRATOR_ID')->unique()->toArray();
            $admins = AdministratorAccount::whereIn('ADMINISTRATOR_ID', $adminIds)->get()->keyBy('ADMINISTRATOR_ID');

            // Load subcompany size stocks
            $subIds = $subProducts->pluck('SUBCOMPANY_PRODUCT_ID')->toArray();
            $allSubSizes = SubcompanyProductSizeStock::whereIn('SUBCOMPANY_PRODUCT_ID', $subIds)->get();

            foreach ($subProducts as $sp) {
                $bName = isset($admins[$sp->ADMINISTRATOR_ID]) ? $admins[$sp->ADMINISTRATOR_ID]->BUSINESS_NAME : 'Partner Artisan';

                // Check search match on business name if needed
                if ($search !== '' && !str_contains(strtolower($sp->PRODUCT_NAME), strtolower($search)) && !str_contains(strtolower($sp->SHORT_DESCRIPTION), strtolower($search)) && !str_contains(strtolower($bName), strtolower($search))) {
                    continue;
                }

                $sizes = $allSubSizes->where('SUBCOMPANY_PRODUCT_ID', $sp->SUBCOMPANY_PRODUCT_ID)->values();
                $minPrice = $sizes->count() ? floatval($sizes->min('PRICE')) : 0.00;
                $totalStocks = $sizes->count() ? intval($sizes->sum('STOCKS')) : 0;

                $sizeList = $sizes->map(function ($s) {
                    return [
                        'sizeStockId' => $s->SUBCOMPANY_SIZE_STOCK_ID,
                        'id'          => $s->SUBCOMPANY_SIZE_STOCK_ID,
                        'size'        => $s->SIZE,
                        'price'       => floatval($s->PRICE),
                        'stocks'      => intval($s->STOCKS),
                        'isOutOfStock'=> intval($s->STOCKS) <= 0
                    ];
                });

                $results[] = [
                    'id'           => $sp->SUBCOMPANY_PRODUCT_ID,
                    'type'         => 'subcompany',
                    'businessId'   => $sp->ADMINISTRATOR_ID,
                    'businessName' => $bName,
                    'name'         => $sp->PRODUCT_NAME,
                    'description'  => $sp->SHORT_DESCRIPTION,
                    'imageName'    => $sp->IMAGE_NAME,
                    'label'        => $sp->PRODUCT_LABEL,
                    'minPrice'     => $minPrice,
                    'totalStocks'  => $totalStocks,
                    'sizes'        => $sizeList,
                    'isLiked'      => in_array($sp->SUBCOMPANY_PRODUCT_ID, $likedSubcompany)
                ];
            }
        }

        return response()->json($results);
    }

    /**
     * Toggle like/favorite on a product for a registered client.
     */
    public function toggleLike(Request $request)
    {
        $clientId = $request->input('client_id');
        $productId = $request->input('product_id');

        if (!$clientId || !$productId) {
            return response()->json(['message' => 'Client ID and Product ID are required.'], 422);
        }

        $isCompany = str_starts_with($productId, 'PRD-');

        $query = LikeProduct::where('CLIENT_ID', $clientId);
        if ($isCompany) {
            $query->where('COMPANY_PRODUCT_ID', $productId);
        } else {
            $query->where('SUBCOMPANY_PRODUCT_ID', $productId);
        }

        $existing = $query->first();

        if ($existing) {
            $existing->delete();
            return response()->json([
                'status'  => 'success',
                'action'  => 'unliked',
                'isLiked' => false,
                'message' => 'Product removed from your favorites.'
            ]);
        }

        $likeId = IdGenerator::generate('like_product');
        LikeProduct::create([
            'LIKE_ID'               => $likeId,
            'CLIENT_ID'             => $clientId,
            'COMPANY_PRODUCT_ID'    => $isCompany ? $productId : null,
            'SUBCOMPANY_PRODUCT_ID' => $isCompany ? null : $productId,
        ]);

        return response()->json([
            'status'  => 'success',
            'action'  => 'liked',
            'isLiked' => true,
            'message' => 'Product added to your favorites!'
        ]);
    }

    /**
     * Check real-time stock and validate before adding to cart.
     */
    public function checkStock(Request $request)
    {
        $productId = $request->input('product_id');
        $sizeStockId = $request->input('size_stock_id');
        $quantity = intval($request->input('quantity', 1));

        $isCompany = str_starts_with($productId, 'PRD-');

        if ($isCompany) {
            $sizeStock = CompanyProductSizeStock::where('SIZE_STOCK_ID', $sizeStockId)->first();
        } else {
            $sizeStock = SubcompanyProductSizeStock::where('SUBCOMPANY_SIZE_STOCK_ID', $sizeStockId)->first();
        }

        if (!$sizeStock) {
            return response()->json(['message' => 'Selected size option not found.'], 404);
        }

        $available = intval($sizeStock->STOCKS);

        if ($available <= 0) {
            return response()->json([
                'status'    => 'error',
                'message'   => 'This size is currently out of stock (Stock: 0).',
                'stocks'    => 0,
                'available' => false
            ], 422);
        }

        if ($quantity > $available) {
            return response()->json([
                'status'    => 'error',
                'message'   => "Only {$available} item(s) available in stock.",
                'stocks'    => $available,
                'available' => false
            ], 422);
        }

        return response()->json([
            'status'    => 'success',
            'stocks'    => $available,
            'price'     => floatval($sizeStock->PRICE),
            'available' => true
        ]);
    }
}
