<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\PaymentVerificationController;
use App\Http\Controllers\Admin\PendingOrderController;
use App\Http\Controllers\Admin\ProcessingOrderController;
use App\Http\Controllers\Admin\CompletedOrderController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\RiderController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\PartnerController;
use App\Http\Controllers\Admin\ProfileController;
use App\Http\Controllers\Admin\MessageController;
use App\Http\Controllers\Client\ShopController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. URL prefix: /api
|
*/

Route::prefix('admin')->group(function () {
    // Authentication
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::post('/auth/register', [AuthController::class, 'register']);

    // Dashboard
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
    Route::get('/dashboard/completed-orders', [DashboardController::class, 'completedOrders']);
    Route::get('/dashboard/rider-counts', [DashboardController::class, 'riderCounts']);

    // Payment Verification
    Route::get('/payments/to-verify', [PaymentVerificationController::class, 'index']);
    Route::patch('/payments/{cartId}/confirm', [PaymentVerificationController::class, 'confirm']);

    // Pending Modified Orders
    Route::get('/orders/pending', [PendingOrderController::class, 'index']);
    Route::get('/orders/{cartId}/modified-details', [PendingOrderController::class, 'details']);
    Route::patch('/orders/{cartId}/processing', [PendingOrderController::class, 'markProcessing']);

    // Processing & Completed Orders
    Route::get('/orders/processing', [ProcessingOrderController::class, 'index']);
    Route::patch('/orders/{cartId}/complete', [ProcessingOrderController::class, 'markComplete']);
    Route::get('/orders/completed', [CompletedOrderController::class, 'index']);

    // Products
    Route::get('/products', [ProductController::class, 'index']);
    Route::post('/products', [ProductController::class, 'store']);
    Route::get('/products/shop', [ProductController::class, 'shopProducts']);
    Route::get('/products/{id}/sizes', [ProductController::class, 'getSizes']);
    Route::post('/products/{id}/sizes', [ProductController::class, 'saveSizes']);
    Route::delete('/products/{id}', [ProductController::class, 'remove']);
    Route::patch('/products/{id}/remove', [ProductController::class, 'remove']);
    Route::get('/products/labels', [ProductController::class, 'labels']);
    Route::post('/products/labels', [ProductController::class, 'saveLabels']);

    // Riders
    Route::get('/riders', [RiderController::class, 'index']);
    Route::post('/riders', [RiderController::class, 'store']);
    Route::patch('/riders/{id}/status', [RiderController::class, 'updateStatus']);
    Route::get('/riders/availability', [RiderController::class, 'availability']);
    Route::post('/riders/assign', [RiderController::class, 'assign']);

    // Users
    Route::get('/users', [UserController::class, 'index']);
    Route::get('/users/{id}/orders', [UserController::class, 'orders']);

    // Partners
    Route::get('/partners/requests', [PartnerController::class, 'requests']);
    Route::get('/partners/accepted', [PartnerController::class, 'accepted']);
    Route::get('/partners/{id}/info', [PartnerController::class, 'info']);
    Route::patch('/partners/{id}/accept', [PartnerController::class, 'accept']);
    Route::patch('/partners/{id}/decline', [PartnerController::class, 'decline']);

    // Business Profile
    Route::get('/profile', [ProfileController::class, 'show']);
    Route::patch('/profile', [ProfileController::class, 'update']);

    // Messaging
    Route::get('/messages/conversations', [MessageController::class, 'conversations']);
    Route::get('/messages/{id}', [MessageController::class, 'thread']);
    Route::post('/messages/{id}/send', [MessageController::class, 'send']);
});

// Client Customer Authentication, Registration & Shop Routes
Route::prefix('client')->group(function () {
    Route::post('/register', [UserController::class, 'registerClient']);
    Route::post('/login', [UserController::class, 'loginClient']);
    Route::get('/shop/categories', [ShopController::class, 'categories']);
    Route::get('/shop/products', [ShopController::class, 'products']);
    Route::post('/shop/like', [ShopController::class, 'toggleLike']);
    Route::post('/shop/check-stock', [ShopController::class, 'checkStock']);
});
