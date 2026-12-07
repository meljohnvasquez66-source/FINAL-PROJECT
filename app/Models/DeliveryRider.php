<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class DeliveryRider
 *
 * Represents couriers and delivery riders shared across the platform.
 *
 * @property string $DELIVERY_RIDER_ID Primary key (e.g. RDR-0001)
 * @property string $FIRST_NAME        Rider first name
 * @property string $LAST_NAME         Rider last name
 * @property string $CONTACT_NUMBER    Active contact phone
 * @property string $VEHICLE_TYPE      'Motorcycle', 'Four wheels', 'Bicycle'
 * @property string $STATUS            'available', 'on delivery', 'off duty'
 */
class DeliveryRider extends Model
{
    protected $table = 'delivery_rider';
    protected $primaryKey = 'DELIVERY_RIDER_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    /**
     * Relationship: Orders assigned to this rider for delivery.
     */
    public function cartOrders()
    {
        return $this->hasMany(CartOrder::class, 'DELIVERY_RIDER_ID', 'DELIVERY_RIDER_ID');
    }
}
