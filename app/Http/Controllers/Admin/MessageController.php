<?php

namespace App\Http\Controllers\Admin;

use App\Models\AdministratorAccount;
use App\Models\Client;
use App\Models\ClientMessage;
use App\Services\IdGenerator;
use Illuminate\Http\Request;

class MessageController extends AdminBaseController
{
    /**
     * Get all conversation threads for the current administrator.
     */
    public function conversations(Request $request)
    {
        $adminId = $this->getAdminId($request);
        $admin = AdministratorAccount::where('ADMINISTRATOR_ID', $adminId)->first();
        $businessName = $admin ? $admin->BUSINESS_NAME : 'Nnic Prints & Crafts';

        // 1. Clients with existing messages for this admin
        $clientsWithMessages = Client::whereHas('clientMessages', function ($q) use ($adminId) {
            $q->where('ADMINISTRATOR_ID', $adminId);
        })->with(['clientMessages' => function ($q) use ($adminId) {
            $q->where('ADMINISTRATOR_ID', $adminId)->orderBy('MESSAGE_ID', 'asc');
        }])->get();

        // 2. Other registered clients so the admin can start a conversation
        $otherClients = Client::whereNotIn('CLIENT_ID', $clientsWithMessages->pluck('CLIENT_ID'))->get();

        $allClients = $clientsWithMessages->concat($otherClients);

        $list = $allClients->map(function ($client) use ($businessName) {
            $name = trim($client->FIRST_NAME . ' ' . $client->LAST_NAME);
            $initials = strtoupper(substr($client->FIRST_NAME, 0, 1) . substr($client->LAST_NAME, 0, 1));
            $msgs = $client->relationLoaded('clientMessages') ? $client->clientMessages : collect();
            $lastMsg = $msgs->last();
            $msgText = $lastMsg ? $lastMsg->MESSAGE_TEXT : 'No messages yet';
            $lastSender = $lastMsg ? ($lastMsg->SENDER_TYPE === 'admin' ? 'You' : $client->FIRST_NAME) : null;

            return [
                'id'           => $client->CLIENT_ID,
                'initials'     => $initials,
                'name'         => $name,
                'businessName' => $businessName,
                'lastMessage'  => $msgText,
                'lastSender'   => $lastSender,
                'hasMessages'  => $msgs->isNotEmpty(),
                0              => $client->CLIENT_ID,
                1              => $initials,
                2              => $name,
                3              => $msgText
            ];
        });

        return response()->json($list);
    }

    /**
     * Get the complete message thread for a specific client.
     */
    public function thread(Request $request, $id)
    {
        $adminId = $this->getAdminId($request);
        $client = Client::where('CLIENT_ID', $id)->firstOrFail();
        $admin = AdministratorAccount::where('ADMINISTRATOR_ID', $adminId)->first();

        $clientName = trim($client->FIRST_NAME . ' ' . $client->LAST_NAME);
        $businessName = $admin ? $admin->BUSINESS_NAME : 'Nnic Prints & Crafts';
        $initials = strtoupper(substr($client->FIRST_NAME, 0, 1) . substr($client->LAST_NAME, 0, 1));

        $messages = ClientMessage::where('CLIENT_ID', $id)
            ->where('ADMINISTRATOR_ID', $adminId)
            ->orderBy('MESSAGE_ID', 'asc')
            ->get()->map(function ($m) use ($businessName, $clientName) {
                $isMe = strtolower($m->SENDER_TYPE) === 'admin';
                return [
                    'id'         => $m->MESSAGE_ID,
                    'sender'     => $isMe ? 'me' : 'them',
                    'senderType' => $m->SENDER_TYPE,
                    'senderName' => $isMe ? $businessName : $clientName,
                    'text'       => $m->MESSAGE_TEXT,
                    0            => $isMe ? 'me' : 'them',
                    1            => $m->MESSAGE_TEXT,
                ];
            });

        return response()->json([
            'id'           => $client->CLIENT_ID,
            'name'         => $clientName,
            'initials'     => $initials,
            'businessName' => $businessName,
            'adminId'      => $adminId,
            'messages'     => $messages,
        ]);
    }

    /**
     * Send and record a new message from the administrator to the client.
     */
    public function send(Request $request, $id)
    {
        $adminId = $this->getAdminId($request);
        $validated = $request->validate([
            'text' => 'required|string',
        ]);

        $admin = AdministratorAccount::where('ADMINISTRATOR_ID', $adminId)->first();
        $businessName = $admin ? $admin->BUSINESS_NAME : 'Nnic Prints & Crafts';

        $msgId = IdGenerator::generate('client_message');
        $msg = ClientMessage::create([
            'MESSAGE_ID'       => $msgId,
            'CLIENT_ID'        => $id,
            'ADMINISTRATOR_ID' => $adminId,
            'SENDER_TYPE'      => 'admin',
            'MESSAGE_TEXT'     => $validated['text'],
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => [
                'id'         => $msg->MESSAGE_ID,
                'sender'     => 'me',
                'senderType' => 'admin',
                'senderName' => $businessName,
                'text'       => $msg->MESSAGE_TEXT,
                0            => 'me',
                1            => $msg->MESSAGE_TEXT,
            ]
        ], 201);
    }
}
