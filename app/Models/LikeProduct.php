<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class LikeProduct
 *
 * Tracks products liked / favorited by customers.
 *
 * @property string      $LIKE_ID               Primary key (e.g. LIK-0001)
 * @property string      $CLIENT_ID             Client who liked
 * @property string|null $COMPANY_PRODUCT_ID    Referenced company product
 * @property string|null $SUBCOMPANY_PRODUCT_ID Referenced partner product
 */
class LikeProduct extends Model
{
    protected $table = 'like_product';
    protected $primaryKey = 'LIKE_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    public function client()
    {
        return $this->belongsTo(Client::class, 'CLIENT_ID', 'CLIENT_ID');
    }

    public function companyProduct()
    {
        return $this->belongsTo(CompanyProduct::class, 'COMPANY_PRODUCT_ID', 'COMPANY_PRODUCT_ID');
    }

    public function subcompanyProduct()
    {
        return $this->belongsTo(SubcompanyProduct::class, 'SUBCOMPANY_PRODUCT_ID', 'SUBCOMPANY_PRODUCT_ID');
    }
}
