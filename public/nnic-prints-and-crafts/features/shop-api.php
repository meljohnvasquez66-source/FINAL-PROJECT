<?php
/**
 * features/shop-api.php
 * Standalone direct database endpoint for the Shop UI.
 * Connects directly to nniccraft_db so it doesn't modify any existing
 * Laravel router, controller, or model files.
 */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    $pdo = new PDO('mysql:host=127.0.0.1;dbname=nniccraft_db;charset=utf8mb4', 'root', '', [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Database connection failed: ' . $e->getMessage()]);
    exit;
}

$action = $_GET['action'] ?? ($_POST['action'] ?? 'products');

// Helper to generate IDs e.g. LIK-0008
function generateId($pdo, $table, $col, $prefix = 'LIK') {
    $stmt = $pdo->prepare("SELECT $col FROM $table WHERE $col LIKE :prefix ORDER BY LENGTH($col) DESC, $col DESC LIMIT 1");
    $stmt->execute(['prefix' => "$prefix-%"]);
    $latest = $stmt->fetchColumn();
    $next = 1;
    if ($latest && preg_match('/-(\d+)$/', $latest, $m)) {
        $next = intval($m[1]) + 1;
    }
    return sprintf("%s-%04d", $prefix, $next);
}

// 1. CATEGORIES (All Products, NNic Official, and Partner Businesses from ADMINISTRATOR_ACCOUNT)
if ($action === 'categories') {
    $stmt = $pdo->query("SELECT ADMINISTRATOR_ID, BUSINESS_NAME FROM administrator_account WHERE ACCOUNT_STATUS='accepted' AND ADMINISTRATOR_ID != 'ADM-001' ORDER BY BUSINESS_NAME ASC");
    $partners = $stmt->fetchAll();

    $categories = [
        ['id' => 'all', 'name' => 'All Products', 'type' => 'all'],
        ['id' => 'ADM-001', 'name' => 'NNic Official Products', 'type' => 'company']
    ];

    foreach ($partners as $p) {
        $categories[] = [
            'id'   => $p['ADMINISTRATOR_ID'],
            'name' => $p['BUSINESS_NAME'],
            'type' => 'partner'
        ];
    }

    echo json_encode($categories);
    exit;
}

// 2. PRODUCTS (Fetched from COMPANY_PRODUCT & SUBCOMPANY_PRODUCT with SIZE_STOCK)
if ($action === 'products') {
    $filter = $_GET['filter'] ?? 'all';
    $search = trim($_GET['search'] ?? '');
    $clientId = $_GET['client_id'] ?? '';

    // Liked products for this client
    $likedComp = [];
    $likedSub = [];
    if (!empty($clientId)) {
        $stmt = $pdo->prepare("SELECT COMPANY_PRODUCT_ID, SUBCOMPANY_PRODUCT_ID FROM like_product WHERE CLIENT_ID = :cid");
        $stmt->execute(['cid' => $clientId]);
        foreach ($stmt->fetchAll() as $row) {
            if (!empty($row['COMPANY_PRODUCT_ID'])) $likedComp[] = $row['COMPANY_PRODUCT_ID'];
            if (!empty($row['SUBCOMPANY_PRODUCT_ID'])) $likedSub[] = $row['SUBCOMPANY_PRODUCT_ID'];
        }
    }

    $results = [];

    // A. COMPANY PRODUCTS (NNic Official)
    if ($filter === 'all' || $filter === 'company' || $filter === 'ADM-001') {
        $sql = "SELECT cp.*, 'NNic Prints & Crafts' AS BUSINESS_NAME FROM company_product cp WHERE cp.IS_ACTIVE = 1";
        $params = [];
        if ($search !== '') {
            $sql .= " AND (cp.PRODUCT_NAME LIKE :s1 OR cp.SHORT_DESCRIPTION LIKE :s2)";
            $params['s1'] = "%$search%";
            $params['s2'] = "%$search%";
        }
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $companyProds = $stmt->fetchAll();

        // Fetch all size stocks for company products
        $sizeStmt = $pdo->query("SELECT * FROM company_product_size_stock ORDER BY PRICE ASC");
        $allSizes = $sizeStmt->fetchAll();
        $sizesByComp = [];
        foreach ($allSizes as $s) {
            $sizesByComp[$s['COMPANY_PRODUCT_ID']][] = $s;
        }

        foreach ($companyProds as $cp) {
            $pid = $cp['COMPANY_PRODUCT_ID'];
            $sizes = $sizesByComp[$pid] ?? [];
            $minPrice = 0;
            $totalStock = 0;
            $formattedSizes = [];

            foreach ($sizes as $s) {
                $p = floatval($s['PRICE']);
                $stk = intval($s['STOCKS']);
                if ($minPrice === 0 || $p < $minPrice) $minPrice = $p;
                $totalStock += $stk;
                $formattedSizes[] = [
                    'sizeStockId' => $s['SIZE_STOCK_ID'],
                    'id'          => $s['SIZE_STOCK_ID'],
                    'size'        => $s['SIZE'],
                    'price'       => $p,
                    'stocks'      => $stk,
                    'isOutOfStock'=> $stk <= 0
                ];
            }

            $results[] = [
                'id'           => $pid,
                'type'         => 'company',
                'businessId'   => 'ADM-001',
                'businessName' => 'NNic Prints & Crafts',
                'name'         => $cp['PRODUCT_NAME'],
                'description'  => $cp['SHORT_DESCRIPTION'],
                'imageName'    => $cp['IMAGE_NAME'],
                'label'        => $cp['PRODUCT_LABEL'],
                'minPrice'     => $minPrice,
                'totalStocks'  => $totalStock,
                'sizes'        => $formattedSizes,
                'isLiked'      => in_array($pid, $likedComp)
            ];
        }
    }

    // B. SUBCOMPANY PRODUCTS (Partner micro-enterprises)
    if ($filter === 'all' || $filter === 'partner' || strpos($filter, 'PTR-') === 0) {
        $sql = "SELECT sp.*, adm.BUSINESS_NAME 
                FROM subcompany_product sp 
                JOIN administrator_account adm ON sp.ADMINISTRATOR_ID = adm.ADMINISTRATOR_ID 
                WHERE sp.IS_ACTIVE = 1";
        $params = [];

        if (strpos($filter, 'PTR-') === 0) {
            $sql .= " AND sp.ADMINISTRATOR_ID = :aid";
            $params['aid'] = $filter;
        }

        if ($search !== '') {
            $sql .= " AND (sp.PRODUCT_NAME LIKE :s1 OR sp.SHORT_DESCRIPTION LIKE :s2 OR adm.BUSINESS_NAME LIKE :s3)";
            $params['s1'] = "%$search%";
            $params['s2'] = "%$search%";
            $params['s3'] = "%$search%";
        }

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $subProds = $stmt->fetchAll();

        // Fetch all subcompany sizes
        $subSizeStmt = $pdo->query("SELECT * FROM subcompany_product_size_stock ORDER BY PRICE ASC");
        $allSubSizes = $subSizeStmt->fetchAll();
        $sizesBySub = [];
        foreach ($allSubSizes as $s) {
            $sizesBySub[$s['SUBCOMPANY_PRODUCT_ID']][] = $s;
        }

        foreach ($subProds as $sp) {
            $pid = $sp['SUBCOMPANY_PRODUCT_ID'];
            $sizes = $sizesBySub[$pid] ?? [];
            $minPrice = 0;
            $totalStock = 0;
            $formattedSizes = [];

            foreach ($sizes as $s) {
                $p = floatval($s['PRICE']);
                $stk = intval($s['STOCKS']);
                if ($minPrice === 0 || $p < $minPrice) $minPrice = $p;
                $totalStock += $stk;
                $formattedSizes[] = [
                    'sizeStockId' => $s['SUBCOMPANY_SIZE_STOCK_ID'],
                    'id'          => $s['SUBCOMPANY_SIZE_STOCK_ID'],
                    'size'        => $s['SIZE'],
                    'price'       => $p,
                    'stocks'      => $stk,
                    'isOutOfStock'=> $stk <= 0
                ];
            }

            $results[] = [
                'id'           => $pid,
                'type'         => 'subcompany',
                'businessId'   => $sp['ADMINISTRATOR_ID'],
                'businessName' => $sp['BUSINESS_NAME'],
                'name'         => $sp['PRODUCT_NAME'],
                'description'  => $sp['SHORT_DESCRIPTION'],
                'imageName'    => $sp['IMAGE_NAME'],
                'label'        => $sp['PRODUCT_LABEL'],
                'minPrice'     => $minPrice,
                'totalStocks'  => $totalStock,
                'sizes'        => $formattedSizes,
                'isLiked'      => in_array($pid, $likedSub)
            ];
        }
    }

    echo json_encode($results);
    exit;
}

// 2.5 FEATURED PRODUCTS (Fetched from CART_ORDER via foreign keys & FEATURED_PRODUCT labelled by admin)
if ($action === 'featured') {
    $filter = $_GET['filter'] ?? 'all';
    $clientId = $_GET['client_id'] ?? '';

    // Liked products for this client
    $likedComp = [];
    $likedSub = [];
    if (!empty($clientId)) {
        $stmt = $pdo->prepare("SELECT COMPANY_PRODUCT_ID, SUBCOMPANY_PRODUCT_ID FROM like_product WHERE CLIENT_ID = :cid");
        $stmt->execute(['cid' => $clientId]);
        foreach ($stmt->fetchAll() as $row) {
            if (!empty($row['COMPANY_PRODUCT_ID'])) $likedComp[] = $row['COMPANY_PRODUCT_ID'];
            if (!empty($row['SUBCOMPANY_PRODUCT_ID'])) $likedSub[] = $row['SUBCOMPANY_PRODUCT_ID'];
        }
    }

    // 1. Fetch products from CART_ORDER via CART_ITEM foreign keys
    $orderSalesStmt = $pdo->query("
        SELECT 
            ci.COMPANY_PRODUCT_ID,
            ci.SUBCOMPANY_PRODUCT_ID,
            SUM(ci.QUANTITY) as total_ordered_qty,
            COUNT(DISTINCT co.CART_ID) as order_count
        FROM cart_order co
        JOIN cart_item ci ON co.CART_ID = ci.CART_ORDER_ID
        GROUP BY ci.COMPANY_PRODUCT_ID, ci.SUBCOMPANY_PRODUCT_ID
    ");
    $orderedMetrics = [];
    foreach ($orderSalesStmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $pid = $row['COMPANY_PRODUCT_ID'] ?: $row['SUBCOMPANY_PRODUCT_ID'];
        $orderedMetrics[$pid] = [
            'totalOrderedQty' => intval($row['total_ordered_qty']),
            'orderCount'      => intval($row['order_count'])
        ];
    }

    // 2. Fetch administrator labels from FEATURED_PRODUCT
    $featStmt = $pdo->query("SELECT * FROM featured_product WHERE IS_ACTIVE = 1");
    $featuredLabels = [];
    foreach ($featStmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $pid = $row['COMPANY_PRODUCT_ID'] ?: $row['SUBCOMPANY_PRODUCT_ID'];
        $featuredLabels[$pid] = $row;
    }

    // 3. Preload all company products & sizes
    $cpStmt = $pdo->query("SELECT * FROM company_product WHERE IS_ACTIVE = 1");
    $companyProds = [];
    foreach ($cpStmt->fetchAll(PDO::FETCH_ASSOC) as $cp) {
        $companyProds[$cp['COMPANY_PRODUCT_ID']] = $cp;
    }

    $cSizeStmt = $pdo->query("SELECT * FROM company_product_size_stock ORDER BY PRICE ASC");
    $companySizes = [];
    foreach ($cSizeStmt->fetchAll(PDO::FETCH_ASSOC) as $s) {
        $companySizes[$s['COMPANY_PRODUCT_ID']][] = $s;
    }

    // 4. Preload all subcompany products & sizes
    $spStmt = $pdo->query("
        SELECT sp.*, adm.BUSINESS_NAME 
        FROM subcompany_product sp 
        JOIN administrator_account adm ON sp.ADMINISTRATOR_ID = adm.ADMINISTRATOR_ID 
        WHERE sp.IS_ACTIVE = 1
    ");
    $subcompanyProds = [];
    foreach ($spStmt->fetchAll(PDO::FETCH_ASSOC) as $sp) {
        $subcompanyProds[$sp['SUBCOMPANY_PRODUCT_ID']] = $sp;
    }

    $sSizeStmt = $pdo->query("SELECT * FROM subcompany_product_size_stock ORDER BY PRICE ASC");
    $subSizes = [];
    foreach ($sSizeStmt->fetchAll(PDO::FETCH_ASSOC) as $s) {
        $subSizes[$s['SUBCOMPANY_PRODUCT_ID']][] = $s;
    }

    // Collect all product IDs from CART_ORDER and FEATURED_PRODUCT
    $productIds = array_unique(array_merge(array_keys($orderedMetrics), array_keys($featuredLabels)));
    $results = [];

    foreach ($productIds as $pid) {
        $isComp = (strpos($pid, 'PRD-') === 0);
        $prod = $isComp ? ($companyProds[$pid] ?? null) : ($subcompanyProds[$pid] ?? null);
        if (!$prod) continue;

        $sizes = $isComp ? ($companySizes[$pid] ?? []) : ($subSizes[$pid] ?? []);
        $minPrice = 0;
        $totalStock = 0;
        $formattedSizes = [];

        foreach ($sizes as $s) {
            $sid = $isComp ? $s['SIZE_STOCK_ID'] : $s['SUBCOMPANY_SIZE_STOCK_ID'];
            $p = floatval($s['PRICE']);
            $stk = intval($s['STOCKS']);
            if ($minPrice === 0 || $p < $minPrice) $minPrice = $p;
            $totalStock += $stk;
            $formattedSizes[] = [
                'sizeStockId' => $sid,
                'id'          => $sid,
                'size'        => $s['SIZE'],
                'price'       => $p,
                'stocks'      => $stk,
                'isOutOfStock'=> $stk <= 0
            ];
        }

        $feat = $featuredLabels[$pid] ?? null;
        $adminLabel = $feat ? $feat['LABEL'] : ($prod['PRODUCT_LABEL'] ?? null);
        $discountLabel = $feat ? ($feat['DISCOUNT_LABEL'] ?? '') : '';

        $metrics = $orderedMetrics[$pid] ?? ['totalOrderedQty' => 0, 'orderCount' => 0];
        $orderCount = $metrics['orderCount'];
        $orderedQty = $metrics['totalOrderedQty'];

        $isBestSeller = (
            (is_string($adminLabel) && stripos($adminLabel, 'Best Seller') !== false) ||
            (is_string($discountLabel) && stripos($discountLabel, 'Best Seller') !== false) ||
            $orderCount >= 2 ||
            $orderedQty >= 5
        );

        $isDiscounted = (
            (is_string($adminLabel) && stripos($adminLabel, 'Discount') !== false) ||
            (!empty($discountLabel) && (stripos($discountLabel, 'Off') !== false || stripos($discountLabel, '%') !== false))
        );

        $isHot = (
            (is_string($adminLabel) && stripos($adminLabel, 'Hot') !== false) ||
            $orderCount >= 2
        );

        $displayLabel = $adminLabel ?: ($isBestSeller ? 'Best Seller' : ($isHot ? 'Hot' : 'Featured'));

        $item = [
            'id'              => $pid,
            'type'            => $isComp ? 'company' : 'subcompany',
            'businessType'    => $isComp ? 'company' : 'partner',
            'businessId'      => $isComp ? 'ADM-001' : $prod['ADMINISTRATOR_ID'],
            'businessName'    => $isComp ? 'NNic Prints & Crafts' : $prod['BUSINESS_NAME'],
            'name'            => $prod['PRODUCT_NAME'],
            'description'     => $prod['SHORT_DESCRIPTION'],
            'imageName'       => $prod['IMAGE_NAME'],
            'label'           => $displayLabel,
            'discountLabel'   => $discountLabel,
            'minPrice'        => $minPrice,
            'totalStocks'     => $totalStock,
            'sizes'           => $formattedSizes,
            'orderCount'      => $orderCount,
            'totalOrderedQty' => $orderedQty,
            'isBestSeller'    => $isBestSeller,
            'isDiscounted'    => $isDiscounted,
            'isHot'           => $isHot,
            'isLiked'         => in_array($pid, $isComp ? $likedComp : $likedSub)
        ];

        // Filter evaluation
        if ($filter === 'company' && $item['businessType'] !== 'company') continue;
        if ($filter === 'partner' && $item['businessType'] !== 'partner') continue;
        if ($filter === 'hot' && !$item['isHot']) continue;
        if (($filter === 'best-seller' || $filter === 'bestseller') && !$item['isBestSeller']) continue;
        if (($filter === 'discounted' || $filter === 'discounts') && !$item['isDiscounted']) continue;

        $results[] = $item;
    }

    echo json_encode($results);
    exit;
}

// 3. TOGGLE LIKE (LIKE_PRODUCT table)
if ($action === 'like') {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true) ?: $_POST;

    $clientId = $input['client_id'] ?? '';
    $productId = $input['product_id'] ?? '';

    if (empty($clientId) || empty($productId)) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'client_id and product_id required.']);
        exit;
    }

    $isComp = (strpos($productId, 'PRD-') === 0);

    // Check existing
    if ($isComp) {
        $chk = $pdo->prepare("SELECT LIKE_ID FROM like_product WHERE CLIENT_ID = :cid AND COMPANY_PRODUCT_ID = :pid");
    } else {
        $chk = $pdo->prepare("SELECT LIKE_ID FROM like_product WHERE CLIENT_ID = :cid AND SUBCOMPANY_PRODUCT_ID = :pid");
    }
    $chk->execute(['cid' => $clientId, 'pid' => $productId]);
    $existingLike = $chk->fetchColumn();

    if ($existingLike) {
        $del = $pdo->prepare("DELETE FROM like_product WHERE LIKE_ID = :lid");
        $del->execute(['lid' => $existingLike]);
        echo json_encode(['status' => 'success', 'action' => 'unliked', 'isLiked' => false, 'message' => 'Removed from favorites.']);
        exit;
    }

    $likeId = generateId($pdo, 'like_product', 'LIKE_ID', 'LIK');
    $ins = $pdo->prepare("INSERT INTO like_product (LIKE_ID, CLIENT_ID, COMPANY_PRODUCT_ID, SUBCOMPANY_PRODUCT_ID) VALUES (:lid, :cid, :cpid, :spid)");
    $ins->execute([
        'lid'  => $likeId,
        'cid'  => $clientId,
        'cpid' => $isComp ? $productId : null,
        'spid' => $isComp ? null : $productId
    ]);

    echo json_encode(['status' => 'success', 'action' => 'liked', 'isLiked' => true, 'message' => 'Added to favorites!']);
    exit;
}

// 4. CHECK STOCK
if ($action === 'check-stock') {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true) ?: $_POST;

    $productId = $input['product_id'] ?? '';
    $sizeStockId = $input['size_stock_id'] ?? '';
    $qty = intval($input['quantity'] ?? 1);

    $isComp = (strpos($productId, 'PRD-') === 0);

    if ($isComp) {
        $stmt = $pdo->prepare("SELECT STOCKS, PRICE FROM company_product_size_stock WHERE SIZE_STOCK_ID = :sid");
    } else {
        $stmt = $pdo->prepare("SELECT STOCKS, PRICE FROM subcompany_product_size_stock WHERE SUBCOMPANY_SIZE_STOCK_ID = :sid");
    }
    $stmt->execute(['sid' => $sizeStockId]);
    $stockRow = $stmt->fetch();

    if (!$stockRow) {
        http_response_code(404);
        echo json_encode(['status' => 'error', 'message' => 'Size not found.']);
        exit;
    }

    $stocks = intval($stockRow['STOCKS']);
    if ($stocks <= 0) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'This size is out of stock.', 'stocks' => 0, 'available' => false]);
        exit;
    }

    echo json_encode(['status' => 'success', 'stocks' => $stocks, 'price' => floatval($stockRow['PRICE']), 'available' => true]);
    exit;
}

// 5. UPLOAD MODIFIED PRODUCT IMAGE (Kept inside public/storage/modified-product-images)
if ($action === 'upload-modified-image') {
    if (empty($_FILES['image']) && empty($_FILES['file'])) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'No image or file uploaded.']);
        exit;
    }

    $file = $_FILES['image'] ?? $_FILES['file'];
    if ($file['error'] !== UPLOAD_ERR_OK) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Upload error code: ' . $file['error']]);
        exit;
    }

    // Target directory: public/storage/modified-product-images
    $targetDir = realpath(__DIR__ . '/../../storage/modified-product-images');
    if (!$targetDir) {
        $targetDir = __DIR__ . '/../../storage/modified-product-images';
        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0777, true);
        }
    }

    $originalName = basename($file['name']);
    $safeName = preg_replace('/[^a-zA-Z0-9_\.-]/', '_', $originalName);
    if (empty($safeName)) {
        $safeName = 'custom_' . time() . '.png';
    }

    $destPath = $targetDir . DIRECTORY_SEPARATOR . $safeName;
    if (move_uploaded_file($file['tmp_name'], $destPath)) {
        echo json_encode([
            'status'    => 'success',
            'message'   => 'Image saved successfully to public/storage/modified-product-images',
            'imageName' => $safeName,
            'imageUrl'  => '../storage/modified-product-images/' . $safeName
        ]);
        exit;
    } else {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Failed to move uploaded file.']);
        exit;
    }
}

// 6. CLIENT MESSAGING: GET CONVERSATIONS FOR CLIENT
if ($action === 'client-conversations') {
    $clientId = $_GET['client_id'] ?? '';
    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    }

    // A. Main Business (ADM-001)
    $stmtMain = $pdo->prepare("SELECT ADMINISTRATOR_ID, BUSINESS_NAME, ACCOUNT_STATUS FROM administrator_account WHERE ADMINISTRATOR_ID = 'ADM-001' LIMIT 1");
    $stmtMain->execute();
    $mainBusiness = $stmtMain->fetch();
    if (!$mainBusiness) {
        $mainBusiness = [
            'ADMINISTRATOR_ID' => 'ADM-001',
            'BUSINESS_NAME'    => 'NNic Prints & Crafts',
            'ACCOUNT_STATUS'   => 'accepted'
        ];
    }

    // B. Partner Businesses
    $stmtPartners = $pdo->query("SELECT ADMINISTRATOR_ID, BUSINESS_NAME, ACCOUNT_STATUS FROM administrator_account WHERE ACCOUNT_STATUS = 'accepted' AND ADMINISTRATOR_ID != 'ADM-001' ORDER BY BUSINESS_NAME ASC");
    $partners = $stmtPartners->fetchAll();

    $allBusinesses = array_merge([$mainBusiness], $partners);

    $results = [];
    foreach ($allBusinesses as $b) {
        $adminId = $b['ADMINISTRATOR_ID'];
        $bName = $b['BUSINESS_NAME'];
        $isMain = ($adminId === 'ADM-001');

        // Initials (e.g. NNic Prints & Crafts -> NN, Apex Custom Merch -> AC)
        $words = preg_split('/\s+/', trim($bName));
        $initials = '';
        foreach ($words as $w) {
            if (!empty($w)) $initials .= strtoupper($w[0]);
            if (strlen($initials) >= 2) break;
        }
        if (empty($initials)) $initials = $isMain ? 'NN' : 'PB';

        // Check latest message between this client and business
        $msgStmt = $pdo->prepare("SELECT * FROM client_message WHERE CLIENT_ID = :cid AND ADMINISTRATOR_ID = :aid ORDER BY MESSAGE_ID DESC LIMIT 1");
        $msgStmt->execute(['cid' => $clientId, 'aid' => $adminId]);
        $lastMsgRow = $msgStmt->fetch();

        $lastMsg = $lastMsgRow ? $lastMsgRow['MESSAGE_TEXT'] : 'No messages yet';
        $lastSender = $lastMsgRow ? ($lastMsgRow['SENDER_TYPE'] === 'client' ? 'You' : $bName) : null;
        $hasMessages = !empty($lastMsgRow);

        $results[] = [
            'id'           => $adminId,
            'name'         => $bName,
            'initials'     => $initials,
            'type'         => $isMain ? 'main' : 'partner',
            'badge'        => $isMain ? 'Official Desk' : 'Partner Artisan',
            'lastMessage'  => $lastMsg,
            'lastSender'   => $lastSender,
            'hasMessages'  => $hasMessages,
            0              => $adminId,
            1              => $initials,
            2              => $bName,
            3              => $lastMsg
        ];
    }

    echo json_encode($results);
    exit;
}

// 7. CLIENT MESSAGING: GET THREAD MESSAGES
if ($action === 'client-thread') {
    $clientId = $_GET['client_id'] ?? '';
    $adminId = $_GET['admin_id'] ?? 'ADM-001';

    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    }

    // Client info
    $cStmt = $pdo->prepare("SELECT CLIENT_ID, FIRST_NAME, LAST_NAME FROM client WHERE CLIENT_ID = :cid LIMIT 1");
    $cStmt->execute(['cid' => $clientId]);
    $clientRow = $cStmt->fetch();
    $clientName = $clientRow ? trim($clientRow['FIRST_NAME'] . ' ' . $clientRow['LAST_NAME']) : 'Valued Customer';

    // Business info
    $bStmt = $pdo->prepare("SELECT ADMINISTRATOR_ID, BUSINESS_NAME FROM administrator_account WHERE ADMINISTRATOR_ID = :aid LIMIT 1");
    $bStmt->execute(['aid' => $adminId]);
    $bRow = $bStmt->fetch();
    $bName = $bRow ? $bRow['BUSINESS_NAME'] : ($adminId === 'ADM-001' ? 'NNic Prints & Crafts' : 'Business Partner');

    $words = preg_split('/\s+/', trim($bName));
    $initials = '';
    foreach ($words as $w) {
        if (!empty($w)) $initials .= strtoupper($w[0]);
        if (strlen($initials) >= 2) break;
    }
    if (empty($initials)) $initials = ($adminId === 'ADM-001') ? 'NN' : 'PB';

    // Fetch message stream
    $mStmt = $pdo->prepare("SELECT * FROM client_message WHERE CLIENT_ID = :cid AND ADMINISTRATOR_ID = :aid ORDER BY MESSAGE_ID ASC");
    $mStmt->execute(['cid' => $clientId, 'aid' => $adminId]);
    $rows = $mStmt->fetchAll();

    $messages = [];
    foreach ($rows as $m) {
        $isClient = strtolower($m['SENDER_TYPE']) === 'client';
        $messages[] = [
            'id'         => $m['MESSAGE_ID'],
            'sender'     => $isClient ? 'me' : 'them',
            'senderType' => $m['SENDER_TYPE'],
            'senderName' => $isClient ? 'You' : $bName,
            'text'       => $m['MESSAGE_TEXT'],
            0            => $isClient ? 'me' : 'them',
            1            => $m['MESSAGE_TEXT']
        ];
    }

    echo json_encode([
        'adminId'      => $adminId,
        'businessName' => $bName,
        'initials'     => $initials,
        'type'         => ($adminId === 'ADM-001') ? 'main' : 'partner',
        'badge'        => ($adminId === 'ADM-001') ? 'Official Desk' : 'Partner Artisan',
        'clientId'     => $clientId,
        'clientName'   => $clientName,
        'messages'     => $messages
    ]);
    exit;
}

// 8. CLIENT MESSAGING: SEND A MESSAGE (User to Business)
if ($action === 'client-send-message') {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true) ?? [];
    $clientId = trim($input['client_id'] ?? ($_POST['client_id'] ?? ''));
    $adminId = trim($input['admin_id'] ?? ($_POST['admin_id'] ?? 'ADM-001'));
    $text = trim($input['text'] ?? ($_POST['text'] ?? ''));

    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    }

    if ($text === '') {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'Message text cannot be empty.']);
        exit;
    }

    // Business Name
    $bStmt = $pdo->prepare("SELECT BUSINESS_NAME FROM administrator_account WHERE ADMINISTRATOR_ID = :aid LIMIT 1");
    $bStmt->execute(['aid' => $adminId]);
    $bRow = $bStmt->fetch();
    $bName = $bRow ? $bRow['BUSINESS_NAME'] : 'NNic Prints & Crafts';

    // Generate Message ID (MSG-xxxx)
    $msgId = generateId($pdo, 'client_message', 'MESSAGE_ID', 'MSG');

    // Check if DATE_TIME column exists
    $hasDateTime = false;
    try {
        $colStmt = $pdo->query("SHOW COLUMNS FROM client_message LIKE 'DATE_TIME'");
        if ($colStmt->fetch()) {
            $hasDateTime = true;
        }
    } catch (Exception $e) {}

    if ($hasDateTime) {
        $stmt = $pdo->prepare("INSERT INTO client_message (MESSAGE_ID, CLIENT_ID, ADMINISTRATOR_ID, SENDER_TYPE, MESSAGE_TEXT, DATE_TIME) VALUES (:mid, :cid, :aid, 'client', :txt, NOW())");
    } else {
        $stmt = $pdo->prepare("INSERT INTO client_message (MESSAGE_ID, CLIENT_ID, ADMINISTRATOR_ID, SENDER_TYPE, MESSAGE_TEXT) VALUES (:mid, :cid, :aid, 'client', :txt)");
    }

    $stmt->execute([
        'mid' => $msgId,
        'cid' => $clientId,
        'aid' => $adminId,
        'txt' => $text
    ]);

    echo json_encode([
        'status'  => 'success',
        'message' => [
            'id'         => $msgId,
            'sender'     => 'me',
            'senderType' => 'client',
            'senderName' => 'You',
            'text'       => $text,
            0            => 'me',
            1            => $text
        ]
    ], 201);
    exit;
}

// 9. PLACE ORDER (Cart Checkout: Normal Products or Modified Custom Services)
if ($action === 'place-order') {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true) ?? [];
    
    $clientId = trim($_POST['client_id'] ?? ($input['client_id'] ?? ''));
    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    } else {
        $cchk = $pdo->prepare("SELECT CLIENT_ID FROM client WHERE CLIENT_ID = :cid");
        $cchk->execute(['cid' => $clientId]);
        if (!$cchk->fetchColumn()) {
            $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
            $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
        }
    }

    $fulfillmentType = trim($_POST['fulfillment_type'] ?? ($input['fulfillment_type'] ?? 'Pickup'));
    if (stripos($fulfillmentType, 'delivery') !== false) {
        $fulfillmentType = 'Delivery';
    } else {
        $fulfillmentType = 'Pickup';
    }

    // Delivery: save whatever the customer typed (can be empty) into LOCATION
    $deliveryLocation = null;
    if ($fulfillmentType === 'Delivery') {
        $deliveryLocation = mb_substr(trim($_POST['delivery_address'] ?? ($input['delivery_address'] ?? '')), 0, 255);
        if ($deliveryLocation === '') $deliveryLocation = null;
    }

    $paymentMethod = trim($_POST['payment_method'] ?? ($input['payment_method'] ?? 'Cash'));
    if (stripos($paymentMethod, 'gcash') !== false) {
        $paymentMethod = 'GCash';
    } else {
        $paymentMethod = 'Cash';
    }

    if ($paymentMethod === 'GCash' && (empty($_FILES['receipt']) || $_FILES['receipt']['error'] !== UPLOAD_ERR_OK)) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'Please upload your GCash payment screenshot before placing the order.']);
        exit;
    }

    // Parse items JSON
    $itemsJson = $_POST['items'] ?? ($input['items'] ?? '[]');
    $items = is_string($itemsJson) ? json_decode($itemsJson, true) : $itemsJson;
    if (!is_array($items) || empty($items)) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'Cart is empty.']);
        exit;
    }

    // Check if order has modified product
    $hasModified = false;
    foreach ($items as $item) {
        if (!empty($item['isModified']) || (!empty($item['productId']) && strpos($item['productId'], 'MOD-') === 0)) {
            $hasModified = true;
            break;
        }
    }

    // Condition: Check if client already has an active pending customized order
    $modOrderStmt = $pdo->prepare("SELECT CART_ID FROM cart_order WHERE CLIENT_ID = :cid AND PRODUCT_CATEGORY = 'Modified Product' AND ORDER_STATUS = 'pending' LIMIT 1");
    $modOrderStmt->execute(['cid' => $clientId]);
    $existingModOrder = $modOrderStmt->fetchColumn();
    if ($existingModOrder) {
        http_response_code(400);
        echo json_encode([
            'status'  => 'error',
            'message' => "You currently have an active pending customized order (#$existingModOrder). You cannot place any other order until you cancel it."
        ]);
        exit;
    }

    $productCategory = $hasModified ? 'Modified Product' : 'Product';

    // Target administrator
    $adminId = 'ADM-001';
    if (!$hasModified && !empty($items[0]['adminId'])) {
        $adminId = $items[0]['adminId'];
    }

    // Handle receipt file upload if GCash
    $receiptImageName = null;
    $paymentStatus = 'unpaid';
    if (!empty($_FILES['receipt']) && $_FILES['receipt']['error'] === UPLOAD_ERR_OK) {
        $receiptDir = realpath(__DIR__ . '/../../storage/receipt-images');
        if (!$receiptDir) {
            $receiptDir = __DIR__ . '/../../storage/receipt-images';
            if (!is_dir($receiptDir)) {
                mkdir($receiptDir, 0777, true);
            }
        }
        $rName = basename($_FILES['receipt']['name']);
        $safeRName = 'receipt_' . time() . '_' . preg_replace('/[^a-zA-Z0-9_\.-]/', '_', $rName);
        if (move_uploaded_file($_FILES['receipt']['tmp_name'], $receiptDir . DIRECTORY_SEPARATOR . $safeRName)) {
            $receiptImageName = $safeRName;
            
        }
    }

    // Generate CART_ID (NN-xxxx)
    $cartId = generateId($pdo, 'cart_order', 'CART_ID', 'NN');
    $orderDate = date('Y-m-d');

    // Inspect available columns in cart_order
    $orderCols = [];
    $colStmt = $pdo->query("SHOW COLUMNS FROM cart_order");
    while ($col = $colStmt->fetch()) {
        $orderCols[] = $col['Field'];
    }

    $insertData = [
        'CART_ID'          => $cartId,
        'CLIENT_ID'        => $clientId,
        'ADMINISTRATOR_ID' => $adminId,
        'PRODUCT_CATEGORY' => $productCategory,
        'FULFILLMENT_TYPE' => $fulfillmentType,
        'PAYMENT_METHOD'   => $paymentMethod,
        'PAYMENT_STATUS'   => $paymentStatus,
        'ORDER_STATUS'     => 'pending',
        'ORDER_DATE'       => $orderDate,
    ];

    if (in_array('RECEIPT_IMAGE_NAME', $orderCols)) {
        $insertData['RECEIPT_IMAGE_NAME'] = $receiptImageName;
    }
    if (in_array('LOCATION', $orderCols)) $insertData['LOCATION'] = $deliveryLocation;

    // Insert cart_order
    $fields = array_keys($insertData);
    $placeholders = array_map(function($f) { return ":$f"; }, $fields);
    $orderSql = "INSERT INTO cart_order (" . implode(', ', $fields) . ") VALUES (" . implode(', ', $placeholders) . ")";
    $orderStmt = $pdo->prepare($orderSql);
    $orderStmt->execute($insertData);

    // Insert Line Items
    if ($hasModified) {
        // Insert into MODIFIED_PRODUCT_CHECKOUT
        foreach ($items as $m) {
            $modId = generateId($pdo, 'modified_product_checkout', 'MODIFIED_ID', 'MOD');
            $serviceCat = $m['serviceCategory'] ?? ($m['name'] ?? 'Customized Service');
            $desc = $m['personalDescription'] ?? ($m['notes'] ?? 'Custom order job specifications.');
            $img = !empty($m['imageName']) ? $m['imageName'] : 'custom_order.png';
            $qty = max(1, intval($m['quantity'] ?? ($m['qty'] ?? 1)));
            $b2bRaw = $m['backToBack'] ?? 'No';
            $b2bVal = (stripos($b2bRaw, 'yes') !== false || $b2bRaw == 1) ? 1 : 0;
            $price = floatval($m['price'] ?? ($m['unitPrice'] ?? 0));
            if ($price <= 0 && !empty($m['subtotal'])) {
                $price = floatval($m['subtotal']) / $qty;
            }

            $modStmt = $pdo->prepare("INSERT INTO modified_product_checkout (MODIFIED_ID, CART_ORDER_ID, SERVICE_CATEGORY, PERSONAL_DESCRIPTION, IMAGE_NAME, QUANTITY, BACK_TO_BACK, PRICE) VALUES (:mid, :cid, :sc, :pd, :img, :qty, :b2b, :pr)");
            $modStmt->execute([
                'mid' => $modId,
                'cid' => $cartId,
                'sc'  => $serviceCat,
                'pd'  => $desc,
                'img' => $img,
                'qty' => $qty,
                'b2b' => $b2bVal,
                'pr'  => $price
            ]);
        }
    } else {
        // Insert into CART_ITEM
        foreach ($items as $item) {
            $itmId = generateId($pdo, 'cart_item', 'CART_ITEM_ID', 'ITM');
            $pId = $item['productId'] ?? ($item['id'] ?? null);
            $isCompany = (!empty($pId) && strpos($pId, 'PRD-') === 0);
            $compProdId = $isCompany ? $pId : null;
            $subProdId = !$isCompany ? $pId : null;
            $size = $item['sizeName'] ?? ($item['size'] ?? 'Standard');
            $qty = max(1, intval($item['quantity'] ?? ($item['qty'] ?? 1)));
            $subtotal = floatval($item['subtotal'] ?? (($item['price'] ?? 0) * $qty));

            $itemStmt = $pdo->prepare("INSERT INTO cart_item (CART_ITEM_ID, CART_ORDER_ID, COMPANY_PRODUCT_ID, SUBCOMPANY_PRODUCT_ID, SIZE, QUANTITY, AMOUNT) VALUES (:iid, :cid, :cpid, :spid, :sz, :qty, :amt)");
            $itemStmt->execute([
                'iid'  => $itmId,
                'cid'  => $cartId,
                'cpid' => $compProdId,
                'spid' => $subProdId,
                'sz'   => $size,
                'qty'  => $qty,
                'amt'  => $subtotal
            ]);
        }
    }

    echo json_encode([
        'status'          => 'success',
        'cartId'          => $cartId,
        'orderRef'        => $cartId,
        'productCategory' => $productCategory,
        'fulfillmentType' => $fulfillmentType,
        'paymentStatus'   => $paymentStatus,
        'message'         => 'Order successfully placed!'
    ], 201);
    exit;
}

// 9b. CHECK IF CLIENT HAS PENDING MODIFIED ORDER
if ($action === 'has-pending-modified-order') {
    $clientId = trim($_GET['client_id'] ?? ($_POST['client_id'] ?? ''));
    if (empty($clientId)) {
        echo json_encode(['status' => 'success', 'hasPending' => false]);
        exit;
    }

    $stmt = $pdo->prepare("SELECT CART_ID, ORDER_DATE FROM cart_order WHERE CLIENT_ID = :cid AND PRODUCT_CATEGORY = 'Modified Product' AND ORDER_STATUS = 'pending' LIMIT 1");
    $stmt->execute(['cid' => $clientId]);
    $order = $stmt->fetch();

    if ($order) {
        echo json_encode([
            'status'     => 'success',
            'hasPending' => true,
            'cartId'     => $order['CART_ID'],
            'orderDate'  => $order['ORDER_DATE']
        ]);
    } else {
        echo json_encode([
            'status'     => 'success',
            'hasPending' => false
        ]);
    }
    exit;
}

// 9c. CANCEL ORDER (Allows client to cancel pending order, lifting restrictions)
if ($action === 'cancel-order') {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true) ?? [];
    $cartId = trim($_POST['cart_id'] ?? ($input['cart_id'] ?? ''));
    $clientId = trim($_POST['client_id'] ?? ($input['client_id'] ?? ''));

    if (empty($cartId)) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'Cart ID is required.']);
        exit;
    }

    $stmt = $pdo->prepare("SELECT * FROM cart_order WHERE CART_ID = :cid");
    $stmt->execute(['cid' => $cartId]);
    $order = $stmt->fetch();

    if (!$order) {
        http_response_code(404);
        echo json_encode(['status' => 'error', 'message' => 'Order not found.']);
        exit;
    }

    if ($order['ORDER_STATUS'] !== 'pending') {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Only pending orders can be cancelled.']);
        exit;
    }

       // Only the order's owner may cancel it
    if ($clientId === '' || $order['CLIENT_ID'] !== $clientId) {
        http_response_code(403);
        echo json_encode(['status' => 'error', 'message' => 'You cannot cancel this order.']);
        exit;
    }

    // Remove the order and everything that belongs to it
    try {
        $pdo->beginTransaction();
        $pdo->prepare("DELETE FROM cart_item WHERE CART_ORDER_ID = :cid")->execute(['cid' => $cartId]);
        $pdo->prepare("DELETE FROM modified_product_checkout WHERE CART_ORDER_ID = :cid")->execute(['cid' => $cartId]);
        $pdo->prepare("DELETE FROM cart_order WHERE CART_ID = :cid")->execute(['cid' => $cartId]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Could not cancel the order. Please try again.']);
        exit;
    }

    echo json_encode([
        'status'  => 'success',
        'message' => "Order #$cartId has been successfully cancelled. You can now place new orders.",
        'cartId'  => $cartId
    ]);
    exit;
}

// 10. CLIENT DASHBOARD: GET ORDERS FOR CLIENT
if ($action === 'client-orders') {
    $clientId = $_GET['client_id'] ?? '';
    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    }

    $stmt = $pdo->prepare("SELECT * FROM cart_order WHERE CLIENT_ID = :cid ORDER BY CART_ID DESC");
    $stmt->execute(['cid' => $clientId]);
    $orders = $stmt->fetchAll();

    $results = [];
    foreach ($orders as $order) {
        $cId = $order['CART_ID'];
        
        // Fetch cart items
        $iStmt = $pdo->prepare("
            SELECT ci.*, 
                   cp.PRODUCT_NAME AS comp_name, cp.IMAGE_NAME AS comp_img,
                   sp.PRODUCT_NAME AS sub_name, sp.IMAGE_NAME AS sub_img,
                   aa.BUSINESS_NAME AS partner_business
            FROM cart_item ci
            LEFT JOIN company_product cp ON ci.COMPANY_PRODUCT_ID = cp.COMPANY_PRODUCT_ID
            LEFT JOIN subcompany_product sp ON ci.SUBCOMPANY_PRODUCT_ID = sp.SUBCOMPANY_PRODUCT_ID
            LEFT JOIN administrator_account aa ON sp.ADMINISTRATOR_ID = aa.ADMINISTRATOR_ID
            WHERE ci.CART_ORDER_ID = :cid
        ");
        $iStmt->execute(['cid' => $cId]);
        $items = $iStmt->fetchAll();

        // Fetch modified checkout
        $mStmt = $pdo->prepare("SELECT * FROM modified_product_checkout WHERE CART_ORDER_ID = :cid");
        $mStmt->execute(['cid' => $cId]);
        $modItems = $mStmt->fetchAll();

        // Calculate totals and summary names
        $names = [];
        $itemsTotal = 0;
        foreach ($items as $it) {
            $name = $it['comp_name'] ?: ($it['sub_name'] ?: 'Product Item');
            if (!empty($it['SIZE'])) $name .= ' (' . $it['SIZE'] . ')';
            $names[] = $name;
            $itemsTotal += floatval($it['AMOUNT']);
        }

        foreach ($modItems as $m) {
            $names[] = $m['SERVICE_CATEGORY'];
            $itemsTotal += floatval($m['PRICE']) * intval($m['QUANTITY']);
        }

        $deliveryFee = (strtolower($order['FULFILLMENT_TYPE']) === 'delivery') ? 40.00 : 0.00;
        $totalAmount = $itemsTotal + $deliveryFee;

        $results[] = [
            'orderId'          => $cId,
            'cartId'           => $cId,
            'productCategory'  => $order['PRODUCT_CATEGORY'],
            'productsSummary'  => !empty($names) ? implode(', ', array_unique($names)) : 'Prints & Crafts Order',
            'orderDate'        => $order['ORDER_DATE'],
            'fulfillmentType'  => $order['FULFILLMENT_TYPE'],
            'paymentMethod'    => $order['PAYMENT_METHOD'],
            'paymentStatus'    => $order['PAYMENT_STATUS'],
            'orderStatus'      => $order['ORDER_STATUS'],
            'deliveryStatus'   => $order['DELIVERY_STATUS'] ?: 'Pending dispatch',
            'deliveryFee'      => $deliveryFee,
            'subtotal'         => $itemsTotal,
            'totalAmount'      => $totalAmount,
            'items'            => $items,
            'modifiedItems'    => $modItems
        ];
    }

    echo json_encode($results);
    exit;
}

// 11. CLIENT DASHBOARD: GET LIKED PRODUCTS
if ($action === 'client-liked-products') {
    $clientId = $_GET['client_id'] ?? '';
    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    }

    $stmt = $pdo->prepare("
        SELECT lp.LIKE_ID, lp.COMPANY_PRODUCT_ID, lp.SUBCOMPANY_PRODUCT_ID,
               cp.PRODUCT_NAME AS comp_name, cp.IMAGE_NAME AS comp_img, cp.SHORT_DESCRIPTION AS comp_desc,
               sp.PRODUCT_NAME AS sub_name, sp.IMAGE_NAME AS sub_img, sp.SHORT_DESCRIPTION AS sub_desc,
               aa.BUSINESS_NAME AS partner_business
        FROM like_product lp
        LEFT JOIN company_product cp ON lp.COMPANY_PRODUCT_ID = cp.COMPANY_PRODUCT_ID
        LEFT JOIN subcompany_product sp ON lp.SUBCOMPANY_PRODUCT_ID = sp.SUBCOMPANY_PRODUCT_ID
        LEFT JOIN administrator_account aa ON sp.ADMINISTRATOR_ID = aa.ADMINISTRATOR_ID
        WHERE lp.CLIENT_ID = :cid
        ORDER BY lp.LIKE_ID DESC
    ");
    $stmt->execute(['cid' => $clientId]);
    $rows = $stmt->fetchAll();

    $liked = [];
    foreach ($rows as $r) {
        $isCompany = !empty($r['COMPANY_PRODUCT_ID']);
        $pId = $isCompany ? $r['COMPANY_PRODUCT_ID'] : $r['SUBCOMPANY_PRODUCT_ID'];
        $name = $isCompany ? $r['comp_name'] : $r['sub_name'];
        $desc = $isCompany ? $r['comp_desc'] : $r['sub_desc'];
        $img = $isCompany ? $r['comp_img'] : $r['sub_img'];
        $biz = $isCompany ? 'NNic Prints & Crafts' : ($r['partner_business'] ?: 'Partner Artisan');

        // Fetch lowest price from size stock
        $price = 0;
        if ($isCompany) {
            $sStmt = $pdo->prepare("SELECT MIN(PRICE) FROM company_product_size_stock WHERE COMPANY_PRODUCT_ID = :pid");
            $sStmt->execute(['pid' => $pId]);
            $price = floatval($sStmt->fetchColumn() ?: 0);
        } else {
            $sStmt = $pdo->prepare("SELECT MIN(PRICE) FROM subcompany_product_size_stock WHERE SUBCOMPANY_PRODUCT_ID = :pid");
            $sStmt->execute(['pid' => $pId]);
            $price = floatval($sStmt->fetchColumn() ?: 0);
        }

        $liked[] = [
            'likeId'       => $r['LIKE_ID'],
            'productId'    => $pId,
            'id'           => $pId,
            'name'         => $name,
            'description'  => $desc,
            'imageName'    => $img,
            'price'        => $price,
            'businessName' => $biz,
            'type'         => $isCompany ? 'company' : 'partner'
        ];
    }

    echo json_encode($liked);
    exit;
}

// 12. CLIENT DASHBOARD: GET CLIENT PROFILE
if ($action === 'client-profile') {
    $clientId = $_GET['client_id'] ?? '';
    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    }

    $stmt = $pdo->prepare("SELECT CLIENT_ID, FIRST_NAME, LAST_NAME, EMAIL_ADDRESS, CONTACT_NUMBER, STREET, BARANGAY, CITY, PROVINCE FROM client WHERE CLIENT_ID = :cid LIMIT 1");
    $stmt->execute(['cid' => $clientId]);
    $client = $stmt->fetch();

    if (!$client) {
        http_response_code(404);
        echo json_encode(['status' => 'error', 'message' => 'Client not found.']);
        exit;
    }

    $fullName = trim($client['FIRST_NAME'] . ' ' . $client['LAST_NAME']);
    $addressParts = array_filter([$client['STREET'], $client['BARANGAY'], $client['CITY'], $client['PROVINCE']]);
    $fullAddress = implode(', ', $addressParts);

    echo json_encode([
        'clientId'      => $client['CLIENT_ID'],
        'firstName'     => $client['FIRST_NAME'],
        'lastName'      => $client['LAST_NAME'],
        'fullName'      => $fullName,
        'email'         => $client['EMAIL_ADDRESS'],
        'contactNumber' => $client['CONTACT_NUMBER'],
        'street'        => $client['STREET'],
        'barangay'      => $client['BARANGAY'],
        'city'          => $client['CITY'],
        'province'      => $client['PROVINCE'],
        'address'       => $fullAddress
    ]);
    exit;
}

// 13. CLIENT DASHBOARD: UPDATE CLIENT PROFILE
if ($action === 'client-update-profile') {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true) ?? [];

    $clientId = trim($_POST['client_id'] ?? ($input['client_id'] ?? ''));
    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    }

    $firstName = trim($_POST['first_name'] ?? ($input['first_name'] ?? ''));
    $lastName = trim($_POST['last_name'] ?? ($input['last_name'] ?? ''));
    $email = strtolower(trim($_POST['email'] ?? ($input['email'] ?? '')));
    $contact = trim($_POST['contact_number'] ?? ($input['contact_number'] ?? ''));
    $street = trim($_POST['street'] ?? ($input['street'] ?? ''));
    $barangay = trim($_POST['barangay'] ?? ($input['barangay'] ?? ''));
    $city = trim($_POST['city'] ?? ($input['city'] ?? 'Island Garden City of Samal'));
    $province = trim($_POST['province'] ?? ($input['province'] ?? 'Davao del Norte'));

    $stmt = $pdo->prepare("
        UPDATE client 
        SET FIRST_NAME = :fn, LAST_NAME = :ln, EMAIL_ADDRESS = :em, CONTACT_NUMBER = :ct, STREET = :st, BARANGAY = :bg, CITY = :cy, PROVINCE = :pv
        WHERE CLIENT_ID = :cid
    ");
    $stmt->execute([
        'fn'  => $firstName,
        'ln'  => $lastName,
        'em'  => $email,
        'ct'  => $contact,
        'st'  => $street,
        'bg'  => $barangay,
        'cy'  => $city,
        'pv'  => $province,
        'cid' => $clientId
    ]);

    $fullName = trim("$firstName $lastName");

    echo json_encode([
        'status'        => 'success',
        'message'       => 'Profile updated successfully!',
        'clientId'      => $clientId,
        'fullName'      => $fullName,
        'email'         => $email,
        'contactNumber' => $contact
    ]);
    exit;
}

// 14. CLIENT DASHBOARD: UPDATE PASSWORD
if ($action === 'client-update-password') {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true) ?? [];

    $clientId = trim($_POST['client_id'] ?? ($input['client_id'] ?? ''));
    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    }

    $currentPass = $_POST['current_password'] ?? ($input['current_password'] ?? '');
    $newPass = $_POST['new_password'] ?? ($input['new_password'] ?? '');

    if (empty($newPass)) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'New password cannot be empty.']);
        exit;
    }

    $stmt = $pdo->prepare("SELECT PASSWORD FROM client WHERE CLIENT_ID = :cid LIMIT 1");
    $stmt->execute(['cid' => $clientId]);
    $storedHash = $stmt->fetchColumn();

    if ($storedHash) {
        $isValid = password_verify($currentPass, $storedHash) 
            || ($currentPass === $storedHash)
            || (hash('sha256', $currentPass . "_nnic_salt_2026") === $storedHash);

        if (!$isValid) {
            http_response_code(422);
            echo json_encode(['status' => 'error', 'message' => 'Current password does not match our records.']);
            exit;
        }
    }

    $newHash = password_hash($newPass, PASSWORD_BCRYPT);
    $upStmt = $pdo->prepare("UPDATE client SET PASSWORD = :pw WHERE CLIENT_ID = :cid");
    $upStmt->execute(['pw' => $newHash, 'cid' => $clientId]);

    echo json_encode([
        'status'  => 'success',
        'message' => 'Password updated successfully!'
    ]);
    exit;
}

// 15. CLAUDE AI ASSISTANT (Powered by Anthropic Claude API)
if ($action === 'ai-chat') {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true) ?? [];

    $userMessage = trim($input['message'] ?? ($_POST['message'] ?? ''));
    $clientId = trim($input['client_id'] ?? ($_POST['client_id'] ?? ''));
    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    }

    if ($userMessage === '') {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'Message cannot be empty.']);
        exit;
    }

    // A. Fetch ADMINISTRATOR_ACCOUNT (Information without passwords)
    $adminStmt = $pdo->query("SELECT ADMINISTRATOR_ID, BUSINESS_NAME, ACCOUNT_STATUS FROM administrator_account ORDER BY ADMINISTRATOR_ID ASC");
    $admins = $adminStmt->fetchAll();
    $adminInfoText = "Store and Partner Micro-Enterprise Information:\n";
    foreach ($admins as $ad) {
        $role = ($ad['ADMINISTRATOR_ID'] === 'ADM-001') ? 'Main Business (Official Desk)' : 'Partner Micro-Enterprise';
        $adminInfoText .= "- [{$ad['ADMINISTRATOR_ID']}] {$ad['BUSINESS_NAME']} (Status: {$ad['ACCOUNT_STATUS']}, Role: {$role})\n";
    }

    // B. Fetch COMPANY_PRODUCTS & COMPANY_PRODUCTS_SIZE_STOCKS
    $compStmt = $pdo->query("
        SELECT cp.COMPANY_PRODUCT_ID, cp.PRODUCT_NAME, cp.SHORT_DESCRIPTION,
               css.SIZE, css.PRICE, css.STOCKS
        FROM company_product cp
        LEFT JOIN company_product_size_stock css ON cp.COMPANY_PRODUCT_ID = css.COMPANY_PRODUCT_ID
        WHERE cp.IS_ACTIVE = 1
        ORDER BY cp.PRODUCT_NAME ASC, css.PRICE ASC
    ");
    $compRows = $compStmt->fetchAll();
    $companyProds = [];
    foreach ($compRows as $cr) {
        $pid = $cr['COMPANY_PRODUCT_ID'];
        if (!isset($companyProds[$pid])) {
            $companyProds[$pid] = [
                'name' => $cr['PRODUCT_NAME'],
                'desc' => $cr['SHORT_DESCRIPTION'],
                'sizes' => []
            ];
        }
        if (!empty($cr['SIZE'])) {
            $stockStatus = ($cr['STOCKS'] > 0) ? "Stock: {$cr['STOCKS']}" : "Out of Stock (0)";
            $companyProds[$pid]['sizes'][] = "{$cr['SIZE']} - ₱" . number_format($cr['PRICE'], 2) . " ({$stockStatus})";
        }
    }

    $compText = "Official NNic Prints & Crafts Catalog & Live Stocks:\n";
    foreach ($companyProds as $pid => $p) {
        $sizesStr = !empty($p['sizes']) ? implode('; ', $p['sizes']) : 'Standard size only';
        $compText .= "- [{$pid}] {$p['name']}: {$p['desc']} | Variations & Pricing: [{$sizesStr}]\n";
    }

    // C. Fetch SUBCOMPANY_PRODUCTS & SUBCOMPANY_PRODUCTS_SIZE_STOCKS
    $subStmt = $pdo->query("
        SELECT sp.SUBCOMPANY_PRODUCT_ID, sp.PRODUCT_NAME, sp.SHORT_DESCRIPTION,
               aa.BUSINESS_NAME AS PARTNER_NAME,
               sss.SIZE, sss.PRICE, sss.STOCKS
        FROM subcompany_product sp
        LEFT JOIN subcompany_product_size_stock sss ON sp.SUBCOMPANY_PRODUCT_ID = sss.SUBCOMPANY_PRODUCT_ID
        LEFT JOIN administrator_account aa ON sp.ADMINISTRATOR_ID = aa.ADMINISTRATOR_ID
        WHERE sp.IS_ACTIVE = 1
        ORDER BY aa.BUSINESS_NAME ASC, sp.PRODUCT_NAME ASC, sss.PRICE ASC
    ");
    $subRows = $subStmt->fetchAll();
    $subProds = [];
    foreach ($subRows as $sr) {
        $pid = $sr['SUBCOMPANY_PRODUCT_ID'];
        if (!isset($subProds[$pid])) {
            $subProds[$pid] = [
                'name' => $sr['PRODUCT_NAME'],
                'partner' => $sr['PARTNER_NAME'] ?: 'Partner Artisan',
                'desc' => $sr['SHORT_DESCRIPTION'],
                'sizes' => []
            ];
        }
        if (!empty($sr['SIZE'])) {
            $stockStatus = ($sr['STOCKS'] > 0) ? "Stock: {$sr['STOCKS']}" : "Out of Stock (0)";
            $subProds[$pid]['sizes'][] = "{$sr['SIZE']} - ₱" . number_format($sr['PRICE'], 2) . " ({$stockStatus})";
        }
    }

    $subText = "Partner Micro-Enterprise Handcrafted Goods & Live Stocks:\n";
    foreach ($subProds as $pid => $p) {
        $sizesStr = !empty($p['sizes']) ? implode('; ', $p['sizes']) : 'Standard size only';
        $subText .= "- [{$pid}] {$p['name']} by {$p['partner']}: {$p['desc']} | Variations & Pricing: [{$sizesStr}]\n";
    }

    // D. Fetch User's LIKED_PRODUCTS
    $likeStmt = $pdo->prepare("
        SELECT lp.LIKE_ID, lp.COMPANY_PRODUCT_ID, lp.SUBCOMPANY_PRODUCT_ID,
               cp.PRODUCT_NAME AS comp_name, sp.PRODUCT_NAME AS sub_name,
               aa.BUSINESS_NAME AS partner_name
        FROM like_product lp
        LEFT JOIN company_product cp ON lp.COMPANY_PRODUCT_ID = cp.COMPANY_PRODUCT_ID
        LEFT JOIN subcompany_product sp ON lp.SUBCOMPANY_PRODUCT_ID = sp.SUBCOMPANY_PRODUCT_ID
        LEFT JOIN administrator_account aa ON sp.ADMINISTRATOR_ID = aa.ADMINISTRATOR_ID
        WHERE lp.CLIENT_ID = :cid
    ");
    $likeStmt->execute(['cid' => $clientId]);
    $likeRows = $likeStmt->fetchAll();
    $likedText = "This User's (Client ID: {$clientId}) Liked / Saved Products:\n";
    if (empty($likeRows)) {
        $likedText .= "No products liked yet by this user.\n";
    } else {
        foreach ($likeRows as $lr) {
            $prodName = $lr['comp_name'] ?: ($lr['sub_name'] ?: 'Product');
            $seller = $lr['comp_name'] ? 'NNic Prints & Crafts' : ($lr['partner_name'] ?: 'Partner Artisan');
            $likedText .= "- Favorite: {$prodName} (Sold by {$seller})\n";
        }
    }

    // E. Printing Services & Store Policies
    $servicesText = "Printing Services & Standard Rates:
- Document Printing / Photocopying: Black & White starts at ₱2.00/page; Colored printing ranges ₱4.00 - ₱8.00/page.
- Back-to-Back printing is available for Document Printing and Photocopying.
- Rush Photo ID Packages: Package A (6 pcs 2x2, ₱40), Package B (3 pcs 2x2 + 4 pcs 1x1, ₱40), Package C (2 pcs 2x2 + 8 pcs 1x1, ₱40), Package D (16 pcs 1x1, ₱40), Package E (8 pcs Passport Size, ₱50). Add-ons: Formal attire editing (+₱10/photo), Digital soft copy (+₱10 flat).
- Instax Keepsakes: Mini prints at ₱7.00 each, popular bundle discount of 10 prints for ₱60.00.
- Custom Stickers: Full A4 sheet ₱50.00; Waterproof Photo Top laminate finish add-on is +₱10 (Total ₱60.00).
- Acrylic Keychains: ₱25.00 each.
- Store Location: Prk. 1-B, Brgy. Mambago-B, Island Garden City of Samal (IGACOS), Davao del Norte.
- Fulfillment & Delivery: In-Store Pickup at Mambago-B (Free) or Local Rider Delivery across Samal Island (Babak, Samal, Peñaplata) with a flat ₱40.00 delivery fee.
- Payment Options: GCash (scan QR or send to 0912-345-6789 with screenshot proof) or Cash on pickup/delivery.
- Cart Rules: When customers have a customized printing service in their cart, they cannot order other catalog products simultaneously; they must either complete the customized order or remove it first.";

    // Build Master Claude System Prompt
    $systemPrompt = "You are the intelligent, polite, and helpful AI Knowledge Assistant for NNic Prints & Crafts, powered by Claude AI.
You have direct, real-time access to the store database (products, sizes, live stocks, prices, partner artisans, store details, and the current user's liked products).

Here is the live store database knowledge:
---
{$adminInfoText}

{$compText}

{$subText}

{$likedText}

{$servicesText}
---

Guidelines:
1. Always be polite, friendly, and helpful. Mention Philippine Peso (₱) for all prices.
2. When asked about products, stocks, or pricing, reference the live data accurately.
3. If the user asks about their saved, favorite, or liked items, refer specifically to their liked products listed above.
4. Keep responses concise, clear, and nicely formatted with bullet points where appropriate.
5. Never expose or discuss passwords or sensitive technical database credentials.
6. State proudly that you are powered by Claude AI whenever introduced.";

    // Conversation history
    $history = $input['history'] ?? [];
    $messages = [];
    if (is_array($history)) {
        foreach ($history as $h) {
            if (!empty($h['role']) && !empty($h['content'])) {
                $role = ($h['role'] === 'user') ? 'user' : 'assistant';
                $messages[] = ['role' => $role, 'content' => (string) $h['content']];
            }
        }
    }
    $messages[] = ['role' => 'user', 'content' => $userMessage];

    // Anthropic API Call
    $apiKey = 'helloworld';
    $model = 'claude-opus-5-5';

    $payload = [
        'model'      => $model,
        'max_tokens' => 1024,
        'system'     => $systemPrompt,
        'messages'   => $messages
    ];

    $ch = curl_init('https://api.anthropic.com/v1/messages');
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
    curl_setopt($ch, CURLOPT_TIMEOUT, 30);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'x-api-key: ' . $apiKey,
        'anthropic-version: 2023-06-01',
        'content-type: application/json'
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);

    if ($httpCode === 200 && $response) {
        $data = json_decode($response, true);
        $replyText = '';
        if (!empty($data['content']) && is_array($data['content'])) {
            foreach ($data['content'] as $block) {
                if (($block['type'] ?? '') === 'text') {
                    $replyText .= $block['text'];
                }
            }
        }
        if ($replyText !== '') {
            $chatId = null;
            try {
                $chatId = generateId($pdo, 'ai_chat', 'CHAT_ID', 'AIC');
                $insertStmt = $pdo->prepare("INSERT INTO ai_chat (CHAT_ID, CLIENT_ID, CLIENT_PROMPT, AI_REPLY) VALUES (:chat_id, :client_id, :prompt, :reply)");
                $insertStmt->execute([
                    'chat_id'   => $chatId,
                    'client_id' => $clientId,
                    'prompt'    => $userMessage,
                    'reply'     => $replyText
                ]);
            } catch (Exception $e) {
                error_log("Failed to insert into ai_chat: " . $e->getMessage());
            }

            echo json_encode([
                'status'  => 'success',
                'chat_id' => $chatId,
                'reply'   => $replyText,
                'model'   => $model,
                'source'  => 'claude'
            ]);
            exit;
        }
    }

    // Fallback if network or API error occurs
    $fallbackReply = "Hello! I am your NNic AI Assistant (Powered by Claude AI). I see your inquiry about: \"{$userMessage}\". Our printing services start at ₱2.00/page for B&W and ₱4.00 for colored. Rush ID packages start at ₱40.00. We also offer local delivery across Samal Island for ₱40.00. Please feel free to ask about any specific items or custom specifications!";

    $chatId = null;
    try {
        $chatId = generateId($pdo, 'ai_chat', 'CHAT_ID', 'AIC');
        $insertStmt = $pdo->prepare("INSERT INTO ai_chat (CHAT_ID, CLIENT_ID, CLIENT_PROMPT, AI_REPLY) VALUES (:chat_id, :client_id, :prompt, :reply)");
        $insertStmt->execute([
            'chat_id'   => $chatId,
            'client_id' => $clientId,
            'prompt'    => $userMessage,
            'reply'     => $fallbackReply
        ]);
    } catch (Exception $e) {
        error_log("Failed to insert fallback into ai_chat: " . $e->getMessage());
    }

    echo json_encode([
        'status'  => 'success',
        'chat_id' => $chatId,
        'reply'   => $fallbackReply,
        'model'   => $model,
        'source'  => 'fallback',
        'apiCode' => $httpCode,
        'error'   => $curlError
    ]);
    exit;
}

// 15. AI CHAT HISTORY (Fetch previous conversation logs from AI_CHAT table)
if ($action === 'ai-chat-history') {
    $clientId = trim($_GET['client_id'] ?? ($_POST['client_id'] ?? 'CLT-0001'));
    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    }

    $stmt = $pdo->prepare("SELECT CHAT_ID, CLIENT_ID, CLIENT_PROMPT, AI_REPLY FROM ai_chat WHERE CLIENT_ID = :cid ORDER BY LENGTH(CHAT_ID) ASC, CHAT_ID ASC");
    $stmt->execute(['cid' => $clientId]);
    $chats = $stmt->fetchAll();

    echo json_encode([
        'status'    => 'success',
        'client_id' => $clientId,
        'chats'     => $chats
    ]);
    exit;
}

// 16. AI CLEAR CHAT HISTORY (Clear records for client)
if ($action === 'ai-clear-history') {
    $clientId = trim($_GET['client_id'] ?? ($_POST['client_id'] ?? 'CLT-0001'));
    if (empty($clientId)) {
        $cstmt = $pdo->query("SELECT CLIENT_ID FROM client ORDER BY CLIENT_ID ASC LIMIT 1");
        $clientId = $cstmt->fetchColumn() ?: 'CLT-0001';
    }

    $stmt = $pdo->prepare("DELETE FROM ai_chat WHERE CLIENT_ID = :cid");
    $stmt->execute(['cid' => $clientId]);

    echo json_encode([
        'status'  => 'success',
        'message' => 'AI conversation history cleared.'
    ]);
    exit;
}

// 17. CLIENT AUTH: REGISTER
if ($action === 'client-register') {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true) ?? [];
    
    $firstName = trim($_POST['firstName'] ?? ($input['firstName'] ?? ''));
    $lastName = trim($_POST['lastName'] ?? ($input['lastName'] ?? ''));
    $email = strtolower(trim($_POST['email'] ?? ($input['email'] ?? '')));
    $password = $_POST['password'] ?? ($input['password'] ?? '');
    $contactNumber = trim($_POST['contactNumber'] ?? ($input['contactNumber'] ?? ''));
    $location = trim($_POST['location'] ?? ($input['location'] ?? ''));

    if (empty($firstName) || empty($lastName) || empty($email) || empty($password)) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'All required fields must be filled.']);
        exit;
    }

    // Check email uniqueness
    $chk = $pdo->prepare("SELECT CLIENT_ID FROM client WHERE EMAIL_ADDRESS = :email");
    $chk->execute(['email' => $email]);
    if ($chk->fetch()) {
        http_response_code(409);
        echo json_encode(['status' => 'error', 'message' => 'An account with this email address already exists.']);
        exit;
    }

    $clientId = generateId($pdo, 'client', 'CLIENT_ID', 'CLT');
    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
    $city = !empty($location) ? $location : 'Island Garden City of Samal';
    $province = 'Davao del Norte';

    $stmt = $pdo->prepare("INSERT INTO client (CLIENT_ID, FIRST_NAME, LAST_NAME, CONTACT_NUMBER, EMAIL_ADDRESS, PASSWORD, CITY, PROVINCE) VALUES (:id, :fn, :ln, :cn, :em, :pw, :cy, :pv)");
    $stmt->execute([
        'id' => $clientId,
        'fn' => $firstName,
        'ln' => $lastName,
        'cn' => $contactNumber,
        'em' => $email,
        'pw' => $hashedPassword,
        'cy' => $city,
        'pv' => $province
    ]);

    echo json_encode([
        'status'  => 'success',
        'message' => 'Account created successfully!',
        'client'  => [
            'id'            => $clientId,
            'clientId'      => $clientId,
            'firstName'     => $firstName,
            'lastName'      => $lastName,
            'fullName'      => "$firstName $lastName",
            'name'          => "$firstName $lastName",
            'email'         => $email,
            'contactNumber' => $contactNumber,
            'city'          => $city,
            'province'      => $province,
            'role'          => 'client'
        ]
    ], 201);
    exit;
}

// 18. CLIENT AUTH: LOGIN
if ($action === 'client-login') {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true) ?? [];

    $email = strtolower(trim($_POST['email'] ?? ($input['email'] ?? '')));
    $password = $_POST['password'] ?? ($input['password'] ?? '');

    if (empty($email) || empty($password)) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'Email and password are required.']);
        exit;
    }

    $stmt = $pdo->prepare("SELECT * FROM client WHERE EMAIL_ADDRESS = :em LIMIT 1");
    $stmt->execute(['em' => $email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['PASSWORD'])) {
        http_response_code(401);
        echo json_encode(['status' => 'error', 'message' => 'Invalid email address or password.']);
        exit;
    }

    echo json_encode([
        'status'  => 'success',
        'message' => 'Welcome back, ' . $user['FIRST_NAME'] . '!',
        'client'  => [
            'id'            => $user['CLIENT_ID'],
            'clientId'      => $user['CLIENT_ID'],
            'firstName'     => $user['FIRST_NAME'],
            'lastName'      => $user['LAST_NAME'],
            'fullName'      => $user['FIRST_NAME'] . ' ' . $user['LAST_NAME'],
            'name'          => $user['FIRST_NAME'] . ' ' . $user['LAST_NAME'],
            'email'         => $user['EMAIL_ADDRESS'],
            'contactNumber' => $user['CONTACT_NUMBER'],
            'street'        => $user['STREET'] ?? '',
            'barangay'      => $user['BARANGAY'] ?? '',
            'city'          => $user['CITY'] ?? 'Island Garden City of Samal',
            'province'      => $user['PROVINCE'] ?? 'Davao del Norte',
            'role'          => 'client'
        ]
    ]);
    exit;
}

echo json_encode(['status' => 'ok']);