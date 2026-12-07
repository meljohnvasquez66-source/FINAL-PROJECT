<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class CartItem
 *
 * Line item in an order linking to either a main company product or a partner product.
 *
 * @property string      $CART_ITEM_ID          Primary key (e.g. ITM-0001)
 * @property string      $CART_ORDER_ID         Parent order ID
 * @property string|null $COMPANY_PRODUCT_ID    Referenced company product (if main store)
 * @property string|null $SUBCOMPANY_PRODUCT_ID Referenced partner product (if partner store)
 * @property string|null $SIZE                  Selected size / finish variation
 * @property int         $QUANTITY              Purchased units
 * @property float       $AMOUNT                Subtotal amount
 */
class CartItem extends Model
{
    protected $table = 'cart_item';
    protected $primaryKey = 'CART_ITEM_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    /**
     * Relationship: The order containing this line item.
     */
    public function cartOrder()
    {
        return $this->belongsTo(CartOrder::class, 'CART_ORDER_ID', 'CART_ID');
    }

    /**
     * Relationship: The main company product (if applicable).
     */
    public function companyProduct()
    {
        return $this->belongsTo(CompanyProduct::class, 'COMPANY_PRODUCT_ID', 'COMPANY_PRODUCT_ID');
    }

    /**
     * Relationship: The partner subcompany product (if applicable).
     */
    public function subcompanyProduct()
    {
        return $this->belongsTo(SubcompanyProduct::class, 'SUBCOMPANY_PRODUCT_ID', 'SUBCOMPANY_PRODUCT_ID');
    }
}
