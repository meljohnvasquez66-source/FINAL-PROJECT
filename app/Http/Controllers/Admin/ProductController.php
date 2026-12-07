<?php

namespace App\Http\Controllers\Admin;

use App\Models\CompanyProduct;
use App\Models\CompanyProductSizeStock;
use App\Models\FeaturedProduct;
use App\Models\SubcompanyProduct;
use App\Models\SubcompanyProductSizeStock;
use App\Models\LikeProduct;
use App\Services\IdGenerator;
use Illuminate\Http\Request;

class ProductController extends AdminBaseController
{
    /**
     * List products for "My Products and Stocks" (my-products.html).
     */
    public function index(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        if ($isMain) {
            $query = CompanyProduct::where('IS_ACTIVE', 1)->with('sizeStocks');
        } else {
            $query = SubcompanyProduct::where('ADMINISTRATOR_ID', $adminId)->where('IS_ACTIVE', 1)->with('sizeStocks');
        }

        $products = $query->get()->map(function ($p) use ($isMain) {
            $id = $isMain ? $p->COMPANY_PRODUCT_ID : $p->SUBCOMPANY_PRODUCT_ID;
            $sizes = $p->sizeStocks;
            $totalStock = $sizes->sum('STOCKS');
            
            $minPrice = $sizes->min('PRICE') ?? 0;
            $maxPrice = $sizes->max('PRICE') ?? 0;
            if ($minPrice == $maxPrice || $sizes->isEmpty()) {
                $priceDisplay = number_format($minPrice, 2);
            } else {
                $priceDisplay = number_format($minPrice, 2) . ' - ' . number_format($maxPrice, 2);
            }

            return [
                'id'            => $id,
                'name'          => $p->PRODUCT_NAME,
                'productName'   => $p->PRODUCT_NAME,
                'description'   => $p->SHORT_DESCRIPTION,
                'imageName'     => $p->IMAGE_NAME,
                'productLabel'  => $p->PRODUCT_LABEL,
                'totalStock'    => $totalStock,
                'price'         => number_format($minPrice, 2),
                'priceDisplay'  => $priceDisplay,
                'sizes'         => $sizes->map(function ($s) use ($isMain) {
                    return [
                        'id'     => $isMain ? $s->SIZE_STOCK_ID : $s->SUBCOMPANY_SIZE_STOCK_ID,
                        'size'   => $s->SIZE,
                        'price'  => (float) $s->PRICE,
                        'stocks' => (int) $s->STOCKS,
                    ];
                }),
                // Array format compatibility:
                0 => $p->PRODUCT_NAME,
                1 => $priceDisplay,
                2 => (string) $totalStock,
                3 => $id
            ];
        });

        return response()->json($products);
    }

    /**
     * Get sizes for a specific product.
     */
    public function getSizes(Request $request, $id)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        if ($isMain) {
            $product = CompanyProduct::where('COMPANY_PRODUCT_ID', $id)->firstOrFail();
            $sizes = CompanyProductSizeStock::where('COMPANY_PRODUCT_ID', $id)->get();
        } else {
            $product = SubcompanyProduct::where('SUBCOMPANY_PRODUCT_ID', $id)
                ->where('ADMINISTRATOR_ID', $adminId)
                ->firstOrFail();
            $sizes = SubcompanyProductSizeStock::where('SUBCOMPANY_PRODUCT_ID', $id)->get();
        }

        return response()->json([
            'productId'   => $id,
            'productName' => $product->PRODUCT_NAME,
            'sizes'       => $sizes->map(function ($s) use ($isMain) {
                return [
                    'id'     => $isMain ? $s->SIZE_STOCK_ID : $s->SUBCOMPANY_SIZE_STOCK_ID,
                    'size'   => $s->SIZE,
                    'price'  => (float) $s->PRICE,
                    'stocks' => (int) $s->STOCKS,
                ];
            })
        ]);
    }

    /**
     * Save/Update sizes & stocks for a specific product.
     */
    public function saveSizes(Request $request, $id)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);
        $sizesData = $request->input('sizes', []);

        if ($isMain) {
            $product = CompanyProduct::where('COMPANY_PRODUCT_ID', $id)->firstOrFail();
            CompanyProductSizeStock::where('COMPANY_PRODUCT_ID', $id)->delete();

            foreach ($sizesData as $s) {
                if (empty($s['size'])) continue;
                CompanyProductSizeStock::create([
                    'SIZE_STOCK_ID'      => IdGenerator::generate('company_product_size_stock'),
                    'COMPANY_PRODUCT_ID' => $id,
                    'SIZE'               => $s['size'],
                    'PRICE'              => floatval($s['price'] ?? 0),
                    'STOCKS'             => intval($s['stocks'] ?? 0),
                ]);
            }
        } else {
            $product = SubcompanyProduct::where('SUBCOMPANY_PRODUCT_ID', $id)
                ->where('ADMINISTRATOR_ID', $adminId)
                ->firstOrFail();
            SubcompanyProductSizeStock::where('SUBCOMPANY_PRODUCT_ID', $id)->delete();

            foreach ($sizesData as $s) {
                if (empty($s['size'])) continue;
                SubcompanyProductSizeStock::create([
                    'SUBCOMPANY_SIZE_STOCK_ID' => IdGenerator::generate('subcompany_product_size_stock'),
                    'SUBCOMPANY_PRODUCT_ID'    => $id,
                    'SIZE'                     => $s['size'],
                    'PRICE'                    => floatval($s['price'] ?? 0),
                    'STOCKS'                   => intval($s['stocks'] ?? 0),
                ]);
            }
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Sizes and stocks updated successfully.'
        ]);
    }

    /**
     * Create product with sizes (add-product.html).
     */
    public function store(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        $validated = $request->validate([
            'product_name'      => 'required|string|max:150',
            'short_description' => 'required|string|max:255',
        ]);

        $sizes = $request->input('sizes', []);
        if (is_string($sizes)) {
            $sizes = json_decode($sizes, true) ?: [];
        }

        $imageName = 'product_' . time() . '.jpg';
        if ($request->hasFile('product_image')) {
            $request->validate(['product_image' => 'image|mimes:jpg,jpeg,png,webp|max:4096']);
            $file = $request->file('product_image');
            $imageName = 'product_' . time() . '_' . \Illuminate\Support\Str::random(6) . '.' . $file->getClientOriginalExtension();
            $file->storeAs('product-images', $imageName, 'public');
        }

        if ($isMain) {
            $prodId = IdGenerator::generate('company_product');
            $prod = CompanyProduct::create([
                'COMPANY_PRODUCT_ID' => $prodId,
                'PRODUCT_NAME'       => $validated['product_name'],
                'SHORT_DESCRIPTION'  => $validated['short_description'],
                'IMAGE_NAME'         => $imageName,
                'IS_ACTIVE'          => 1,
                'PRODUCT_LABEL'      => $request->input('product_label'),
            ]);

            if (!empty($sizes)) {
                foreach ($sizes as $s) {
                    if (empty($s['size'])) continue;
                    CompanyProductSizeStock::create([
                        'SIZE_STOCK_ID'      => IdGenerator::generate('company_product_size_stock'),
                        'COMPANY_PRODUCT_ID' => $prodId,
                        'SIZE'               => $s['size'],
                        'PRICE'              => floatval($s['price'] ?? 0),
                        'STOCKS'             => intval($s['stocks'] ?? 0),
                    ]);
                }
            } else {
                CompanyProductSizeStock::create([
                    'SIZE_STOCK_ID'      => IdGenerator::generate('company_product_size_stock'),
                    'COMPANY_PRODUCT_ID' => $prodId,
                    'SIZE'               => 'Standard',
                    'PRICE'              => floatval($request->input('price', 0)),
                    'STOCKS'             => intval($request->input('stocks', 0)),
                ]);
            }
        } else {
            $prodId = IdGenerator::generate('subcompany_product');
            $prod = SubcompanyProduct::create([
                'SUBCOMPANY_PRODUCT_ID' => $prodId,
                'ADMINISTRATOR_ID'      => $adminId,
                'PRODUCT_NAME'          => $validated['product_name'],
                'SHORT_DESCRIPTION'     => $validated['short_description'],
                'IMAGE_NAME'            => $imageName,
                'IS_ACTIVE'             => 1,
                'PRODUCT_LABEL'         => $request->input('product_label'),
            ]);

            if (!empty($sizes)) {
                foreach ($sizes as $s) {
                    if (empty($s['size'])) continue;
                    SubcompanyProductSizeStock::create([
                        'SUBCOMPANY_SIZE_STOCK_ID' => IdGenerator::generate('subcompany_product_size_stock'),
                        'SUBCOMPANY_PRODUCT_ID'    => $prodId,
                        'SIZE'                     => $s['size'],
                        'PRICE'                    => floatval($s['price'] ?? 0),
                        'STOCKS'                   => intval($s['stocks'] ?? 0),
                    ]);
                }
            } else {
                SubcompanyProductSizeStock::create([
                    'SUBCOMPANY_SIZE_STOCK_ID' => IdGenerator::generate('subcompany_product_size_stock'),
                    'SUBCOMPANY_PRODUCT_ID'    => $prodId,
                    'SIZE'                     => 'Standard',
                    'PRICE'                    => floatval($request->input('price', 0)),
                    'STOCKS'                   => intval($request->input('stocks', 0)),
                ]);
            }
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Product added to the catalog.',
            'product' => $prod
        ], 201);
    }

    /**
     * Active shop products for remove-products.html
     */
    public function shopProducts(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        if ($isMain) {
            $products = CompanyProduct::where('IS_ACTIVE', 1)->get()->map(function ($p) {
                return [
                    'id'     => $p->COMPANY_PRODUCT_ID,
                    'name'   => $p->PRODUCT_NAME,
                    'status' => 'In Shop',
                    0        => $p->PRODUCT_NAME,
                    1        => 'In Shop',
                    2        => $p->COMPANY_PRODUCT_ID
                ];
            });
        } else {
            $products = SubcompanyProduct::where('ADMINISTRATOR_ID', $adminId)->where('IS_ACTIVE', 1)->get()->map(function ($p) {
                return [
                    'id'     => $p->SUBCOMPANY_PRODUCT_ID,
                    'name'   => $p->PRODUCT_NAME,
                    'status' => 'In Shop',
                    0        => $p->PRODUCT_NAME,
                    1        => 'In Shop',
                    2        => $p->SUBCOMPANY_PRODUCT_ID
                ];
            });
        }

        return response()->json($products);
    }

    /**
     * Remove a product completely including related size_stock rows.
     */
    public function remove(Request $request, $nameOrId)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        if ($isMain) {
            $product = CompanyProduct::where('COMPANY_PRODUCT_ID', $nameOrId)
                ->orWhere('PRODUCT_NAME', $nameOrId)
                ->first();

            if ($product) {
                $pid = $product->COMPANY_PRODUCT_ID;
                CompanyProductSizeStock::where('COMPANY_PRODUCT_ID', $pid)->delete();
                FeaturedProduct::where('COMPANY_PRODUCT_ID', $pid)->delete();
                LikeProduct::where('COMPANY_PRODUCT_ID', $pid)->delete();
                $product->delete();
            }
        } else {
            $product = SubcompanyProduct::where('ADMINISTRATOR_ID', $adminId)
                ->where(function($q) use ($nameOrId) {
                    $q->where('SUBCOMPANY_PRODUCT_ID', $nameOrId)
                      ->orWhere('PRODUCT_NAME', $nameOrId);
                })->first();

            if ($product) {
                $pid = $product->SUBCOMPANY_PRODUCT_ID;
                SubcompanyProductSizeStock::where('SUBCOMPANY_PRODUCT_ID', $pid)->delete();
                FeaturedProduct::where('SUBCOMPANY_PRODUCT_ID', $pid)->delete();
                LikeProduct::where('SUBCOMPANY_PRODUCT_ID', $pid)->delete();
                $product->delete();
            }
        }

        return response()->json(['status' => 'success', 'message' => 'Product removed from system.']);
    }

    /**
     * Fetch labels for product-labelling.html
     */
    public function labels(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);

        if ($isMain) {
            $products = CompanyProduct::with('featuredProducts')->get();
        } else {
            $products = SubcompanyProduct::where('ADMINISTRATOR_ID', $adminId)->with('featuredProducts')->get();
        }

        $list = $products->map(function ($p) {
            $feat = $p->featuredProducts->first();
            $label = $p->PRODUCT_LABEL ?: ($feat ? $feat->LABEL : 'None');
            $discount = ($feat ? $feat->DISCOUNT_LABEL : '');
            
            if (strtolower($label) !== 'discounted' || !$p->IS_ACTIVE) {
                $discount = '';
            }

            return [
                'name'          => $p->PRODUCT_NAME,
                'label'         => $label ?: 'None',
                'discount'      => $discount,
                'isActive'      => (bool) $p->IS_ACTIVE,
                0               => $p->PRODUCT_NAME,
                1               => $label ?: 'None',
                2               => $discount,
                3               => (bool) $p->IS_ACTIVE
            ];
        });

        return response()->json($list);
    }

    /**
     * Save labels for product-labelling.html
     */
    public function saveLabels(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $isMain = $this->isMainAdmin($request);
        $items = $request->input('labels', []);

        foreach ($items as $item) {
            $name = $item['name'] ?? null;
            $label = $item['label'] ?? 'None';
            $discount = $item['discount'] ?? '';
            $active = !empty($item['active']) ? 1 : 0;

            if (!$name) continue;

            if (strtolower($label) !== 'discounted' || !$active) {
                $discount = '';
            }

            if ($isMain) {
                $cp = CompanyProduct::where('PRODUCT_NAME', $name)->first();
                if ($cp) {
                    $cp->PRODUCT_LABEL = $label === 'None' ? null : $label;
                    $cp->IS_ACTIVE = $active;
                    $cp->save();

                    FeaturedProduct::updateOrCreate(
                        ['COMPANY_PRODUCT_ID' => $cp->COMPANY_PRODUCT_ID],
                        [
                            'FEATURED_ID'    => IdGenerator::generate('featured_product'),
                            'LABEL'          => $label,
                            'DISCOUNT_LABEL' => $discount,
                            'IS_ACTIVE'      => $active,
                        ]
                    );
                }
            } else {
                $sp = SubcompanyProduct::where('ADMINISTRATOR_ID', $adminId)->where('PRODUCT_NAME', $name)->first();
                if ($sp) {
                    $sp->PRODUCT_LABEL = $label === 'None' ? null : $label;
                    $sp->IS_ACTIVE = $active;
                    $sp->save();

                    FeaturedProduct::updateOrCreate(
                        ['SUBCOMPANY_PRODUCT_ID' => $sp->SUBCOMPANY_PRODUCT_ID],
                        [
                            'FEATURED_ID'    => IdGenerator::generate('featured_product'),
                            'LABEL'          => $label,
                            'DISCOUNT_LABEL' => $discount,
                            'IS_ACTIVE'      => $active,
                        ]
                    );
                }
            }
        }

        return response()->json(['status' => 'success', 'message' => 'Product labels updated successfully.']);
    }
}
