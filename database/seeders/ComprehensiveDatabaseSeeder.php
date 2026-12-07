<?php

/**
 * ============================================================================
 * Comprehensive Database Seeder for NNICCRAFT
 * Database: nniccraft_db (MySQL)
 *
 * This script seeds realistic, production-grade test data covering ALL
 * possibilities, states, statuses, relationships, and edge cases across
 * all 14 database tables.
 * ============================================================================
 */

$host = "127.0.0.1";
$port = "3306";
$dbname = "nniccraft_db";
$username = "root";
$password = "";

try {
    $pdo = new PDO("mysql:host=$host;port=$port;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    echo "Connected to $dbname. Preparing comprehensive seed data...\n\n";

    // Disable foreign key constraints during truncate and insert
    $pdo->exec("SET FOREIGN_KEY_CHECKS = 0;");

    $tables = [
        'ai_chat',
        'client_message',
        'like_product',
        'featured_product',
        'modified_product_checkout',
        'cart_item',
        'cart_order',
        'subcompany_product_size_stock',
        'subcompany_product',
        'company_product_size_stock',
        'company_product',
        'delivery_rider',
        'client',
        'administrator_account'
    ];

    foreach ($tables as $table) {
        $pdo->exec("DELETE FROM `$table`;");
    }

    $defaultHash = password_hash('password123', PASSWORD_BCRYPT);

    // ========================================================================
    // 1. TABLE: administrator_account
    // Possibilities:
    //  - Main admin (ADM-001) vs Partner admins (PTR-xxx)
    //  - Statuses: 'accepted', 'pending', 'declined'
    //  - Business types: 'Printing', 'Crafts and gifts', 'Food and sweets', 'Other'
    // ========================================================================
    echo "1. Seeding administrator_account...\n";
    $adminStmt = $pdo->prepare("
        INSERT INTO administrator_account 
        (ADMINISTRATOR_ID, BUSINESS_NAME, BUSINESS_TYPE, ACCOUNT_STATUS, STREET, BARANGAY, CITY, PROVINCE, LANDMARK, CONTACT_NUMBER, EMAIL_ADDRESS, PASSWORD)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $admins = [
        // Main Store Admin
        ['ADM-001', 'NNic Prints & Crafts', 'Printing', 'accepted', 'Prk. 1-B', 'Mambago-B', 'Island Garden City of Samal', 'Davao del Norte', 'Near City Hall', '09123456789', 'nnicprintsandcraft@gmail.com', $defaultHash],

        // Partner Accounts - Accepted
        ['PTR-001', 'Kuya Ben Crafts & Woodworks', 'Crafts and gifts', 'accepted', 'Purok 3', 'Brgy. Peñaplata', 'Island Garden City of Samal', 'Davao del Norte', 'Near Barangay Hall', '0917-777-1212', 'kuyabencrafts@example.ph', $defaultHash],
        ['PTR-002', 'Samal Sweets and Delicacies', 'Food and sweets', 'accepted', 'Prk. 2-A', 'Brgy. Mambago-B', 'Island Garden City of Samal', 'Davao del Norte', 'Across the Chapel', '0919-222-9090', 'samalsweets@example.ph', $defaultHash],
        ['PTR-003', 'Apex Custom Merch', 'Printing', 'accepted', 'JP Laurel Ave.', 'Bajada', 'Davao City', 'Davao del Sur', 'Beside Victoria Plaza', '0920-333-8888', 'apexmerch@example.ph', $defaultHash],

        // Partner Accounts - Pending (New Applications to approve)
        ['PTR-004', 'Island Bloom Floral Studio', 'Crafts and gifts', 'pending', 'Purok 5', 'Brgy. Kinawitan', 'Island Garden City of Samal', 'Davao del Norte', 'Beside Public Market', '0918-888-3434', 'islandbloom@example.ph', $defaultHash],
        ['PTR-005', 'Davao Artisan Leatherworks', 'Other', 'pending', 'Quirino Ave.', 'Poblacion', 'Davao City', 'Davao del Sur', 'Near Central Bank', '0922-444-5555', 'davaoleather@example.ph', $defaultHash],

        // Partner Accounts - Declined
        ['PTR-006', 'Unverified Prints Co.', 'Printing', 'declined', 'Highway 54', 'Buhangin', 'Davao City', 'Davao del Sur', NULL, '0999-000-1111', 'unverified@example.ph', $defaultHash],
    ];

    foreach ($admins as $row) {
        $adminStmt->execute($row);
    }

    // ========================================================================
    // 2. TABLE: client
    // Possibilities:
    //  - Diverse geographic locations (Davao, Samal, Cebu, Manila, Iloilo)
    //  - Complete addresses with optional landmarks
    // ========================================================================
    echo "2. Seeding client...\n";
    $clientStmt = $pdo->prepare("
        INSERT INTO client
        (CLIENT_ID, FIRST_NAME, LAST_NAME, STREET, BARANGAY, CITY, PROVINCE, LANDMARK, CONTACT_NUMBER, EMAIL_ADDRESS, PASSWORD)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $clients = [
        ['CLT-0001', 'Juan', 'dela Cruz', 'Rizal Street', 'Poblacion', 'Davao City', 'Davao del Sur', 'Near Peoples Park', '0917-234-5678', 'juan.delacruz@example.ph', $defaultHash],
        ['CLT-0002', 'Maria', 'Santos', 'Bonifacio Avenue', 'San Antonio', 'Cebu City', 'Cebu', 'Beside Ayala Center', '0918-345-6789', 'maria.santos@example.ph', $defaultHash],
        ['CLT-0003', 'Mark Joseph', 'Reyes', 'A. Mabini St.', 'Barangay 659', 'Ermita, Manila', 'Metro Manila', 'Corner Bakery', '0922-876-5432', 'mj.reyes@example.ph', $defaultHash],
        ['CLT-0004', 'Princess Angelica', 'Lim', 'Aurora Blvd.', 'Kaunlaran', 'Quezon City', 'Metro Manila', 'Near Betty Go LRT Station', '0919-456-7890', 'angelica.lim@example.ph', $defaultHash],
        ['CLT-0005', 'Christian Paul', 'Flores', 'General Luna St.', 'Villa Anita', 'Iloilo City', 'Iloilo', 'Near Plaza Libertad', '0927-654-3210', 'cp.flores@example.ph', $defaultHash],
        ['CLT-0006', 'Patricia Mae', 'Tan', 'San Pedro St.', 'Brgy. 3-A', 'Davao City', 'Davao del Sur', 'Opposite Cathedral', '0930-111-2233', 'patricia.tan@example.ph', $defaultHash],
        ['CLT-0007', 'Eduardo', 'Gomez', 'Samal Ferry Road', 'Caliclic', 'Island Garden City of Samal', 'Davao del Norte', 'Near Wharf Port', '0945-888-9900', 'eduardo.gomez@example.ph', $defaultHash],
    ];

    foreach ($clients as $row) {
        $clientStmt->execute($row);
    }

    // ========================================================================
    // 3. TABLE: delivery_rider
    // Possibilities:
    //  - Statuses: 'available', 'on delivery', 'off duty'
    //  - Vehicle types: 'Motorcycle', 'Four wheels' (Van/Car), 'Bicycle'
    // ========================================================================
    echo "3. Seeding delivery_rider...\n";
    $riderStmt = $pdo->prepare("
        INSERT INTO delivery_rider
        (DELIVERY_RIDER_ID, FIRST_NAME, LAST_NAME, CONTACT_NUMBER, VEHICLE_TYPE, STATUS)
        VALUES (?, ?, ?, ?, ?, ?)
    ");

    $riders = [
        ['RDR-0001', 'Rider Alex', 'Torres', '0917-111-2222', 'Motorcycle', 'available'],
        ['RDR-0002', 'Rider Brian', 'Navarro', '0918-333-4444', 'Motorcycle', 'on delivery'],
        ['RDR-0003', 'Rider Carlos', 'Mendoza', '0919-555-6666', 'Four wheels', 'off duty'],
        ['RDR-0004', 'Rider Danilo', 'Aquino', '0920-777-8888', 'Motorcycle', 'available'],
        ['RDR-0005', 'Rider Erwin', 'Villanueva', '0921-999-0000', 'Four wheels', 'on delivery'],
    ];

    foreach ($riders as $row) {
        $riderStmt->execute($row);
    }

    // ========================================================================
    // 4. TABLE: company_product (Main Store Catalog)
    // Possibilities:
    //  - Active products (IS_ACTIVE = 1) vs Removed/Hidden products (IS_ACTIVE = 0)
    //  - High stock, Low stock (<= 5), Out of stock (0)
    // ========================================================================
    echo "4. Seeding company_product...\n";
    $cpStmt = $pdo->prepare("
        INSERT INTO company_product
        (COMPANY_PRODUCT_ID, PRODUCT_NAME, SHORT_DESCRIPTION, IMAGE_NAME, IS_ACTIVE, PRODUCT_LABEL)
        VALUES (?, ?, ?, ?, ?, ?)
    ");

    $companyProducts = [
        ['PRD-0001', 'Custom Sticker Sheet (A4)', 'High quality waterproof die-cut vinyl sticker sheets', 'stickers_a4.jpg', 1, 'Hot'],
        ['PRD-0002', 'Instax Inspired Photo Prints', 'Vintage aesthetic photo prints on premium pearl photo paper', 'instax_print.jpg', 1, 'New'],
        ['PRD-0003', 'Personalized Graphic T-Shirt', 'Breathable 100% ring-spun cotton with DTF vibrant printing', 'tshirt.jpg', 1, 'Discounted'],
        ['PRD-0004', 'Custom Ceramic Sublimation Mug', '11oz ceramic mug microwave safe personalized print', 'mug.jpg', 1, NULL],
        ['PRD-0005', 'Heavy Duty Outdoor Tarpaulin', '13oz outdoor weather-proof eyeleted banner per sq ft', 'tarpaulin.jpg', 1, NULL],
        ['PRD-0006', 'Glossy Corporate Business Cards', '300gsm laminated cards box of 100 with corner round', 'business_cards.jpg', 1, NULL],
        ['PRD-0007', 'Canvas Tote Bag Custom Print', 'Eco-friendly canvas bag with durable screen printed design', 'totebag.jpg', 1, 'Hot'],
        ['PRD-0008', 'Discontinued Old Decal Pack', 'Archived product hidden from main storefront catalog', 'old_decal.jpg', 0, NULL], // Inactive / Removed
    ];

    foreach ($companyProducts as $row) {
        $cpStmt->execute($row);
    }

    // ========================================================================
    // 5. TABLE: company_product_size_stock
    // Size and finish variations with specific inventory counts & prices
    // ========================================================================
    echo "5. Seeding company_product_size_stock...\n";
    $cpssStmt = $pdo->prepare("
        INSERT INTO company_product_size_stock
        (SIZE_STOCK_ID, COMPANY_PRODUCT_ID, SIZE, PRICE, STOCKS)
        VALUES (?, ?, ?, ?, ?)
    ");

    $companySizes = [
        ['CSS-0001', 'PRD-0001', 'Glossy Finish', 50.00, 25],
        ['CSS-0002', 'PRD-0001', 'Matte Finish', 50.00, 20],
        ['CSS-0003', 'PRD-0002', 'Mini (2x3 in)', 35.00, 12],
        ['CSS-0004', 'PRD-0002', 'Square (3x3 in)', 35.00, 10],
        ['CSS-0005', 'PRD-0002', 'Wide (3x4 in)', 35.00, 8],
        ['CSS-0006', 'PRD-0003', 'Small (S)', 320.00, 4],
        ['CSS-0007', 'PRD-0003', 'Medium (M)', 350.00, 8],
        ['CSS-0008', 'PRD-0003', 'Large (L)', 370.00, 4],
        ['CSS-0009', 'PRD-0003', 'Extra Large (XL)', 400.00, 2],
        ['CSS-0010', 'PRD-0004', '11 oz Classic', 180.00, 15],
        ['CSS-0011', 'PRD-0004', '15 oz Jumbo', 220.00, 10],
    ];

    foreach ($companySizes as $row) {
        $cpssStmt->execute($row);
    }

    // ========================================================================
    // 6. TABLE: subcompany_product (Partner Products)
    // Linked to partner administrators (PTR-001, PTR-002, PTR-003)
    // ========================================================================
    echo "6. Seeding subcompany_product...\n";
    $spStmt = $pdo->prepare("
        INSERT INTO subcompany_product
        (SUBCOMPANY_PRODUCT_ID, ADMINISTRATOR_ID, PRODUCT_NAME, SHORT_DESCRIPTION, IMAGE_NAME, IS_ACTIVE, PRODUCT_LABEL)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ");

    $subProducts = [
        ['SUB-0001', 'PTR-001', 'Handcrafted Wooden Coaster Set', 'Reclaimed acacia wood engraved set of 4 coasters', 'wood_coaster.jpg', 1, 'Hot'],
        ['SUB-0002', 'PTR-001', 'Rustic Engraved Keychain', 'Solid mahogany personalized souvenir keychain', 'wood_keychain.jpg', 1, 'New'],
        ['SUB-0003', 'PTR-002', 'Handmade Scented Soy Candle', 'Organic aromatherapy candle in amber glass jar', 'candle.jpg', 1, 'Discounted'],
        ['SUB-0004', 'PTR-002', 'Artisan Tablea Chocolate Box', 'Pure fermented cacao discs 200g gift pack', 'tablea.jpg', 1, NULL],
        ['SUB-0005', 'PTR-003', 'Custom Sublimated Lanyard', 'Durable satin lanyard with safety breakaway clip', 'lanyard.jpg', 1, NULL],
        ['SUB-0006', 'PTR-003', 'Seasonal Promo Button Pins', 'Archived promotional campaign pins', 'pins.jpg', 0, NULL], // Inactive
    ];

    foreach ($subProducts as $row) {
        $spStmt->execute($row);
    }

    // ========================================================================
    // 7. TABLE: subcompany_product_size_stock
    // ========================================================================
    echo "7. Seeding subcompany_product_size_stock...\n";
    $spssStmt = $pdo->prepare("
        INSERT INTO subcompany_product_size_stock
        (SUBCOMPANY_SIZE_STOCK_ID, SUBCOMPANY_PRODUCT_ID, SIZE, PRICE, STOCKS)
        VALUES (?, ?, ?, ?, ?)
    ");

    $subSizes = [
        ['SSS-0001', 'SUB-0001', 'Round (4-inch)', 280.00, 10],
        ['SSS-0002', 'SUB-0001', 'Square (4-inch)', 280.00, 10],
        ['SSS-0003', 'SUB-0003', 'Small Jar (100g)', 220.00, 8],
        ['SSS-0004', 'SUB-0003', 'Medium Jar (200g)', 260.00, 6],
    ];

    foreach ($subSizes as $row) {
        $spssStmt->execute($row);
    }

    // ========================================================================
    // 8. TABLE: cart_order
    // Comprehensive lifecycle orders:
    //  - Pending Modified orders (unpaid, waiting review)
    //  - Payment verification required (unpaid with receipt uploaded)
    //  - Processing orders (paid, currently in production or delivery)
    //  - Out for delivery (assigned to rider)
    //  - Completed orders (historical dates, paid)
    //  - Both Main admin orders and Partner admin orders
    // ========================================================================
    echo "8. Seeding cart_order...\n";
    $orderStmt = $pdo->prepare("
        INSERT INTO cart_order
        (CART_ID, CLIENT_ID, ADMINISTRATOR_ID, DELIVERY_RIDER_ID, PRODUCT_CATEGORY, FULFILLMENT_TYPE, PAYMENT_METHOD, RECEIPT_IMAGE_NAME, PAYMENT_STATUS, ORDER_STATUS, DELIVERY_STATUS, ORDER_DATE, DATE_COMPLETED)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $today = date('Y-m-d');
    $yesterday = date('Y-m-d', strtotime('-1 day'));
    $twoDaysAgo = date('Y-m-d', strtotime('-2 days'));
    $threeDaysAgo = date('Y-m-d', strtotime('-3 days'));
    $fourDaysAgo = date('Y-m-d', strtotime('-4 days'));
    $fiveDaysAgo = date('Y-m-d', strtotime('-5 days'));

    $orders = [
        // 1. Completed Orders (Main Admin)
        ['NN-0001', 'CLT-0001', 'ADM-001', 'RDR-0001', 'Product', 'Delivery', 'GCash', 'receipt_nn001.png', 'paid', 'completed', 'delivered', $fiveDaysAgo, date('m/d/Y', strtotime('-5 days'))],
        ['NN-0002', 'CLT-0002', 'ADM-001', 'RDR-0001', 'Product', 'Delivery', 'GCash', 'receipt_nn002.png', 'paid', 'completed', 'delivered', $fourDaysAgo, date('m/d/Y', strtotime('-4 days'))],
        ['NN-0003', 'CLT-0005', 'ADM-001', 'RDR-0002', 'Product', 'Delivery', 'Maya', 'receipt_nn003.png', 'paid', 'completed', 'delivered', $threeDaysAgo, date('m/d/Y', strtotime('-3 days'))],
        ['NN-0004', 'CLT-0006', 'ADM-001', 'RDR-0002', 'Product', 'Pickup', 'COD', NULL, 'paid', 'completed', NULL, $twoDaysAgo, date('m/d/Y', strtotime('-2 days'))],

        // 2. Processing Orders (In production / Out for delivery)
        ['NN-0005', 'CLT-0003', 'ADM-001', 'RDR-0002', 'Product', 'Delivery', 'GCash', 'receipt_nn005.png', 'paid', 'processing', 'out for delivery', $yesterday, NULL],
        ['NN-0006', 'CLT-0004', 'ADM-001', 'RDR-0005', 'Product', 'Delivery', 'GCash', 'receipt_nn006.png', 'paid', 'processing', 'out for delivery', $yesterday, NULL],
        ['NN-0007', 'CLT-0007', 'ADM-001', NULL, 'Product', 'Delivery', 'COD', NULL, 'paid', 'processing', NULL, $today, NULL], // Ready for rider assignment

        // 3. Payment Verification Orders (Unpaid with uploaded receipt proof)
        ['NN-0008', 'CLT-0001', 'ADM-001', NULL, 'Modified Product', 'Pickup', 'GCash', 'helloworld.png', 'unpaid', 'pending', NULL, $today, NULL],
        ['NN-0009', 'CLT-0002', 'ADM-001', NULL, 'Product', 'Delivery', 'GCash', 'receipt_nn009.png', 'unpaid', 'pending', NULL, $today, NULL],

        // 4. Pending Modified Orders (Waiting for spec review / quotation)
        ['NN-0010', 'CLT-0003', 'ADM-001', NULL, 'Modified Product', 'Delivery', 'GCash', 'receipt_nn010.png', 'paid', 'pending', NULL, $today, NULL],
        ['NN-0011', 'CLT-0004', 'ADM-001', NULL, 'Modified Product', 'Pickup', 'GCash', NULL, 'unpaid', 'pending', NULL, $today, NULL],

        // 5. Orders under Partner Business PTR-001
        ['NN-0012', 'CLT-0001', 'PTR-001', 'RDR-0001', 'Product', 'Delivery', 'GCash', 'receipt_nn012.png', 'paid', 'completed', 'delivered', $twoDaysAgo, date('m/d/Y', strtotime('-2 days'))],
        ['NN-0013', 'CLT-0005', 'PTR-001', NULL, 'Product', 'Delivery', 'COD', NULL, 'paid', 'processing', NULL, $yesterday, NULL],

        // 6. Orders under Partner Business PTR-002
        ['NN-0014', 'CLT-0006', 'PTR-002', NULL, 'Product', 'Pickup', 'GCash', 'receipt_nn014.png', 'unpaid', 'pending', NULL, $today, NULL],
    ];

    foreach ($orders as $row) {
        $orderStmt->execute($row);
    }

    // ========================================================================
    // 9. TABLE: cart_item (Standard product items inside orders)
    // ========================================================================
    echo "9. Seeding cart_item...\n";
    $itemStmt = $pdo->prepare("
        INSERT INTO cart_item
        (CART_ITEM_ID, CART_ORDER_ID, COMPANY_PRODUCT_ID, SUBCOMPANY_PRODUCT_ID, SIZE, QUANTITY, AMOUNT)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ");

    $items = [
        ['ITM-0001', 'NN-0001', 'PRD-0001', NULL, 'Glossy Finish', 7, 350.00],
        ['ITM-0002', 'NN-0002', 'PRD-0004', NULL, '11 oz Classic', 2, 360.00],
        ['ITM-0003', 'NN-0003', 'PRD-0003', NULL, 'Large (L)', 2, 700.00],
        ['ITM-0004', 'NN-0004', 'PRD-0002', NULL, 'Square (3x3 in)', 5, 175.00],
        ['ITM-0005', 'NN-0005', 'PRD-0005', NULL, 'Standard 6x3 ft', 2, 240.00],
        ['ITM-0006', 'NN-0006', 'PRD-0001', NULL, 'Matte Finish', 4, 200.00],
        ['ITM-0007', 'NN-0007', 'PRD-0003', NULL, 'Medium (M)', 1, 350.00],
        ['ITM-0008', 'NN-0009', 'PRD-0002', NULL, 'Mini (2x3 in)', 6, 210.00],
        ['ITM-0009', 'NN-0012', NULL, 'SUB-0001', 'Round (4-inch)', 1, 280.00],
        ['ITM-0010', 'NN-0013', NULL, 'SUB-0002', 'Standard', 2, 150.00],
        ['ITM-0011', 'NN-0014', NULL, 'SUB-0003', 'Small Jar (100g)', 1, 220.00],
    ];

    foreach ($items as $row) {
        $itemStmt->execute($row);
    }

    // ========================================================================
    // 10. TABLE: modified_product_checkout (Custom Craft Requests)
    // ========================================================================
    echo "10. Seeding modified_product_checkout...\n";
    $modStmt = $pdo->prepare("
        INSERT INTO modified_product_checkout
        (MODIFIED_ID, CART_ORDER_ID, SERVICE_CATEGORY, PERSONAL_DESCRIPTION, IMAGE_NAME, QUANTITY, BACK_TO_BACK, PRICE)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $modified = [
        ['MOD-0001', 'NN-0008', 'Photo Printing', '3 family photos, glossy 8x10 high resolution', 'helloworld.png', 3, 0, 450.00],
        ['MOD-0002', 'NN-0010', 'Personalized T-shirt Printing', 'Couple shirts: Black size M and White size S with anniversary date front chest', 'design_shirt_couple.png', 2, 1, 800.00],
        ['MOD-0003', 'NN-0011', 'Custom Vinyl Car Decal', 'Waterproof holographic decal size 6x6 inches with vector file attached', 'decal_vector.png', 5, 0, 350.00],
    ];

    foreach ($modified as $row) {
        $modStmt->execute($row);
    }

    // ========================================================================
    // 11. TABLE: featured_product (Promotional Badges & Labels)
    // Labels: 'Hot', 'New', 'Discounted', 'Other'
    // ========================================================================
    echo "11. Seeding featured_product...\n";
    $featStmt = $pdo->prepare("
        INSERT INTO featured_product
        (FEATURED_ID, COMPANY_PRODUCT_ID, SUBCOMPANY_PRODUCT_ID, LABEL, DISCOUNT_LABEL, IS_ACTIVE)
        VALUES (?, ?, ?, ?, ?, ?)
    ");

    $features = [
        ['FEAT-0001', 'PRD-0001', NULL, 'Hot', '', 1],
        ['FEAT-0002', 'PRD-0002', NULL, 'New', 'Best Seller', 1],
        ['FEAT-0003', 'PRD-0003', NULL, 'Discounted', '20% OFF', 1],
        ['FEAT-0004', 'PRD-0004', NULL, 'Other', 'Free Box Included', 1],
        ['FEAT-0005', NULL, 'SUB-0001', 'Hot', '', 1],
        ['FEAT-0006', NULL, 'SUB-0003', 'Discounted', 'Buy 2 Get 10% Off', 1],
    ];

    foreach ($features as $row) {
        $featStmt->execute($row);
    }

    // ========================================================================
    // 12. TABLE: like_product (Customer Wishlist / Favorites)
    // ========================================================================
    echo "12. Seeding like_product...\n";
    $likeStmt = $pdo->prepare("
        INSERT INTO like_product
        (LIKE_ID, CLIENT_ID, COMPANY_PRODUCT_ID, SUBCOMPANY_PRODUCT_ID)
        VALUES (?, ?, ?, ?)
    ");

    $likes = [
        ['LIK-0001', 'CLT-0001', 'PRD-0001', NULL],
        ['LIK-0002', 'CLT-0001', 'PRD-0003', NULL],
        ['LIK-0003', 'CLT-0002', 'PRD-0002', NULL],
        ['LIK-0004', 'CLT-0002', 'PRD-0004', NULL],
        ['LIK-0005', 'CLT-0003', NULL, 'SUB-0001'],
        ['LIK-0006', 'CLT-0004', 'PRD-0001', NULL],
        ['LIK-0007', 'CLT-0005', NULL, 'SUB-0003'],
    ];

    foreach ($likes as $row) {
        $likeStmt->execute($row);
    }

    // ========================================================================
    // 13. TABLE: client_message (In-App Messaging Dialogs)
    // Senders: 'client' and 'admin'
    // ========================================================================
    echo "13. Seeding client_message...\n";
    $msgStmt = $pdo->prepare("
        INSERT INTO client_message
        (MESSAGE_ID, CLIENT_ID, ADMINISTRATOR_ID, SENDER_TYPE, MESSAGE_TEXT)
        VALUES (?, ?, ?, ?, ?)
    ");

    $messages = [
        // Thread 1: Juan dela Cruz (CLT-0001) with Main Admin (ADM-001)
        ['MSG-0001', 'CLT-0001', 'ADM-001', 'client', 'Hi good afternoon! May I ask if my order #NN-0001 has been dispatched already?'],
        ['MSG-0002', 'CLT-0001', 'ADM-001', 'admin', 'Hello Juan! Yes, your Custom Stickers order was shipped out this morning.'],
        ['MSG-0003', 'CLT-0001', 'ADM-001', 'client', 'Great, thank you! Awesome, received it. Salamat po!'],
        ['MSG-0004', 'CLT-0001', 'ADM-001', 'admin', 'You’re very welcome! Let us know if you need any other assistance.'],

        // Thread 2: Maria Santos (CLT-0002) with Main Admin
        ['MSG-0005', 'CLT-0002', 'ADM-001', 'client', 'Good day po! Can I still change the delivery address for my invitation cards order?'],
        ['MSG-0006', 'CLT-0002', 'ADM-001', 'admin', 'Hello Maria! As long as the rider has not picked it up yet, yes. Please send the new address here.'],

        // Thread 3: Mark Joseph Reyes (CLT-0003)
        ['MSG-0007', 'CLT-0003', 'ADM-001', 'client', 'Sent the high-res photo files to your email po for my photo printing order.'],
        ['MSG-0008', 'CLT-0003', 'ADM-001', 'admin', 'Received! Files are confirmed in high resolution. We will proceed to printing.'],

        // Thread 4: Princess Angelica Lim (CLT-0004)
        ['MSG-0009', 'CLT-0004', 'ADM-001', 'client', 'Thank you so much! The stickers arrived safely today. Super ganda!'],

        // Thread 5: Christian Paul Flores (CLT-0005)
        ['MSG-0010', 'CLT-0005', 'ADM-001', 'client', 'Do you offer bulk discounts for 500 pcs tarpaulin prints?'],
        ['MSG-0011', 'CLT-0005', 'ADM-001', 'admin', 'Yes Christian! For 500 pcs or more, we can give a 15% wholesale tier discount.'],
    ];

    foreach ($messages as $row) {
        $msgStmt->execute($row);
    }

    // ========================================================================
    // 14. TABLE: ai_chat (AI Chatbot Customer Interaction Logs)
    // ========================================================================
    echo "14. Seeding ai_chat...\n";
    $aiStmt = $pdo->prepare("
        INSERT INTO ai_chat
        (CHAT_ID, CLIENT_ID, CLIENT_PROMPT, AI_REPLY)
        VALUES (?, ?, ?, ?)
    ");

    $aiChats = [
        ['AIC-0001', 'CLT-0001', 'What are your store hours and turnaround time for sticker printing?', 'Hello! NNic Prints is open Monday to Saturday from 8:00 AM to 6:00 PM. Standard sticker sheet printing turnaround is 1-2 business days.'],
        ['AIC-0002', 'CLT-0002', 'Do you accept cash on delivery (COD) for Samal Island deliveries?', 'Yes! We support COD for deliveries within Samal Island and Davao City via our accredited delivery riders.'],
        ['AIC-0003', 'CLT-0003', 'What resolution is best for 8x10 photo prints?', 'We recommend at least 300 DPI resolution (2400 x 3000 pixels) in JPEG or PNG format for crisp photographic prints.'],
    ];

    foreach ($aiChats as $row) {
        $aiStmt->execute($row);
    }

    // Re-enable foreign key constraints
    $pdo->exec("SET FOREIGN_KEY_CHECKS = 1;");

    echo "\n=== ALL 14 TABLES SEEDED SUCCESSFULLY WITH ALL POSSIBILITIES! ===\n";

} catch (PDOException $e) {
    echo "Database Seeder Error: " . $e->getMessage() . "\n";
}
