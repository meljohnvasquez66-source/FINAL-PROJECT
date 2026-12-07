/* ===================================================================
   config.js - Administrator UI Configuration & Constants
   Location: public/administrator-ui/js/config.js
   
   Contains:
     1. Admin roles & session identifiers (Main Admin vs Partner Admin)
     2. Backend communication switch (Mock Mode vs Laravel JSON API)
     3. Route and navigation mapping (Main-only vs Shared pages)
   =================================================================== */

/* ===================== 1. ROLES & AUTHENTICATION CONFIG ===================== */

var MAIN_ADMIN_EMAIL = 'nnicprintsandcraft@gmail.com';
var MAIN_ADMIN_ID    = 'ADM-001';
var PARTNER_DEMO_ID  = 'PTR-001';
var DASHBOARD_URL    = 'pages/shared/dashboard.html';

function getAdministratorIDByEmail(email) {
  return email.trim().toLowerCase() === MAIN_ADMIN_EMAIL ? MAIN_ADMIN_ID : PARTNER_DEMO_ID;
}

function getAdministratorID() {
  try {
    return sessionStorage.getItem('administratorID') || MAIN_ADMIN_ID;
  } catch (e) {
    return MAIN_ADMIN_ID;
  }
}

var ADMIN = getAdministratorID();

function isMainAdmin() {
  return ADMIN === MAIN_ADMIN_ID;
}

var page = document.body.getAttribute('data-page');


/* ===================== 2. BACKEND SWITCH & API CONFIG ===================== */

var BACKEND_ORIGIN = (function () {
  try {
    var loc = window.location;
    // 1. If running under Live Server (port 5500 or any non-backend dev port)
    if (loc.port && loc.port !== '80' && loc.port !== '443' && loc.port !== '8000') {
      return loc.protocol + '//' + loc.hostname + '/FINAL-PROJECT/public';
    }
    // 2. If served via Apache with /FINAL-PROJECT/public/ or similar in path
    var idx = loc.pathname.indexOf('/public/');
    if (idx !== -1) {
      return loc.pathname.substring(0, idx + '/public'.length);
    }
    // 3. If accessed via php artisan serve (port 8000)
    if (loc.port === '8000') {
      return '';
    }
  } catch (e) {}
  return '/FINAL-PROJECT/public';
})();

var USE_MOCK_DATA       = false;
var API_BASE            = BACKEND_ORIGIN + '/api/admin';
var API_TIMEOUT_MS      = 10000;
var MOCK_DELAY_MS       = 600;
var MOCK_SIMULATE_ERROR = false;
var STORAGE_URL         = BACKEND_ORIGIN + '/storage';


/* ===================== 3. NAVIGATION & ROUTE REGISTRY ===================== */

var MAIN_ONLY = ['delivery-riders', 'users', 'partner-accounts'];

var NAV = [
  ['Overview',      [['Dashboard', 'dashboard']]],
  ['Orders',        [['Payment Verification', 'payment-verification'], ['Pending Modified Orders', 'pending-orders'], ['Processing Orders', 'processing-orders'], ['Completed Orders', 'completed-orders']]],
  ['Products',      [['Add Product', 'add-product'], ['My Products and Stocks', 'my-products'], ['Remove Products', 'remove-products'], ['Product Labelling', 'product-labelling']]],
  ['Delivery',      [['Delivery Riders', 'delivery-riders'], ['Rider Availability', 'rider-availability']]],
  ['People',        [['Users', 'users'], ['Partner Accounts', 'partner-accounts']]],
  ['Communication', [['Messages', 'messages']]],
  ['Account',       [['Business Profile', 'business-profile']]]
];

var PARENT = {};

var ROUTES = {
  'dashboard':            '../shared/dashboard.html',
  'payment-verification': '../shared/payment-verification.html',
  'pending-orders':       '../shared/pending-orders.html',
  'processing-orders':    '../shared/processing-orders.html',
  'completed-orders':     '../shared/completed-orders.html',
  'add-product':          '../shared/add-product.html',
  'my-products':          '../shared/my-products.html',
  'remove-products':      '../shared/remove-products.html',
  'product-labelling':    '../shared/product-labelling.html',
  'delivery-riders':      '../main-only/delivery-riders.html',
  'rider-availability':   '../shared/rider-availability.html',
  'users':                '../main-only/users.html',
  'partner-accounts':     '../main-only/partner-accounts.html',
  'messages':             '../shared/messages.html',
  'business-profile':     '../shared/business-profile.html'
};
