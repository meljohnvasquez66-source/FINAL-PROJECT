<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class ClientMessage
 *
 * In-app messaging threads between clients and administrators/partners.
 *
 * @property string $MESSAGE_ID       Primary key (e.g. MSG-0001)
 * @property string $CLIENT_ID        Client participant ID
 * @property string $ADMINISTRATOR_ID Admin/Partner participant ID
 * @property string $SENDER_TYPE      'client' or 'admin'
 * @property string $MESSAGE_TEXT     Chat message body
 */
class ClientMessage extends Model
{
    protected $table = 'client_message';
    protected $primaryKey = 'MESSAGE_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    public function client()
    {
        return $this->belongsTo(Client::class, 'CLIENT_ID', 'CLIENT_ID');
    }

    public function administrator()
    {
        return $this->belongsTo(AdministratorAccount::class, 'ADMINISTRATOR_ID', 'ADMINISTRATOR_ID');
    }
}
