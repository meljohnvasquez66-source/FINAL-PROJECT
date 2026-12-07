<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class Client
 *
 * Represents registered customer / client accounts.
 *
 * @property string $CLIENT_ID      Primary key (e.g. CLT-0001)
 * @property string $FIRST_NAME     Customer first name
 * @property string $LAST_NAME      Customer last name
 * @property string $STREET         Street address
 * @property string $BARANGAY       Barangay
 * @property string $CITY           City
 * @property string $PROVINCE       Province
 * @property string|null $LANDMARK  Optional delivery landmark
 * @property string $CONTACT_NUMBER Customer contact telephone/mobile
 * @property string $EMAIL_ADDRESS  Unique customer login email
 * @property string $PASSWORD       Bcrypt hashed password
 */
class Client extends Model
{
    protected $table = 'client';
    protected $primaryKey = 'CLIENT_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    protected $hidden = [
        'PASSWORD',
    ];

    /**
     * Relationship: Orders placed by this customer.
     */
    public function cartOrders()
    {
        return $this->hasMany(CartOrder::class, 'CLIENT_ID', 'CLIENT_ID');
    }

    /**
     * Relationship: Direct customer support messages sent/received by this client.
     */
    public function clientMessages()
    {
        return $this->hasMany(ClientMessage::class, 'CLIENT_ID', 'CLIENT_ID');
    }

    /**
     * Relationship: Products favorited or liked by this client.
     */
    public function likeProducts()
    {
        return $this->hasMany(LikeProduct::class, 'CLIENT_ID', 'CLIENT_ID');
    }

    /**
     * Relationship: AI assistant conversation logs for this client.
     */
    public function aiChats()
    {
        return $this->hasMany(AiChat::class, 'CLIENT_ID', 'CLIENT_ID');
    }
}
