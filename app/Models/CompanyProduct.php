<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class CompanyProduct
 *
 * Represents standard catalog products sold directly by the main company.
 *
 * @property string $COMPANY_PRODUCT_ID Primary key (e.g. PRD-0001)
 * @property string $PRODUCT_NAME       Display title of the product
 * @property string $SHORT_DESCRIPTION  Summary text
 * @property int    $STOCKS             Total inventory count
 * @property float  $PRICE              Base selling price
 * @property string $IMAGE_NAME         Primary image filename
 * @property int    $IS_ACTIVE          1 = Visible in store, 0 = Hidden/Removed
 */
class CompanyProduct extends Model
{
    protected $table = 'company_product';
    protected $primaryKey = 'COMPANY_PRODUCT_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    /**
     * Relationship: Specific size and finish variations (with individual stock counts).
     */
    public function sizeStocks()
    {
        return $this->hasMany(CompanyProductSizeStock::class, 'COMPANY_PRODUCT_ID', 'COMPANY_PRODUCT_ID');
    }

    /**
     * Relationship: Order line items purchasing this company product.
     */
    public function cartItems()
    {
        return $this->hasMany(CartItem::class, 'COMPANY_PRODUCT_ID', 'COMPANY_PRODUCT_ID');
    }

    /**
     * Relationship: Badges and promotional labels attached to this product.
     */
    public function featuredProducts()
    {
        return $this->hasMany(FeaturedProduct::class, 'COMPANY_PRODUCT_ID', 'COMPANY_PRODUCT_ID');
    }

    /**
     * Relationship: Wishlist likes given by clients to this product.
     */
    public function likeProducts()
    {
        return $this->hasMany(LikeProduct::class, 'COMPANY_PRODUCT_ID', 'COMPANY_PRODUCT_ID');
    }
}
