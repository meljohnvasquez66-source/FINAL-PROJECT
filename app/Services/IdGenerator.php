<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class IdGenerator
{
    /**
     * Map of database tables to their ID column and default prefix.
     */
    public static array $tableMap = [
        'administrator_account'         => ['col' => 'ADMINISTRATOR_ID',      'prefix' => 'PTR'], // ADM for main, PTR for partners
        'client'                        => ['col' => 'CLIENT_ID',             'prefix' => 'CLT'],
        'delivery_rider'                => ['col' => 'DELIVERY_RIDER_ID',     'prefix' => 'RDR'],
        'company_product'               => ['col' => 'COMPANY_PRODUCT_ID',    'prefix' => 'PRD'],
        'company_product_size_stock'    => ['col' => 'SIZE_STOCK_ID',         'prefix' => 'CSS'],
        'subcompany_product'            => ['col' => 'SUBCOMPANY_PRODUCT_ID', 'prefix' => 'SUB'],
        'subcompany_product_size_stock' => ['col' => 'SUBCOMPANY_SIZE_STOCK_ID', 'prefix' => 'SSS'],
        'cart_order'                    => ['col' => 'CART_ID',               'prefix' => 'NN'],
        'cart_item'                     => ['col' => 'CART_ITEM_ID',          'prefix' => 'ITM'],
        'modified_product_checkout'     => ['col' => 'MODIFIED_ID',           'prefix' => 'MOD'],
        'featured_product'              => ['col' => 'FEATURED_ID',           'prefix' => 'FEAT'],
        'like_product'                  => ['col' => 'LIKE_ID',               'prefix' => 'LIK'],
        'client_message'                => ['col' => 'MESSAGE_ID',            'prefix' => 'MSG'],
        'ai_chat'                       => ['col' => 'CHAT_ID',               'prefix' => 'AIC'],
    ];

    /**
     * Generate the next unique sequential ID for a table.
     * E.g. generate('client') -> 'CLT-0006'
     */
    public static function generate(string $table, ?string $customPrefix = null, int $padLength = 4): string
    {
        if (!isset(self::$tableMap[$table])) {
            throw new \InvalidArgumentException("Unknown table: {$table}");
        }

        $col = self::$tableMap[$table]['col'];
        $prefix = $customPrefix ?: self::$tableMap[$table]['prefix'];

        // Find highest existing numeric suffix with this prefix
        $latest = DB::table($table)
            ->where($col, 'LIKE', "{$prefix}-%")
            ->orderBy($col, 'desc')
            ->value($col);

        $nextNum = 1;
        if ($latest && preg_match('/-(\d+)$/', $latest, $matches)) {
            $nextNum = intval($matches[1]) + 1;
        }

        return sprintf("%s-%0{$padLength}d", $prefix, $nextNum);
    }
}
