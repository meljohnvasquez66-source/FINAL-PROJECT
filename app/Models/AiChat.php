<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class AiChat
 *
 * Conversation query and reply logs between clients and the AI Assistant.
 *
 * @property string $CHAT_ID       Primary key (e.g. AIC-0001)
 * @property string $CLIENT_ID     Client who asked
 * @property string $CLIENT_PROMPT User query / prompt
 * @property string $AI_REPLY      AI generated response
 */
class AiChat extends Model
{
    protected $table = 'ai_chat';
    protected $primaryKey = 'CHAT_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    public function client()
    {
        return $this->belongsTo(Client::class, 'CLIENT_ID', 'CLIENT_ID');
    }
}
