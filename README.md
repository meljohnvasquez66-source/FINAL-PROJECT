# NNic Prints & Crafts — Management & E-Commerce Platform

A full-stack printing, crafting, and multi-vendor merchandise e-commerce and store management platform built with **Laravel 12 (REST JSON API)**, **MySQL / MariaDB (`nniccraft_db`)**, and a **Bootstrap 5 Administrator Panel**.

---

## Table of Contents

- [Overview](#overview)
- [Architecture & Tech Stack](#architecture--tech-stack)
- [Directory Structure](#directory-structure)
- [Database Overview (`nniccraft_db`)](#database-overview-nniccraft_db)
- [Administrator & Partner Account Lifecycle](#administrator--partner-account-lifecycle)
- [API Endpoints Reference](#api-endpoints-reference)
- [Installation & Setup](#installation--setup)
- [Default Login Credentials](#default-login-credentials)

---

## Overview

**NNic Prints & Crafts** provides personalized printing (stickers, t-shirts, tarpaulins, photo prints) and hand-crafted merchandise. The application is divided into two primary interfaces:

1. **Client / Customer Storefront** (`public/nnic-prints-and-crafts/`):
   - Browse catalog products, sizes, prices, and stock.
   - Like products and customize printing orders.
   - Customer authentication (Registration & Login).
   - AI Chat support assistant powered by Claude/OpenAI (`ai_chat`).
   - Order submission with payment receipt image uploads.

2. **Administrator & Vendor Portal** (`public/administrator-ui/`):
   - **Main Administrator**: Has full administrative privileges (accepting partner vendors, registering delivery riders, customer management, shopwide reporting).
   - **Partner Administrators**: Sub-company craft & print vendors who can manage their own products, view assigned orders, and track fulfillment.

---

## Architecture & Tech Stack

- **Backend**: [Laravel 12](https://laravel.com/) PHP Framework
- **API Style**: RESTful JSON API (Routes defined in `routes/api.php`)
- **Database**: MySQL / MariaDB (`nniccraft_db`) via Eloquent ORM
- **Frontend**: Vanilla JavaScript (ES6+), Bootstrap 5.3.3, Bootstrap Icons
- **Web Server**: Apache via XAMPP (`htdocs/FINAL-PROJECT`)

---

## Directory Structure

```text
FINAL-PROJECT/
├── app/
│   ├── Http/
│   │   ├── Controllers/
│   │   │   ├── Admin/                # Administrator & Partner backend controllers
│   │   │   │   ├── AuthController.php
│   │   │   │   ├── DashboardController.php
│   │   │   │   ├── PartnerController.php
│   │   │   │   ├── PaymentVerificationController.php
│   │   │   │   ├── PendingOrderController.php
│   │   │   │   ├── ProcessingOrderController.php
│   │   │   │   ├── CompletedOrderController.php
│   │   │   │   ├── ProductController.php
│   │   │   │   ├── RiderController.php
│   │   │   │   ├── UserController.php
│   │   │   │   ├── ProfileController.php
│   │   │   │   └── MessageController.php
│   │   │   └── Client/               # Customer storefront controllers
│   └── Models/                       # Eloquent models matching nniccraft_db tables
├── config/                           # Application configuration
├── database/                         # Database migrations and seeders
├── public/
│   ├── administrator-ui/             # Administrator & Vendor Portal
│   │   ├── login.html                # Admin & Partner Login / Registration screen
│   │   ├── login_bootstrap.html      # Alternate entry point for login
│   │   ├── css/style.css             # Administrator styling
│   │   ├── js/
│   │   │   ├── script.js             # Core portal logic, API communication, & auth
│   │   │   ├── auth.js               # Modular authentication logic
│   │   │   ├── config.js             # Route mapping, roles, backend endpoints
│   │   │   ├── helpers.js            # HTML card/table builders & apiRequest/apiSend
│   │   │   └── sidebar.js            # Role-aware sidebar renderer
│   │   └── pages/
│   │       ├── main-only/            # Restricted to Main Admin (ADM-001)
│   │       │   ├── delivery-riders.html
│   │       │   ├── partner-accounts.html
│   │       │   └── users.html
│   │       └── shared/               # Accessible by Main Admin and Partners
│   │           ├── dashboard.html
│   │           ├── payment-verification.html
│   │           ├── pending-orders.html
│   │           ├── processing-orders.html
│   │           ├── completed-orders.html
│   │           ├── my-products.html
│   │           ├── add-product.html
│   │           ├── product-labelling.html
│   │           ├── remove-products.html
│   │           ├── rider-availability.html
│   │           ├── messages.html
│   │           └── business-profile.html
│   └── nnic-prints-and-crafts/       # Client storefront HTML, CSS & JS
├── routes/
│   ├── api.php                       # JSON API endpoints (/api/admin/* and /api/client/*)
│   └── web.php                       # Web routes
├── storage/
│   ├── nniccraft_db_backup.sql       # Database SQL schema and backup dump
│   └── app/public/                   # Uploaded media (receipts, product images)
└── .env                              # Environment configuration (DB connection)
```

---

## Database Overview (`nniccraft_db`)

The database `nniccraft_db` consists of 14 interconnected tables:

| Table Name | Description | Key Columns |
| :--- | :--- | :--- |
| `administrator_account` | Main administrator and partner accounts | `ADMINISTRATOR_ID`, `BUSINESS_NAME`, `ACCOUNT_STATUS`, `EMAIL_ADDRESS`, `PASSWORD` |
| `client` | Registered customer store accounts | `CLIENT_ID`, `FIRST_NAME`, `LAST_NAME`, `EMAIL_ADDRESS`, `PASSWORD` |
| `client_message` | Chat messages between customers and store admins | `MESSAGE_ID`, `CLIENT_ID`, `ADMINISTRATOR_ID`, `SENDER_TYPE`, `MESSAGE_TEXT` |
| `company_product` | Main store inventory products | `COMPANY_PRODUCT_ID`, `PRODUCT_NAME`, `PRODUCT_LABEL`, `IS_ACTIVE` |
| `company_product_size_stock`| Size variations, pricing, and stock for company items | `SIZE_STOCK_ID`, `COMPANY_PRODUCT_ID`, `SIZE_NAME`, `PRICE`, `STOCK` |
| `subcompany_product` | Partner vendor catalog products | `SUBCOMPANY_PRODUCT_ID`, `ADMINISTRATOR_ID`, `PRODUCT_NAME`, `IS_ACTIVE` |
| `subcompany_product_size_stock` | Variations and inventory for partner items | `SUB_SIZE_STOCK_ID`, `SUBCOMPANY_PRODUCT_ID`, `SIZE_NAME`, `PRICE`, `STOCK` |
| `cart_order` | Customer orders and payment statuses | `CART_ORDER_ID`, `CLIENT_ID`, `ORDER_STATUS`, `PAYMENT_STATUS`, `RECEIPT_IMAGE_NAME` |
| `cart_item` | Line items included within a customer order | `CART_ITEM_ID`, `CART_ORDER_ID`, `SIZE`, `QUANTITY`, `AMOUNT` |
| `modified_product_checkout` | Special customer requests and customizations | `MODIFIED_CHECKOUT_ID`, `CART_ORDER_ID`, `SPECIAL_INSTRUCTIONS` |
| `delivery_rider` | Accredited delivery riders | `DELIVERY_RIDER_ID`, `FULL_NAME`, `CONTACT_NUMBER`, `AVAILABILITY_STATUS` |
| `featured_product` | Highlighted showcase products for homepage | `FEATURED_ID`, `COMPANY_PRODUCT_ID`, `DISPLAY_ORDER` |
| `like_product` | Customer favorites and wishlist tracking | `LIKE_ID`, `CLIENT_ID`, `COMPANY_PRODUCT_ID` |
| `ai_chat` | Customer conversation history with AI shopping assistant | `CHAT_ID`, `CLIENT_ID`, `CLIENT_PROMPT`, `AI_REPLY` |

---

## Administrator & Partner Account Lifecycle

The portal supports a two-tier administrator hierarchy:
1. **Main Administrator** (`ADM-001`, `nnicprintsandcraft@gmail.com`): Master administrator with authority over the entire platform.
2. **Partner Accounts** (`PTR-001`, `PTR-002`, ...): Sub-company partner shops and craft suppliers.

### Account Creation & Approval Workflow:

```text
[ New Partner / Vendor ]
          │
          ▼
1. Visits /public/administrator-ui/login.html
2. Selects "Create account" tab
3. Fills out business info, address, contact, email, and password
          │
          ▼
   POST /api/admin/auth/register
          │
          ├──> Assigns next unique ID (e.g. PTR-007)
          ├──> Hashes password with Bcrypt
          └──> Stores record with ACCOUNT_STATUS = 'pending'
          │
          ▼
4. Partner tries to log in:
   POST /api/admin/auth/login
   └──> Returns HTTP 403: "Your account request is still pending approval by the main administrator."
          │
          ▼
5. Main Admin logs in (ADM-001)
6. Opens "People > Partner Accounts" (partner-accounts.html)
7. Reviews incoming request from GET /api/admin/partners/requests
          │
   ┌──────┴──────┐
   ▼             ▼
[ Accept ]   [ Decline ]
   │             │
   │ PATCH /api/admin/partners/{id}/accept
   │ Sets ACCOUNT_STATUS = 'accepted'
   │             │
   ▼             ▼
8. Partner can now log in:
   POST /api/admin/auth/login
   └──> Returns HTTP 200 with role 'partner' & access to partner screens.
```

---

## API Endpoints Reference

All administrative endpoints are prefixed with `/api/admin` and defined in `routes/api.php`:

### Authentication
- `POST /api/admin/auth/login` — Log in as Main Admin or Partner Admin.
- `POST /api/admin/auth/register` — Submit new partner vendor registration (`ACCOUNT_STATUS: pending`).

### Dashboard & Analytics
- `GET /api/admin/dashboard/stats` — Metrics for orders, pending payments, and partner counts.
- `GET /api/admin/dashboard/completed-orders` — Weekly fulfilled order charts and numbers.
- `GET /api/admin/dashboard/rider-counts` — Status summary of available and active riders.

### Partner Vendor Management (Main Admin Only)
- `GET /api/admin/partners/requests` — List pending partner requests.
- `GET /api/admin/partners/accepted` — List active accepted partners.
- `GET /api/admin/partners/{id}/info` — Detailed vendor address and contact profile.
- `PATCH /api/admin/partners/{id}/accept` — Accept partner account request.
- `PATCH /api/admin/partners/{id}/decline` — Decline partner account request.

### Orders & Payment Verification
- `GET /api/admin/payments/to-verify` — Orders with uploaded payment receipts awaiting verification.
- `PATCH /api/admin/payments/{cartId}/confirm` — Verify and mark order payment as confirmed.
- `GET /api/admin/orders/pending` — Modified orders awaiting processing approval.
- `GET /api/admin/orders/{cartId}/modified-details` — View customer modification specifications.
- `PATCH /api/admin/orders/{cartId}/processing` — Move order to processing stage.
- `GET /api/admin/orders/processing` — In-production orders.
- `PATCH /api/admin/orders/{cartId}/complete` — Complete and finalize order.
- `GET /api/admin/orders/completed` — Order fulfillment archive.

### Products & Inventory
- `GET /api/admin/products` — Retrieve all company products and sizes.
- `POST /api/admin/products` — Create new inventory product.
- `GET /api/admin/products/{id}/sizes` — Fetch sizing options and stocks.
- `POST /api/admin/products/{id}/sizes` — Save/update size stock breakdown.
- `PATCH /api/admin/products/{id}/remove` — Archive or remove a product.
- `GET /api/admin/products/labels` — Fetch active product highlight labels (e.g. "Hot", "Sale").
- `POST /api/admin/products/labels` — Update product labels.

### Delivery & Riders
- `GET /api/admin/riders` — List registered delivery riders.
- `POST /api/admin/riders` — Add a new delivery rider.
- `PATCH /api/admin/riders/{id}/status` — Toggle rider availability (`Available` / `Off duty`).
- `GET /api/admin/riders/availability` — View ready riders and assignable orders.
- `POST /api/admin/riders/assign` — Dispatch an order to a rider.

### Messaging & Users
- `GET /api/admin/messages/conversations` — View customer message threads.
- `GET /api/admin/messages/{id}` — Load message thread conversation.
- `POST /api/admin/messages/{id}/send` — Reply to customer.
- `GET /api/admin/users` — List registered storefront customers.
- `GET /api/admin/users/{id}/orders` — Customer purchase history.

---

## Installation & Setup

### Prerequisites
- [XAMPP](https://www.apachefriends.org/) with **PHP 8.2+** and **MySQL / MariaDB**.
- [Composer](https://getcomposer.org/) installed globally.

### 1. Place in XAMPP Web Root
Ensure the project folder is situated at:
```text
C:\xampp\htdocs\FINAL-PROJECT
```

### 2. Configure Environment (`.env`)
Verify or configure `C:\xampp\htdocs\FINAL-PROJECT\.env`:
```env
APP_NAME=Laravel
APP_ENV=local
APP_KEY=base64:FqnFPcaQXCQH6kYcdF1gJI3mAglkStayF/Hmn0SASoA=
APP_DEBUG=true
APP_URL=http://localhost/FINAL-PROJECT/public

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nniccraft_db
DB_USERNAME=root
DB_PASSWORD=
```

### 3. Database Initialization
1. Start **Apache** and **MySQL** in the XAMPP Control Panel.
2. Open phpMyAdmin (`http://localhost/phpmyadmin`) or MySQL CLI.
3. If `nniccraft_db` is not yet created, create the database:
   ```sql
   CREATE DATABASE nniccraft_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
4. If restoring from backup, import `storage/nniccraft_db_backup.sql`:
   ```bash
   C:\xampp\mysql\bin\mysql.exe -u root nniccraft_db < storage/nniccraft_db_backup.sql
   ```

### 4. Create Storage Symlink (for Images)
Run artisan storage link to serve product and receipt images:
```bash
php artisan storage:link
```

### 5. Accessing the Application
- **Administrator / Vendor Login**:  
  `http://localhost/FINAL-PROJECT/public/administrator-ui/login.html`
- **Customer Storefront**:  
  `http://localhost/FINAL-PROJECT/public/nnic-prints-and-crafts/pages/index.html`

---

## Default Login Credentials

### Main Administrator Account:
- **Email**: `nnicprintsandcraft@gmail.com`
- **Role**: Main Administrator (`ADM-001`)
- **Access**: Unrestricted access to all pages including Partner Accounts, Delivery Riders, and Users.

### Partner Vendor Test Accounts:
- **Kuya Ben Crafts & Woodworks**: `kuyabencrafts@example.ph` (`PTR-001`) — Crafts and gifts
- **Samal Sweets and Delicacies**: `samalsweets@example.ph` (`PTR-002`) — Food and sweets
- **Apex Custom Merch**: `apexmerch@example.ph` (`PTR-003`) — Printing
