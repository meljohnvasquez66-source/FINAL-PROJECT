<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Class SubcompanyProduct
 *
 * Represents catalog products listed by external partner businesses / vendors.
 *
 * @property string $SUBCOMPANY_PRODUCT_ID Primary key (e.g. SUB-0001)
 * @property string $ADMINISTRATOR_ID      Partner admin ID who owns this product
 * @property string $PRODUCT_NAME          Display title
 * @property string $SHORT_DESCRIPTION     Brief overview
 * @property int    $STOCKS                Total stock count
 * @property float  $PRICE                 Selling price
 * @property string $IMAGE_NAME            Image filename
 * @property int    $IS_ACTIVE             1 = Active, 0 = Inactive/Hidden
 */
class SubcompanyProduct extends Model
{
    protected $table = 'subcompany_product';
    protected $primaryKey = 'SUBCOMPANY_PRODUCT_ID';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $guarded = [];

    /**
     * Relationship: The partner administrator who published this product.
     */
    public function administrator()
    {
        return $this->belongsTo(AdministratorAccount::class, 'ADMINISTRATOR_ID', 'ADMINISTRATOR_ID');
    }

    /**
     * Relationship: Size / variation inventory counts for this partner product.
     */
    public function sizeStocks()
    {
        return $this->hasMany(SubcompanyProductSizeStock::class, 'SUBCOMPANY_PRODUCT_ID', 'SUBCOMPANY_PRODUCT_ID');
    }

    /**
     * Relationship: Order line items purchasing this partner product.
     */
    public function cartItems()
    {
        return $this->hasMany(CartItem::class, 'SUBCOMPANY_PRODUCT_ID', 'SUBCOMPANY_PRODUCT_ID');
    }

    /**
     * Relationship: Promo labels attached to this partner product.
     */
    public function featuredProducts()
    {
        return $this->hasMany(FeaturedProduct::class, 'SUBCOMPANY_PRODUCT_ID', 'SUBCOMPANY_PRODUCT_ID');
    }

    /**
     * Relationship: Client favorites on this partner product.
     */
    public function likeProducts()
    {
        return $this->hasMany(LikeProduct::class, 'SUBCOMPANY_PRODUCT_ID', 'SUBCOMPANY_PRODUCT_ID');
    }
}
