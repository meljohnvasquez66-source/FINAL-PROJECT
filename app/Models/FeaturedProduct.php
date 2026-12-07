<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class FeaturedProduct
 *
 * Promotional labels and badges attached to company or partner products.
 *
 * @property string      $FEATURED_ID           Primary key (e.g. FEAT-0001)
 * @property string|null $COMPANY_PRODUCT_ID    Referenced company product
 * @property string|null $SUBCOMPANY_PRODUCT_ID Referenced subcompany product
 * @property string      $LABEL                 Badge: 'Hot', 'New', 'Discounted', 'Other'
 * @property string|null $DISCOUNT_LABEL        Promo text (e.g. '20% OFF', 'Buy 1 Take 1')
 * @property int         $IS_ACTIVE             1 = Display badge, 0 = Inactive
 */
class FeaturedProduct extends Model
{
    protected $table = 'featured_product';
    protected $primaryKey = 'FEATURED_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    public function companyProduct()
    {
        return $this->belongsTo(CompanyProduct::class, 'COMPANY_PRODUCT_ID', 'COMPANY_PRODUCT_ID');
    }

    public function subcompanyProduct()
    {
        return $this->belongsTo(SubcompanyProduct::class, 'SUBCOMPANY_PRODUCT_ID', 'SUBCOMPANY_PRODUCT_ID');
    }
}
