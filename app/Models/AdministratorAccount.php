<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class AdministratorAccount
 *
 * Represents administrative accounts in the system.
 * Handles both the Main Administrator (ADM-001) and Partner/Sub-company vendors (PTR-xxx).
 *
 * @property string $ADMINISTRATOR_ID Primary key (custom string ID, e.g. ADM-001, PTR-0001)
 * @property string $BUSINESS_NAME    Official name of the shop or partner business
 * @property string $BUSINESS_TYPE    'Printing', 'Crafts and gifts', 'Food and sweets', 'Other'
 * @property string $ACCOUNT_STATUS   'pending', 'accepted', 'declined'
 * @property string $STREET           Street address
 * @property string $BARANGAY         Barangay
 * @property string $CITY             City
 * @property string $PROVINCE         Province
 * @property string|null $LANDMARK   Optional nearest landmark
 * @property string $CONTACT_NUMBER   Primary mobile / telephone contact
 * @property string $EMAIL_ADDRESS    Unique login email address
 * @property string $PASSWORD         Bcrypt hashed password
 */
class AdministratorAccount extends Model
{
    /** @var string Exact MySQL table name (singular) */
    protected $table = 'administrator_account';

    /** @var string Custom primary key column */
    protected $primaryKey = 'ADMINISTRATOR_ID';

    /** @var bool Non-incrementing string primary key */
    public $incrementing = false;

    /** @var string Primary key data type */
    protected $keyType = 'string';

    /** @var bool Table does not use created_at / updated_at */
    public $timestamps = false;

    /** @var array Mass-assignable attributes (unguarded for custom ID creation) */
    protected $guarded = [];

    /** @var array Hidden attributes for arrays / JSON serialization */
    protected $hidden = [
        'PASSWORD',
    ];

    /**
     * Relationship: An administrator manages multiple customer orders.
     */
    public function cartOrders()
    {
        return $this->hasMany(CartOrder::class, 'ADMINISTRATOR_ID', 'ADMINISTRATOR_ID');
    }

    /**
     * Relationship: A partner administrator can list their own subcompany products.
     */
    public function subcompanyProducts()
    {
        return $this->hasMany(SubcompanyProduct::class, 'ADMINISTRATOR_ID', 'ADMINISTRATOR_ID');
    }

    /**
     * Relationship: An administrator receives and replies to client messages.
     */
    public function clientMessages()
    {
        return $this->hasMany(ClientMessage::class, 'ADMINISTRATOR_ID', 'ADMINISTRATOR_ID');
    }
}
