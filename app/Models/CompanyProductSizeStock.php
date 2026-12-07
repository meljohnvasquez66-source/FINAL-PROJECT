<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class CompanyProductSizeStock
 *
 * Inventory records per size/finish for main store products.
 *
 * @property string $SIZE_STOCK_ID      Primary key (e.g. CSS-0001)
 * @property string $COMPANY_PRODUCT_ID Parent product ID
 * @property string $SIZE               Size / variation name
 * @property int    $STOCKS             Inventory available
 */
class CompanyProductSizeStock extends Model
{
    protected $table = 'company_product_size_stock';
    protected $primaryKey = 'SIZE_STOCK_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    public function product()
    {
        return $this->belongsTo(CompanyProduct::class, 'COMPANY_PRODUCT_ID', 'COMPANY_PRODUCT_ID');
    }
}
