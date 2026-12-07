<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class ModifiedProductCheckout
 *
 * Stores personalized / custom craft order specifications submitted by customers.
 *
 * @property string      $MODIFIED_ID          Primary key (e.g. MOD-0001)
 * @property string      $CART_ORDER_ID        Foreign key referencing cart_order(CART_ID)
 * @property string      $SERVICE_CATEGORY     Category (e.g. 'Photo Printing', 'Custom T-shirt')
 * @property string|null $PERSONAL_DESCRIPTION  Customer custom instructions / design notes
 * @property string      $IMAGE_NAME           Uploaded reference or design filename
 * @property int         $QUANTITY             Quantity requested
 * @property int|null    $BACK_TO_BACK         1 = Double-sided, 0 = Single-sided, NULL = N/A
 * @property float       $PRICE                Agreed or estimated unit price
 */
class ModifiedProductCheckout extends Model
{
    protected $table = 'modified_product_checkout';
    protected $primaryKey = 'MODIFIED_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    /**
     * Relationship: The parent order this custom craft item belongs to.
     */
    public function cartOrder()
    {
        return $this->belongsTo(CartOrder::class, 'CART_ORDER_ID', 'CART_ID');
    }
}
