<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class CartOrder
 *
 * Master orders table tracking client purchases and custom craft requests.
 *
 * @property string $CART_ID             Primary key (e.g. NN-0001, NN-0002)
 * @property string $CLIENT_ID           Foreign key referencing client(CLIENT_ID)
 * @property string $ADMINISTRATOR_ID    Foreign key referencing administrator_account(ADMINISTRATOR_ID)
 * @property string|null $DELIVERY_RIDER_ID Foreign key referencing delivery_rider(DELIVERY_RIDER_ID)
 * @property string $PRODUCT_CATEGORY    'Product' or 'Modified Product'
 * @property string $FULFILLMENT_TYPE    'Delivery' or 'Pickup'
 * @property string $PAYMENT_METHOD      'GCash', 'COD', 'Maya', etc.
 * @property string|null $RECEIPT_IMAGE_NAME Uploaded receipt proof image filename
 * @property string $PAYMENT_STATUS      'paid' or 'unpaid'
 * @property string $ORDER_STATUS        'pending', 'processing', 'completed'
 * @property string|null $DELIVERY_STATUS 'out for delivery', 'delivered', or NULL
 * @property string $ORDER_DATE          Date ordered (YYYY-MM-DD or MM/DD/YYYY)
 * @property string|null $DATE_COMPLETED Date fulfilled (MM/DD/YYYY)
 */
class CartOrder extends Model
{
    /** @var string Exact MySQL table name */
    protected $table = 'cart_order';

    /** @var string Primary key */
    protected $primaryKey = 'CART_ID';

    /** @var bool Non-incrementing string primary key */
    public $incrementing = false;

    /** @var string Primary key data type */
    protected $keyType = 'string';

    /** @var bool No timestamps */
    public $timestamps = false;

    /** @var array Mass-assignable attributes */
    protected $guarded = [];

    /**
     * Relationship: The client / customer who placed this order.
     */
    public function client()
    {
        return $this->belongsTo(Client::class, 'CLIENT_ID', 'CLIENT_ID');
    }

    /**
     * Relationship: The shop / partner administrator fulfilling this order.
     */
    public function administrator()
    {
        return $this->belongsTo(AdministratorAccount::class, 'ADMINISTRATOR_ID', 'ADMINISTRATOR_ID');
    }

    /**
     * Relationship: The assigned delivery rider handling transit (if fulfillment is Delivery).
     */
    public function deliveryRider()
    {
        return $this->belongsTo(DeliveryRider::class, 'DELIVERY_RIDER_ID', 'DELIVERY_RIDER_ID');
    }

    /**
     * Relationship: Standard line items associated with this order.
     */
    public function cartItems()
    {
        return $this->hasMany(CartItem::class, 'CART_ORDER_ID', 'CART_ID');
    }

    /**
     * Relationship: Custom / modified product specifications for this order.
     */
    public function modifiedProductCheckouts()
    {
        return $this->hasMany(ModifiedProductCheckout::class, 'CART_ORDER_ID', 'CART_ID');
    }
}
