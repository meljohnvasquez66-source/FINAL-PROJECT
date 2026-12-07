<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class SubcompanyProductSizeStock
 *
 * Inventory records per size/variation for partner store products.
 *
 * @property string $SUBCOMPANY_SIZE_STOCK_ID Primary key (e.g. SSS-0001)
 * @property string $SUBCOMPANY_PRODUCT_ID    Parent partner product ID
 * @property string $SIZE                     Size / variation name
 * @property int    $STOCKS                   Inventory available
 */
class SubcompanyProductSizeStock extends Model
{
    protected $table = 'subcompany_product_size_stock';
    protected $primaryKey = 'SUBCOMPANY_SIZE_STOCK_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    public function product()
    {
        return $this->belongsTo(SubcompanyProduct::class, 'SUBCOMPANY_PRODUCT_ID', 'SUBCOMPANY_PRODUCT_ID');
    }
}
