/* ===================================================================
   script.js
   One file for the whole site.

     PART 1  Login page          runs only when the page has the #login form
     PART 2  Administrator pages runs only when <body> has data-page="..."

   Shared between both parts (defined in Part 2 below):
     $()  and  MAIN_ADMIN_ID
   Login saves the administrator ID in sessionStorage; Part 2 reads it.
   =================================================================== */

/* ===================================================================
   BACKEND NOTES (TOP)  -  for the next AI: read before creating files
   ===================================================================
   Stack: Laravel 12 (JSON API) + static HTML pages that fetch the data.

   Path of every piece of data:
       getter inside the page's own HTML <script>
         -> route        routes/api.php
         -> controller   app/Http/Controllers/Admin/
         -> model        app/Models/   (ONE model per table)
         -> database table

   MOCK vs REAL: see "BACKEND SWITCH" in Part 2. While USE_MOCK_DATA is true
   the getters answer with fake rows. Set it to false and the SAME getters
   call Laravel through apiGet(). The page code never has to change.

   ANTI-DUPLICATE RULES
   1. Before creating ANY file (route, controller, model, migration), search
      the project for the table, model or endpoint name. If it exists, reuse it.
   2. Each page's script has its own top and bottom comment (endpoints,
      controller, models, tables). The ENDPOINT REGISTRY at the very bottom of
      this file lists every page that is finished.
   3. One endpoint per piece of data. Two pages that need the same data call
      the same endpoint.
   4. When a page is done, ADD it to the registry at the bottom of this file.
   =================================================================== */


/* ===================== PART 1 - LOGIN PAGE ===================== */

/* Role is decided by the email: this one is the main administrator, every other email is a partner. */
var MAIN_ADMIN_ID    = 'ADM-001';
var MAIN_ADMIN_EMAIL = 'nnicprintsandcraft@gmail.com';
var PARTNER_DEMO_ID  = 'PTR-001';                       // demo ID for every partner
var DASHBOARD_URL    = 'pages/shared/dashboard.html';   // path from the login page to the dashboard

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
var API_BASE            = BACKEND_ORIGIN + '/api/admin';     // every admin endpoint starts with this (routes/api.php, prefix 'admin')
var API_TIMEOUT_MS      = 10000;      // real mode: give up after 10 seconds (the page shows "Try again")
var MOCK_DELAY_MS       = 600;         // mock mode: pretend the database is slow so the loading circle shows
var MOCK_SIMULATE_ERROR = false; // mock mode: set true to test the "Could not load / Try again" message
var STORAGE_URL         = BACKEND_ORIGIN + '/storage';

function $(id) { return document.getElementById(id); }

function getAdministratorIDByEmail(email) { // DATABASE: look up the administrator_id for this email
  return email.trim().toLowerCase() === MAIN_ADMIN_EMAIL ? MAIN_ADMIN_ID : PARTNER_DEMO_ID;
}

/* Switches between the "Log in" and "Create account" forms */
function showTab(name) {
  var isLogin = name === 'login';
  var loginEl = $('login');
  var signupEl = $('signup');
  var tabLogin = $('tl');
  var tabSignup = $('ts');
  var msgEl = $('msg');
  if (loginEl) loginEl.classList.toggle('d-none', !isLogin);
  if (signupEl) signupEl.classList.toggle('d-none', isLogin);
  if (tabLogin) tabLogin.classList.toggle('active', isLogin);
  if (tabSignup) tabSignup.classList.toggle('active', !isLogin);
  if (msgEl) msgEl.innerHTML = '';
}

function note(type, text) {
  var msgEl = $('msg');
  if (msgEl) {
    msgEl.innerHTML = '<div class="alert alert-' + type + ' py-2" role="alert">' + text + '</div>';
  }
}

function initLoginPage() {

  /* Tab links and the Show/Hide password buttons */
  document.addEventListener('click', function (e) {
    var tabLink = e.target.closest('[data-tab]');
    if (tabLink) {
      e.preventDefault();
      showTab(tabLink.getAttribute('data-tab'));
      return;
    }
    var showBtn = e.target.closest('[data-show]');
    if (showBtn) {
      var input = $(showBtn.getAttribute('data-show'));
      if (input) {
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        showBtn.textContent = show ? 'Hide' : 'Show';
      }
    }
  });

  /* Log in */
  var loginForm = $('login');
  if (loginForm) {
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      this.classList.add('was-validated');
      if (!this.checkValidity()) return;

      var emailInput = $('le');
      var passwordInput = $('lp');
      if (!emailInput || emailInput.value.indexOf('@') < 0) return;

      var email = emailInput.value.trim();
      var password = passwordInput ? passwordInput.value : '';

      var submitBtn = this.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Logging in...';
      }

      if (USE_MOCK_DATA) {
        try { sessionStorage.setItem('administratorID', getAdministratorIDByEmail(email)); } catch (err) {}
        window.location.href = DASHBOARD_URL;
        return;
      }

      apiSend('POST', '/auth/login', { email: email, password: password })
        .then(function (res) {
          if (res && res.administratorId) {
            sessionStorage.setItem('administratorID', res.administratorId);
            if (res.token) sessionStorage.setItem('authToken', res.token);
            if (res.role) sessionStorage.setItem('administratorRole', res.role);
            if (res.businessName) sessionStorage.setItem('businessName', res.businessName);
            window.location.href = DASHBOARD_URL;
          } else {
            note('danger', 'Login failed: unexpected server response.');
          }
        })
        .catch(function (err) {
          note('danger', err.message || 'Invalid email or password.');
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Log in';
          }
        });
    });
  }

  /* Create account */
  var signupForm = $('signup');
  if (signupForm) {
    var password = $('sw');
    var confirmPassword = $('sx');

    if (confirmPassword && password) {
      confirmPassword.addEventListener('input', function () {
        this.setCustomValidity('');
      });
    }

    signupForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (confirmPassword && password) {
        confirmPassword.setCustomValidity(confirmPassword.value === password.value ? '' : 'mismatch');
      }
      this.classList.add('was-validated');
      if (!this.checkValidity()) return;

      var payload = {
        business_name:  $('sn') ? $('sn').value.trim() : '',
        business_type:  $('st') ? $('st').value.trim() : '',
        street:         $('ss') ? $('ss').value.trim() : '',
        barangay:       $('sb') ? $('sb').value.trim() : '',
        city:           $('sc') ? $('sc').value.trim() : '',
        province:       $('sp') ? $('sp').value.trim() : '',
        landmark:       $('sl') ? $('sl').value.trim() : '',
        contact_number: $('sk') ? $('sk').value.trim() : '',
        email_address:  $('se') ? $('se').value.trim() : '',
        password:       password ? password.value : ''
      };

      var self = this;
      var submitBtn = self.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Submitting...';
      }

      if (USE_MOCK_DATA) {
        self.reset();
        self.classList.remove('was-validated');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Create account';
        }
        showTab('login');
        note('success', 'Account request sent. You can log in once the main administrator accepts it.');
        return;
      }

      apiSend('POST', '/auth/register', payload)
        .then(function (res) {
          self.reset();
          self.classList.remove('was-validated');
          showTab('login');
          note('success', (res && res.message) || 'Account request sent. You can log in once the main administrator accepts it.');
        })
        .catch(function (err) {
          note('danger', err.message || 'Failed to submit account request.');
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create account';
          }
        });
    });
  }
}

if ($('login') && $('signup')) initLoginPage(); // only on the login page


/* ===================================================================
   PART 2 - ADMINISTRATOR PAGES
   Shared logic for every administrator page. Runs only when <body> has
   a data-page="..." attribute (the login page has none, so it skips this).

   Page data comes from getter functions written inside each HTML file
   (the DATABASE spots). Functions this file expects to exist:

   Take the logged-in administrator ID:
     getDashboardStats, getRiderCounts   (return a Promise: dashboard),
     getCompletedOrdersByWeek(adminID, weekStart)   (returns a Promise: dashboard),
     getPaymentsToVerify(adminID), confirmPayment(cartId)   (return a Promise: payment-verification),
     getPendingOrders(adminID), markOrderProcessing(cartId)   (return a Promise: pending-orders),
     getModifiedOrderDetails(cartId)   (Promise: pending-orders, used by features/modified-order-details.js),
     getProcessingOrders,
     getCompletedOrders, getProducts, getShopProducts, getProductLabels,
     getRiders, getRiderAvailabilityList, getOrdersToDeliver, getUsers,
     getBusinessProfile
   Take no argument:
     getPartnerRequests, getAcceptedPartners
   Take a user ID:
     getUserOrders

   File layout:
     1. Config   (role, navigation, routes)
     2. Helpers  (small HTML builders: badges, tables, cards, forms)
     3. Pages    (what each page shows)
     4. Sidebar
     5. Button actions (front-end only; add your save calls here)
     6. Start
   =================================================================== */


/* ===================== 1. CONFIG ===================== */

/* ---- Role: decided by the logged-in administrator ID ---- */
var MAIN_ADMIN_ID = 'ADM-001';

function getAdministratorID() { // DATABASE: administrator_id of the logged-in account
  try { return sessionStorage.getItem('administratorID') || MAIN_ADMIN_ID; }
  catch (e) { return MAIN_ADMIN_ID; }
}

var ADMIN = getAdministratorID();

function isMainAdmin() { return ADMIN === MAIN_ADMIN_ID; }

var page = document.body.getAttribute('data-page');

/* ---- Role: decided by the logged-in administrator ID ---- */

/* Escapes text before it goes inside an HTML attribute or text spot */
function esc(value) {
  var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return map[c]; });
}

/* ---- Money: 1200 -> '₱1,200.00' ---- */
function peso(amount) {
  return '₱' + Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/* ---- Date helpers. Dates travel as text: MM/DD/YYYY (example 06/24/2000) ---- */
var DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseMDY(text) {                      // '06/24/2000' -> Date
  var p = String(text).split('/');
  return new Date(Number(p[2]), Number(p[0]) - 1, Number(p[1]));
}

function formatMDY(date) {                     // Date -> '06/24/2000' (always zero-padded)
  function two(n) { return n < 10 ? '0' + n : String(n); }
  return two(date.getMonth() + 1) + '/' + two(date.getDate()) + '/' + date.getFullYear();
}

function dayName(text) {                       // '06/24/2000' -> 'Sat' (the exact weekday of that date)
  return DAY_NAMES[parseMDY(text).getDay()];
}

function addDays(date, n) {                    // new Date n days later (n can be negative)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

function startOfWeek(date) {                   // the Monday of that date's week
  return addDays(date, -((date.getDay() + 6) % 7));
}

/* ---- Talking to Laravel (real mode) and pretending to (mock mode) ---- */
/* Send one request and return the JSON answer as a Promise. Rejects on error or timeout.
   method: 'GET' | 'PATCH' | 'POST' | 'DELETE'.  body: an object sent as JSON (leave out for GET). */
function apiRequest(method, url, body) {
  var headers = { 'Accept': 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  try {
    var token = sessionStorage.getItem('authToken'); // TODO: the login page must save the Sanctum token here
    if (token) headers['Authorization'] = 'Bearer ' + token;
    var adminId = sessionStorage.getItem('administratorID') || (typeof ADMIN !== 'undefined' ? ADMIN : 'ADM-001');
    if (adminId) headers['X-Administrator-Id'] = adminId;
  } catch (e) {}
  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, API_TIMEOUT_MS);
  return fetch(url, {
    method: method,
    headers: headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: controller.signal
  })
    .then(function (res) {
      if (res.status === 204) return null;
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok) {
          var errorMsg = (data && data.message)
            || (data && data.errors && Object.values(data.errors).flat().join(' '))
            || ('HTTP ' + res.status);
          var err = new Error(errorMsg);
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    })
    .finally(function () { clearTimeout(timer); });
}

/* Read data:   apiGet('/dashboard/stats')  or  apiGet('/something', { week_start: '06/24/2000' }) */
function apiGet(path, params) {
  return apiRequest('GET', API_BASE + path + (params ? '?' + new URLSearchParams(params).toString() : ''));
}

/* Change data: apiSend('PATCH', '/payments/NN-003/confirm')  or  apiSend('POST', '/something', { ... }) */
function apiSend(method, path, body) {
  return apiRequest(method, API_BASE + path, body || {});
}

/* Mock mode: answer with `data` after a short delay (or fail, to test the error message) */
function mockResponse(data) {
  return new Promise(function (resolve, reject) {
    setTimeout(function () {
      if (MOCK_SIMULATE_ERROR) reject(new Error('Simulated error')); else resolve(data);
    }, MOCK_DELAY_MS);
  });
}

/* ---- Loading circle and "Try again" message (used by any page that loads data) ---- */
function spinner(text) {
  return `<div class="text-center text-secondary py-4"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div>${text ? `<div class="small mt-2">${text}</div>` : ''}</div>`;
}

function loadError(action, text) { // action = data-act name of the retry handler in ACTIONS
  return `<div class="text-center py-4"><p class="text-secondary small mb-2">${text || 'Could not load this data.'}</p>${button('Try again', action, 'outline-primary')}</div>`;
}

/* ---- Badges ---- */
function badge(text, cls) { return `<span class="badge ${cls}">${text}</span>`; }

function paymentBadge(paid) {
  return paid
    ? badge('Paid', 'text-bg-primary')
    : badge('Unpaid', 'bg-white text-primary border border-primary');
}

function riderBadge(status) {
  var cls = status === 'Available' ? 'text-bg-primary' : status === 'On delivery' ? BLUE : GREY;
  return badge(status, cls);
}

/* CART_ORDER.ORDER_STATUS ('pending' | 'processing' | 'completed') -> badge with a capital first letter */
function orderStatusBadge(status) {
  var text = String(status || '');
  var cls = text === 'processing' ? BLUE : GREY;
  return badge(esc(text.charAt(0).toUpperCase() + text.slice(1)), cls);
}

/* ---- Table pieces ---- */
/* First cell is bold, the rest are normal */
function cells(values) {
  return values.map(function (v, i) {
    return i ? `<td>${v}</td>` : `<td class="fw-semibold">${v}</td>`;
  }).join('');
}

/* One <tr> per item; fn(item, index) returns that row's cells */
function tableRows(list, fn, rowClass) {
  return list.map(function (item, i) {
    return `<tr${rowClass ? ` class="${rowClass}"` : ''}>${fn(item, i)}</tr>`;
  }).join('');
}

function tableHtml(headers, body) {
  var ths = headers.map(function (h) { return `<th>${h}</th>`; }).join('');
  return `<div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light"><tr>${ths}</tr></thead><tbody>${body}</tbody></table></div>`;
}

/* ---- Cards ---- */
function card(title, inner) {
  return `<div class="card mb-3 overflow-hidden"><div class="card-header bg-body fw-semibold">${title}</div>${inner}</div>`;
}

function tableCard(headers, body) {
  return `<div class="card mb-3 overflow-hidden">${tableHtml(headers, body)}</div>`;
}

/* ---- Page header (title, subtitle, optional right-side content) ---- */
function pageHeader(title, subtitle, right) {
  return `<div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">`
    + `<div><h1 class="h3 mb-1">${title}</h1><p class="text-secondary mb-0">${subtitle}</p></div>`
    + (right || '')
    + `</div>`;
}

/* ---- Form field and buttons ---- */
function field(id, label, attrs, colClass) {
  return `<div class="${colClass || 'col-md-6'}"><label class="form-label" for="${id}">${label}</label><input id="${id}" class="form-control" ${attrs}></div>`;
}

function button(text, action, variant, extraAttrs) {
  return `<button class="btn btn-${variant || 'outline-primary'} btn-sm"${action ? ` data-act="${action}"` : ''}${extraAttrs ? ' ' + extraAttrs : ''}>${text}</button>`;
}

function searchBox(placeholder) {
  return `<input id="q" type="search" aria-label="Search" class="form-control form-control-sm" placeholder="${placeholder}" style="width:230px">`;
}

/* ---- Layout for the Processing order page (Pending Modified Orders has its own loader, section 3d) ---- */
function orderPage(title, subtitle, list, status, statusClass, actionLabel, action) {
  var body = tableRows(list, function (x) {
    return cells([x[0], x[1], x[2], x[3], paymentBadge(x[4]), badge(status, statusClass)])
      + `<td>${button(actionLabel, action, 'primary')}</td>`;
  });
  return pageHeader(title, subtitle)
    + tableCard(['Order ID', 'Customer Name', 'Product', 'Order Date', 'Payment', 'Status', 'Action'], body);
}


/* ===================== 3. PAGES ===================== */

var PAGES = {

  'dashboard': function () {
    /* Only the frame is drawn here. Each section shows a loading circle, then
       fills itself when its getter (inside dashboard.html) answers.
       See section 3b (initDashboard). */
    var weekTitle = `<div class="d-flex justify-content-between align-items-center flex-wrap gap-2">`
      + `<span>Completed orders · <span id="wkTitle">this week</span></span>`
      + `<div class="d-flex align-items-center gap-1">`
      + `<span id="wkRange" class="text-secondary small fw-normal me-1"></span>`
      + button('←', 'wk-prev', 'outline-secondary', 'aria-label="Previous week"')
      + button('This week', 'wk-now', 'outline-primary', 'id="wkNow"')
      + button('→', 'wk-next', 'outline-secondary', 'id="wkNext" aria-label="Next week"')
      + `</div></div>`;

    return pageHeader('Dashboard', 'Overview of your business.')
      + `<div class="row g-3 mb-3" id="dStats"></div>`
      + card(weekTitle, `<div class="card-body" id="dWeek"></div>`)
      + card('Rider availability', `<div class="card-body" id="dRiders"></div>`);
  },

  'payment-verification': function () {
    /* Only the frame is drawn here; the table fills in loadPaymentVerification() (section 3c). */
    return pageHeader('Payment Verification', 'Review uploaded receipts and confirm payments.')
      + `<div id="pvList"></div>` + MSG;
  },

  'pending-orders': function () {
    /* Only the frame is drawn here; the table fills in loadPendingOrders() (section 3d). */
    return pageHeader('Pending Modified Orders', 'Review newly placed orders awaiting processing.')
      + `<div id="poList"></div>` + MSG;
  },

  'processing-orders': function () {
    return pageHeader('Processing Orders', 'Track and fulfill orders currently in production or delivery.')
      + `<div id="procList"></div>` + MSG;
  },

  'completed-orders': function () {
    return pageHeader('Completed Orders', 'History and archive of fulfilled customer orders.',
        `<div class="d-flex gap-1">${searchBox('Search completed orders...')}</div>`)
      + `<div id="compList"></div>` + MSG;
  },

  'add-product': function () {
    var sizeRowInitial = `<tr class="sz-row">`
      + `<td><input type="text" class="form-control form-control-sm add-sz-name" placeholder="e.g. Small, A4, 11 oz" required></td>`
      + `<td><div class="input-group input-group-sm"><span class="input-group-text">₱</span>`
      + `<input type="number" class="form-control add-sz-price" step="0.01" min="0" placeholder="0.00" required></div></td>`
      + `<td><input type="number" class="form-control form-control-sm add-sz-stock" min="0" placeholder="0" required></td>`
      + `<td class="text-center"><button type="button" class="btn btn-sm btn-outline-danger" onclick="removeAddSizeRow(this)" title="Remove size">×</button></td>`
      + `</tr>`;

    return pageHeader('Add Product', 'Create new items and define multiple sizes, prices, and stock counts.')
      + `<div class="card mb-3"><div class="card-header bg-body fw-semibold">1. Product Information</div><div class="card-body">`
      + `<div class="row g-3">`
      + field('ap-img', 'Product image', 'type="file" accept="image/*"', 'col-12')
      + field('ap-name', 'Product name', 'placeholder="Enter product name" required')
      + field('ap-desc', 'Short description', 'placeholder="Enter short description" required')
      + `<div class="col-md-6"><label class="form-label" for="ap-label">Product Label (Optional)</label>`
      + `<select id="ap-label" class="form-select"><option value="">None</option><option value="Hot">Hot</option><option value="Best Seller">Best Seller</option>option value="Discounted">Discounted</option></select></div>`
      + `</div></div></div>`
      + `<div class="card mb-3"><div class="card-header bg-body fw-semibold d-flex justify-content-between align-items-center">`
      + `<span>2. Sizes, Prices &amp; Inventory</span>`
      + `<button type="button" class="btn btn-sm btn-outline-primary" data-act="add-product-size-row">+ Add Size</button>`
      + `</div><div class="card-body p-0">`
      + `<div class="table-responsive"><table class="table table-sm align-middle mb-0" id="addSizesTable">`
      + `<thead class="table-light"><tr><th style="width:40%">Size / Variation</th><th style="width:30%">Price (₱)</th><th style="width:20%">Stock</th><th style="width:10%" class="text-center">Remove</th></tr></thead>`
      + `<tbody>${sizeRowInitial}</tbody>`
      + `</table></div></div></div>`
      + `<div class="mb-3">${button('+ Publish Product', 'submit-add-product', 'primary')}`
      + MSG + `</div>`;
  },

  'my-products': function () {
    return pageHeader('My Products and Stocks', 'Edit product details and update stock for each size.')
      + `<div id="mpList"></div>` + MSG;
  },

  'remove-products': function () {
    return pageHeader('Remove Products', 'Remove products completely from the store catalog.')
      + `<div id="rpList"></div>` + MSG;
  },

  'product-labelling': function () {
    return pageHeader('Product Labelling', 'Set hot, new, discounted or other labels, and toggle visibility.')
      + `<div id="plList"></div>` + MSG;
  },

  'delivery-riders': function () {
    return pageHeader('Delivery Riders', 'Rider profiles shared by every business.', button('+ Add Rider', 'open-add-rider-modal', 'primary'))
      + `<div id="drList"></div>` + MSG;
  },

  'rider-availability': function () {
    return pageHeader('Rider Availability', 'See who is free and assign delivery orders.')
      + `<div id="raRiders"></div>`
      + `<div id="raOrders"></div>`
      + MSG;
  },

  'users': function () {
    return pageHeader('Users', 'Manage and view registered customer accounts.', searchBox('Search ID, name or email...'))
      + `<div id="usersList"></div>` + MSG;
  },

  'partner-accounts': function () {
    return pageHeader('Partner Accounts', 'Accept or decline partner business sign-ups.')
      + `<div id="paRequests"></div>`
      + `<div id="paAccepted"></div>`
      + '<div id="pi"></div>'
      + MSG;
  },

  'messages': function () {
    return `<div id="messengerContainer"></div>` + MSG;
  },

  'business-profile': function () {
    return pageHeader('Business Profile', 'Registered administrator business details.')
      + `<div id="bpContainer"></div>` + MSG;
  }
};


/* ===================== 3b. DASHBOARD LOADERS =====================
   Getters used here live in dashboard.html (see its top notes):
     getDashboardStats, getCompletedOrdersByWeek, getRiderCounts */

var dash = { weekOffset: 0, weekReq: 0 }; // weekOffset: 0 = this week, -1 = last week, -2 = two weeks ago ...

function dashWeekTitle() {
  var n = -dash.weekOffset;
  return n === 0 ? 'this week' : n === 1 ? 'last week' : n + ' weeks ago';
}

function dashLoadingCard(text) {
  return `<div class="col-12"><div class="card"><div class="card-body">${spinner(text)}</div></div></div>`;
}

/* The four number cards */
function loadDashboardStats() {
  $('dStats').innerHTML = dashLoadingCard('Loading numbers...');
  getDashboardStats(ADMIN).then(function (s) {
    var stats = [
      ['Payments to verify', s.paymentsToVerify],
      ['Pending Modified Orders', s.pendingModified],
      ['Out for Delivery', s.outForDelivery],
      isMainAdmin() ? ['Partner requests', s.partnerRequests] : ['Low stock items', s.lowStock]
    ];
    $('dStats').innerHTML = stats.map(function (x) {
      return `<div class="col-6 col-lg-3"><div class="card h-100"><div class="card-body"><div class="text-secondary small">${x[0]}</div><div class="fs-2 fw-semibold text-primary">${x[1]}</div></div></div></div>`;
    }).join('');
  }).catch(function () {
    $('dStats').innerHTML = `<div class="col-12"><div class="card"><div class="card-body">${loadError('dash-retry-stats', 'Could not load the numbers.')}</div></div></div>`;
  });
}

/* The bar chart for one Monday-to-Sunday week (dash.weekOffset picks which week) */
function loadDashboardWeek() {
  var thisRequest = ++dash.weekReq;
  var monday = addDays(startOfWeek(new Date()), dash.weekOffset * 7);
  var days = [];                                   // the 7 dates of the week, 'MM/DD/YYYY'
  for (var i = 0; i < 7; i++) days.push(formatMDY(addDays(monday, i)));

  $('wkTitle').textContent = dashWeekTitle();
  $('wkRange').textContent = days[0] + ' – ' + days[6];
  $('wkNext').disabled = dash.weekOffset >= 0;     // can't go past the current week
  $('wkNow').classList.toggle('d-none', dash.weekOffset === 0);
  $('dWeek').innerHTML = spinner('Loading completed orders...');

  getCompletedOrdersByWeek(ADMIN, days[0]).then(function (rows) {
    if (thisRequest !== dash.weekReq) return;      // an older click answered late: ignore it

    var counts = {};                               // 'MM/DD/YYYY' -> number of completed orders
    rows.forEach(function (r) { counts[formatMDY(parseMDY(r.date))] = r.count; });
    var week = days.map(function (date) {
      return { date: date, day: dayName(date), count: counts[date] || 0 }; // days with no orders show 0
    });
    var max = Math.max.apply(null, week.map(function (d) { return d.count; }));

    function bar(d) {
      var height = max ? Math.round(d.count / max * 100) : 0;
      return `<div class="col bg-primary rounded-top position-relative" style="height:${height}%;min-width:0"><span class="position-absolute bottom-100 start-0 end-0 text-center fw-semibold small pb-1">${d.count}</span></div>`;
    }
    function barLabel(d) {                         // weekday on top, date below it (breaks after "06/24/" on phones)
      return `<div class="col text-center lh-sm" style="min-width:0"><span class="d-block">${d.day}</span>`
        + `<span class="d-block" style="font-size:clamp(.55rem,1.6vw,.75rem)">${d.date.slice(0, 6)}<wbr>${d.date.slice(6)}</span></div>`;
    }

    $('dWeek').innerHTML = `<div class="d-flex align-items-end gap-1 gap-sm-3 px-1 pt-4" style="height:170px">${week.map(bar).join('')}</div>`
      + `<div class="d-flex gap-1 gap-sm-3 px-1 pt-2 text-secondary small">${week.map(barLabel).join('')}</div>`;
  }).catch(function () {
    if (thisRequest !== dash.weekReq) return;
    $('dWeek').innerHTML = loadError('dash-retry-week', 'Could not load completed orders.');
  });
}

/* The rider availability bar */
function loadDashboardRiders() {
  $('dRiders').innerHTML = spinner('Loading riders...');
  getRiderCounts(ADMIN).then(function (riders) {
    var total = riders.available + riders.onDelivery + riders.offDuty;
    if (!total) { $('dRiders').innerHTML = '<p class="text-secondary mb-0">No riders yet.</p>'; return; }

    function segment(n, cls) {
      return `<div class="progress" style="width:${n / total * 100}%"><div class="progress-bar ${cls}"></div></div>`;
    }
    function legend(cls, text) {
      return `<span><span class="d-inline-block rounded-circle border ${cls} me-1" style="width:.65rem;height:.65rem"></span>${text}</span>`;
    }

    $('dRiders').innerHTML = `<div class="progress-stacked">${segment(riders.available, '')}${segment(riders.onDelivery, 'bg-secondary opacity-50')}${segment(riders.offDuty, 'bg-secondary-subtle')}</div>`
      + `<p class="text-secondary small mt-2 mb-0 d-flex flex-wrap gap-3">`
      + legend('bg-primary', 'Available ' + riders.available)
      + legend('bg-secondary opacity-50', 'On delivery ' + riders.onDelivery)
      + legend('bg-secondary-subtle', 'Off duty ' + riders.offDuty)
      + `</p>`;
  }).catch(function () {
    $('dRiders').innerHTML = loadError('dash-retry-riders', 'Could not load rider availability.');
  });
}

function initDashboard() {
  dash.weekOffset = 0;
  loadDashboardStats();
  loadDashboardWeek();
  loadDashboardRiders();
}

/* Runs right after a page's HTML is drawn (for pages that load data) */
function loadMessages() {
  if (typeof initMessenger === 'function') {
    initMessenger();
  }
}

var AFTER_RENDER = { 
  'dashboard':            initDashboard, 
  'payment-verification': loadPaymentVerification, 
  'pending-orders':       loadPendingOrders,
  'processing-orders':    loadProcessingOrders,
  'completed-orders':     loadCompletedOrders,
  'my-products':          loadMyProducts,
  'remove-products':      loadRemoveProducts,
  'product-labelling':    loadProductLabelling,
  'delivery-riders':      loadDeliveryRiders,
  'rider-availability':   loadRiderAvailability,
  'users':                loadUsers,
  'partner-accounts':     loadPartnerAccounts,
  'messages':             loadMessages,
  'business-profile':     loadBusinessProfile
};


/* ===================== 3c. PAYMENT VERIFICATION LOADERS =====================
   Getters used here live in payment-verification.html (see its top notes):
     getPaymentsToVerify(adminID), confirmPayment(cartId) */

function receiptUrl(imageName) { // file name from CART_ORDER.RECEIPT_IMAGE_NAME -> address of the image
  return STORAGE_URL + '/receipt-images/' + encodeURIComponent(imageName);
}

function pvCard(inner) { return `<div class="card mb-3"><div class="card-body">${inner}</div></div>`; }

function loadPaymentVerification() {
  $('pvList').innerHTML = pvCard(spinner('Loading payments...'));
  getPaymentsToVerify(ADMIN).then(function (list) {
    if (!list.length) {
      $('pvList').innerHTML = pvCard('<p class="text-secondary text-center mb-0">No payments are waiting to be verified.</p>');
      return;
    }
    var body = tableRows(list, function (x) {
      var receipt = x.receiptImageName
        ? button('View Receipt', 'receipt', 'outline-primary', `data-img="${esc(receiptUrl(x.receiptImageName))}" data-name="${esc(x.receiptImageName)}"`)
        : `<span class="text-secondary small">No receipt uploaded</span>`;
      return cells(['#' + esc(x.orderId), esc(x.customerName), peso(x.amount)])
        + `<td>${receipt}</td>`
        + `<td>${button('Confirm Payment', 'confirm', 'primary', `data-id="${esc(x.orderId)}"`)}</td>`;
    });
    $('pvList').innerHTML = tableCard(['Order ID', 'Customer', 'Amount', 'Receipt', 'Action'], body);
  }).catch(function () {
    $('pvList').innerHTML = pvCard(loadError('pv-retry', 'Could not load the payments.'));
  });
}

/* "View Receipt": opens (or closes) a row with the image right under the order */
function toggleReceipt(el) {
  var row = el.closest('tr');
  var open = row.nextElementSibling;
  if (open && open.classList.contains('receipt-row')) {
    open.remove();
    el.textContent = 'View Receipt';
    return;
  }
  var cell = document.createElement('td');
  cell.colSpan = 5;
  cell.className = 'text-center bg-body-tertiary';
  var img = document.createElement('img');
  img.src = el.getAttribute('data-img');
  img.alt = 'Receipt ' + el.getAttribute('data-name');
  img.className = 'img-fluid rounded border';
  img.style.maxHeight = '420px';
  img.addEventListener('error', function () {      // file missing in storage/app/public/receipt-images
    cell.textContent = 'Receipt image not found: ' + el.getAttribute('data-name');
    cell.classList.add('text-secondary', 'small');
  });
  cell.appendChild(img);
  var preview = document.createElement('tr');
  preview.className = 'receipt-row';
  preview.appendChild(cell);
  row.parentNode.insertBefore(preview, row.nextSibling);
  el.textContent = 'Hide Receipt';
}

/* "Confirm Payment": PAYMENT_STATUS 'unpaid' -> 'paid', then the button turns into a Paid badge */
function confirmPaymentClick(el) {
  var cartId = el.getAttribute('data-id');
  var cell = el.parentNode;
  el.disabled = true;
  el.textContent = 'Confirming...';
  confirmPayment(cartId).then(function () {
    var row = cell.closest('tr');
    var preview = row.nextElementSibling;
    if (preview && preview.classList.contains('receipt-row')) preview.remove();
    cell.innerHTML = paymentBadge(true);
    setMsg('Payment confirmed for order #' + cartId + '.');
  }).catch(function () {
    el.disabled = false;
    el.textContent = 'Confirm Payment';
    setMsg('Could not confirm the payment. Please try again.');
  });
}


/* ===================== 3d. PENDING MODIFIED ORDERS LOADERS =====================
   Getters used here live in pending-orders.html (see its top notes):
     getPendingOrders(adminID), markOrderProcessing(cartId)
   "View Details" (getModifiedOrderDetails) lives in features/modified-order-details.js */

function poCard(inner) { return `<div class="card mb-3"><div class="card-body">${inner}</div></div>`; }

function pendingEmpty() {
  $('poList').innerHTML = poCard('<p class="text-secondary text-center mb-0">No pending modified orders right now.</p>');
}

function loadPendingOrders() {
  $('poList').innerHTML = poCard(spinner('Loading orders...'));
  getPendingOrders(ADMIN).then(function (list) {
    if (!list.length) { pendingEmpty(); return; }
    var body = tableRows(list, function (x) {
      var id = `data-id="${esc(x.orderId)}"`;
      return cells(['#' + esc(x.orderId), esc(x.customerName), esc(x.product) || '—', esc(x.orderDate),
                    paymentBadge(x.paymentStatus === 'paid'), orderStatusBadge(x.orderStatus)])
        + `<td>${button('View Details', 'order-details', 'outline-primary', id)}</td>`
        + `<td>${button('Mark as Processing', 'po-move', 'primary', id)}</td>`;
    }, 'order-row');
    $('poList').innerHTML = tableCard(['Order ID', 'Customer Name', 'Product', 'Order Date', 'Payment', 'Status', 'Details', 'Action'], body);
  }).catch(function () {
    $('poList').innerHTML = poCard(loadError('po-retry', 'Could not load the pending orders.'));
  });
}

/* "Mark as Processing": ORDER_STATUS 'pending' -> 'processing'. Loading circle first, then the row disappears. */
function markProcessingClick(el) {
  var cartId = el.getAttribute('data-id');
  var cell = el.parentNode;
  var row = cell.closest('tr');
  cell.innerHTML = `<div class="d-flex align-items-center gap-2 text-secondary small">`
    + `<div class="spinner-border spinner-border-sm text-primary" role="status"><span class="visually-hidden">Loading...</span></div>Updating...</div>`;
  markOrderProcessing(cartId).then(function () {
    var next = row.nextElementSibling;
    if (next && next.classList.contains('details-row')) next.remove();   // close its opened details too
    row.remove();
    if (!document.querySelector('#poList tr.order-row')) pendingEmpty(); // that was the last one
    setMsg('Order #' + cartId + ' moved to Processing.');
  }).catch(function () {
    cell.innerHTML = button('Mark as Processing', 'po-move', 'primary', `data-id="${esc(cartId)}"`);
    setMsg('Could not update order #' + cartId + '. Please try again.');
  });
}


/* ===================== 3e. PROCESSING ORDERS LOADERS ===================== */

function procCard(inner) { return `<div class="card mb-3"><div class="card-body">${inner}</div></div>`; }

function processingEmpty() {
  var procList = $('procList');
  if (procList) {
    procList.innerHTML = procCard('<p class="text-secondary text-center mb-0">No orders are currently out for delivery or processing.</p>');
  }
}

function loadProcessingOrders() {
  var procList = $('procList');
  if (!procList) return;
  procList.innerHTML = procCard(spinner('Loading processing orders...'));

  getProcessingOrders(ADMIN).then(function (list) {
    if (!list || !list.length) { processingEmpty(); return; }
    var body = tableRows(list, function (x) {
      var orderId = x.orderId || x[0];
      var customer = x.customerName || x[1];
      var product = x.product || x[2];
      var orderDate = x.orderDate || x[3];
      var isPaid = (x.paymentStatus === 'paid' || x[4] === 1 || x[4] === true || x[4] === 'paid');
      var deliveryStatus = x.deliveryStatus || x[5] || 'out for delivery';
      var id = `data-id="${esc(orderId)}"`;

      return cells(['#' + esc(orderId).replace(/^#/, ''), esc(customer), esc(product), esc(orderDate),
                    paymentBadge(isPaid), badge(esc(deliveryStatus), BLUE)])
        + `<td>${button('Mark as Complete', 'mark-complete', 'primary', id)}</td>`;
    }, 'order-row');
    procList.innerHTML = tableCard(['Order ID', 'Customer Name', 'Product', 'Order Date', 'Payment', 'Delivery Status', 'Action'], body);
  }).catch(function () {
    procList.innerHTML = procCard(loadError('proc-retry', 'Could not load processing orders.'));
  });
}

function markCompleteClick(el) {
  var cartId = el.getAttribute('data-id');
  if (!cartId) return;
  cartId = cartId.replace(/^#/, '');
  var cell = el.parentNode;
  var row = cell.closest('tr');
  cell.innerHTML = `<div class="d-flex align-items-center gap-2 text-secondary small">`
    + `<div class="spinner-border spinner-border-sm text-primary" role="status"><span class="visually-hidden">Loading...</span></div>Completing...</div>`;

  markOrderComplete(cartId).then(function () {
    row.remove();
    if (!document.querySelector('#procList tr.order-row')) processingEmpty();
    setMsg('Order #' + cartId + ' completed and marked as delivered.');
  }).catch(function () {
    cell.innerHTML = button('Mark as Complete', 'mark-complete', 'primary', `data-id="${esc(cartId)}"`);
    setMsg('Could not mark order #' + cartId + ' as complete. Please try again.');
  });
}


/* ===================== 3f. COMPLETED ORDERS LOADERS ===================== */

function compCard(inner) { return `<div class="card mb-3"><div class="card-body">${inner}</div></div>`; }

function loadCompletedOrders() {
  var compList = $('compList');
  if (!compList) return;
  compList.innerHTML = compCard(spinner('Loading completed orders...'));

  getCompletedOrders(ADMIN).then(function (list) {
    if (!list || !list.length) {
      compList.innerHTML = compCard('<p class="text-secondary text-center mb-0">No completed orders found.</p>');
      return;
    }
    var body = tableRows(list, function (x) {
      var orderId = x.orderId || x[0];
      var product = x.product || x[1];
      var customer = x.customerName || x[2];
      var completedDate = x.completedDate || x[3];
      var total = x.total || x[4];
      var totalFormatted = typeof peso === 'function' ? (String(total).startsWith('₱') ? total : peso(total)) : '₱' + total;

      return cells(['#' + esc(orderId).replace(/^#/, ''), esc(product), esc(customer), esc(completedDate),
                    totalFormatted, paymentBadge(true), badge('Completed', GREY)])
        + `<td>${button('View Details', 'order-details', 'outline-primary', `data-id="${esc(orderId)}"`)}</td>`;
    }, 'ur');
    compList.innerHTML = tableCard(['Order ID', 'Product Name', 'Customer Name', 'Completed Date', 'Total', 'Payment', 'Status', 'Action'], body);
  }).catch(function () {
    compList.innerHTML = compCard(loadError('comp-retry', 'Could not load completed orders.'));
  });
}


/* ===================== 3g. PRODUCT MANAGEMENT LOADERS ===================== */

function loadMyProducts() {
  var mpList = $('mpList');
  if (!mpList) return;
  mpList.innerHTML = `<div class="card mb-3"><div class="card-body">${spinner('Loading products and stocks...')}</div></div>`;

  getProducts(ADMIN).then(function (list) {
    if (!list || !list.length) {
      mpList.innerHTML = `<div class="card mb-3"><div class="card-body text-center text-secondary py-4"><p class="mb-0">No products found in your catalog.</p></div></div>`;
      return;
    }

    var body = tableRows(list, function (x) {
      var id = x.id || x[3];
      var name = x.name || x[0];
      var price = x.priceDisplay || x[1];
      var stock = x.totalStock != null ? x.totalStock : x[2];
      return cells([esc(name), '₱' + esc(price), esc(stock)])
        + `<td>${button('View / Edit', 'view-edit-sizes', 'outline-primary', `data-id="${esc(id)}"`)}</td>`;
    });

    mpList.innerHTML = tableCard(['Product Name', 'Price', 'Total Stock', 'Action'], body);
  }).catch(function () {
    mpList.innerHTML = `<div class="card mb-3"><div class="card-body">${loadError('mp-retry', 'Could not load products.')}</div></div>`;
  });
}

function loadRemoveProducts() {
  var rpList = $('rpList');
  if (!rpList) return;
  rpList.innerHTML = `<div class="card mb-3"><div class="card-body">${spinner('Loading shop products...')}</div></div>`;

  getShopProducts(ADMIN).then(function (list) {
    if (!list || !list.length) {
      rpList.innerHTML = `<div class="card mb-3"><div class="card-body text-center text-secondary py-4"><p class="mb-0">No active products to display.</p></div></div>`;
      return;
    }

    var body = tableRows(list, function (x) {
      var name = typeof x === 'string' ? x : (x.name || x[0]);
      var id = typeof x === 'object' ? (x.id || x[2] || name) : name;
      return cells([esc(name), badge('Shown in shop', 'text-bg-success text-white')])
        + `<td>${button('Remove', 'confirm-remove-product', 'outline-danger', `data-id="${esc(id)}" data-name="${esc(name)}"`)}</td>`;
    });

    rpList.innerHTML = tableCard(['Product Name', 'Shop Status', 'Action'], body);
  }).catch(function () {
    rpList.innerHTML = `<div class="card mb-3"><div class="card-body">${loadError('rp-retry', 'Could not load shop products.')}</div></div>`;
  });
}

function loadProductLabelling() {
  var plList = $('plList');
  if (!plList) return;
  plList.innerHTML = `<div class="card mb-3"><div class="card-body">${spinner('Loading product labels...')}</div></div>`;

  getProductLabels(ADMIN).then(function (list) {
    if (!list || !list.length) {
      plList.innerHTML = `<div class="card mb-3"><div class="card-body text-center text-secondary py-4"><p class="mb-0">No products available for labelling.</p></div></div>`;
      return;
    }

    var labels = ['None', 'Hot', 'Best Seller', 'Discounted'];
    var body = tableRows(list, function (x) {
      var name = x.name || x[0];
      var currentLabel = x.label || x[1] || 'None';
      var discountVal = x.discount != null ? x.discount : (x[2] || '');
      var isActive = x.isActive != null ? x.isActive : (x[3] !== false && x[3] !== 0);

      var isDiscounted = String(currentLabel).toLowerCase() === 'discounted' && isActive;

      var options = labels.map(function (l) {
        return `<option value="${esc(l)}"${l === currentLabel ? ' selected' : ''}>${esc(l)}</option>`;
      }).join('');

      return cells([esc(name)])
        + `<td><select class="form-select form-select-sm w-auto pl-label-select" onchange="toggleDiscountInput(this)">${options}</select></td>`
        + `<td><input class="form-control form-control-sm pl-discount-input" style="max-width:140px" placeholder="e.g. 20% off" value="${esc(discountVal)}"${isDiscounted ? '' : ' disabled'}></td>`
        + `<td><div class="form-check mb-0"><input class="form-check-input pl-active-check" type="checkbox"${isActive ? ' checked' : ''} onchange="toggleDiscountInput(this)"><label class="form-check-label small ms-1">Active</label></div></td>`;
    }, 'pl-row');

    plList.innerHTML = tableCard(['Product', 'Label', 'Discount Label', 'Show Label'], body)
      + `<div class="mt-3">${button('Save Labels', 'save-labels-click', 'primary')}</div>`;
  }).catch(function () {
    plList.innerHTML = `<div class="card mb-3"><div class="card-body">${loadError('pl-retry', 'Could not load labels.')}</div></div>`;
  });
}

function toggleDiscountInput(el) {
  var row = el.closest('tr');
  if (!row) return;
  var sel = row.querySelector('.pl-label-select');
  var chk = row.querySelector('.pl-active-check');
  var disc = row.querySelector('.pl-discount-input');
  if (!sel || !chk || !disc) return;

  var isDiscounted = sel.value.toLowerCase() === 'discounted' && chk.checked;
  disc.disabled = !isDiscounted;
  if (!isDiscounted) disc.value = '';
}

function removeAddSizeRow(btn) {
  var tbody = btn.closest('tbody');
  if (tbody && tbody.querySelectorAll('.sz-row').length > 1) {
    btn.closest('tr').remove();
  } else {
    alert('A product must have at least one size.');
  }
}

function addSizeRowToAddProduct() {
  var tbody = document.querySelector('#addSizesTable tbody');
  if (!tbody) return;
  var tr = document.createElement('tr');
  tr.className = 'sz-row';
  tr.innerHTML = `<td><input type="text" class="form-control form-control-sm add-sz-name" placeholder="e.g. Medium, 250g" required></td>`
    + `<td><div class="input-group input-group-sm"><span class="input-group-text">₱</span>`
    + `<input type="number" class="form-control add-sz-price" step="0.01" min="0" placeholder="0.00" value="0.00" required></div></td>`
    + `<td><input type="number" class="form-control form-control-sm add-sz-stock" min="0" placeholder="0" value="0" required></td>`
    + `<td class="text-center"><button type="button" class="btn btn-sm btn-outline-danger" onclick="removeAddSizeRow(this)" title="Remove size">×</button></td>`;
  tbody.appendChild(tr);
  tr.querySelector('.add-sz-name').focus();
}

function submitAddProductForm() {
  var nameEl = $('ap-name');
  var descEl = $('ap-desc');
  var labelEl = $('ap-label');
  var fileEl = $('ap-img');

  var name = nameEl ? nameEl.value.trim() : '';
  var desc = descEl ? descEl.value.trim() : '';
  var label = labelEl ? labelEl.value : '';

  if (!name || !desc) {
    setMsg('Please fill out product name and short description.');
    return;
  }

  var sizeRows = document.querySelectorAll('#addSizesTable .sz-row');
  var sizes = [];
  var hasError = false;

  sizeRows.forEach(function (r) {
    var sName = r.querySelector('.add-sz-name').value.trim();
    var sPrice = parseFloat(r.querySelector('.add-sz-price').value);
    var sStock = parseInt(r.querySelector('.add-sz-stock').value, 10);

    if (!sName) hasError = true;
    sizes.push({
      size: sName,
      price: isNaN(sPrice) ? 0 : sPrice,
      stocks: isNaN(sStock) ? 0 : sStock
    });
  });

  if (hasError || !sizes.length) {
    setMsg('Please enter a valid variation name for all added sizes.');
    return;
  }

  setMsg('Publishing product...');

  saveProduct(ADMIN, {
    product_name: name,
    short_description: desc,
    product_label: label,
    sizes: sizes,
    image_file: (fileEl && fileEl.files && fileEl.files[0]) || null
  }).then(function () {
    setMsg('Product added successfully to the catalog!');
    if (nameEl) nameEl.value = '';
    if (descEl) descEl.value = '';
    if (fileEl) fileEl.value = '';
    if (labelEl) labelEl.value = '';
  }).catch(function () {
    setMsg('Could not add product. Please check the values and try again.');
  });
}

function loadDeliveryRiders() {
  var drList = $('drList');
  if (!drList) return;
  drList.innerHTML = `<div class="card mb-3"><div class="card-body">${spinner('Loading delivery riders...')}</div></div>`;

  getRiders().then(function (list) {
    if (!list || !list.length) {
      drList.innerHTML = `<div class="card mb-3"><div class="card-body text-center text-secondary py-4"><p class="mb-0">No delivery riders registered yet.</p></div></div>`;
      return;
    }

    var statuses = ['Available', 'On delivery', 'Off duty'];
    var body = tableRows(list, function (x) {
      var id = x.id || x[4];
      var name = x.name || x[0];
      var contact = x.contactNumber || x.contact || x[1];
      var vehicle = x.vehicleType || x.vehicle || x[2];
      var status = x.status || x[3] || 'Available';

      var options = statuses.map(function (s) {
        return `<option value="${esc(s)}"${s.toLowerCase() === status.toLowerCase() ? ' selected' : ''}>${esc(s)}</option>`;
      }).join('');

      var actionCombo = `<select class="form-select form-select-sm w-auto" onchange="if(typeof updateRiderStatus==='function'){updateRiderStatus(this, '${esc(id)}');}">${options}</select>`;

      return cells([esc(name), esc(contact), esc(vehicle), riderBadge(status)])
        + `<td>${actionCombo}</td>`;
    });

    drList.innerHTML = tableCard(['Rider', 'Contact', 'Vehicle', 'Status', 'Action'], body);
  }).catch(function () {
    drList.innerHTML = `<div class="card mb-3"><div class="card-body">${loadError('dr-retry', 'Could not load delivery riders.')}</div></div>`;
  });
}

var _raTimer = null;

function loadRiderAvailability() {
  var raRiders = $('raRiders');
  var raOrders = $('raOrders');
  if (!raRiders || !raOrders) return;

  if (!raRiders.querySelector('table')) {
    raRiders.innerHTML = `<div class="card mb-3"><div class="card-body">${spinner('Loading rider availability...')}</div></div>`;
  }
  if (!raOrders.querySelector('table')) {
    raOrders.innerHTML = `<div class="card mb-3"><div class="card-body">${spinner('Loading orders to deliver...')}</div></div>`;
  }

  getRiderAvailabilityData().then(function (data) {
    var riders = (data && data.riders) || [];
    var orders = (data && data.ordersToDeliver) || [];

    var riderRows = tableRows(riders, function (x) {
      var name = x.name || x[0];
      var status = x.status || x[1];
      var carrying = x.carrying != null ? x.carrying : x[2];
      return cells([esc(name), riderBadge(status), `<span class="badge text-bg-light border">${esc(carrying)} order(s)</span>`]);
    });
    raRiders.innerHTML = tableCard(['Rider', 'Status', 'Carrying'], riderRows);

    var riderOptions = '<option value="">-- Choose rider to carry order --</option>'
      + riders.map(function (r) {
        var id = r.id || r[3] || r.name || r[0];
        var name = r.name || r[0];
        var status = r.status || r[1];
        var carrying = r.carrying != null ? r.carrying : r[2];
        return `<option value="${esc(id)}">${esc(name)} (${esc(status)} · carrying ${carrying})</option>`;
      }).join('');

    var orderRowsHtml = '';
    if (!orders.length) {
      orderRowsHtml = `<tr><td colspan="4" class="text-center text-muted py-3">No pending orders ready to deliver at this moment.</td></tr>`;
    } else {
      orderRowsHtml = orders.map(function (o) {
        var cartId = o.id || (o[0] ? o[0].replace(/^#/, '') : '');
        var displayId = o.orderId || ('#' + cartId);
        var customer = o.customer || o[1] || 'Customer';
        var isPaid = o.isPaid != null ? o.isPaid : (o[2] === 1 || o[2] === true || o.paymentStatus === 'paid');
        return `<tr>`
          + `<td><input type="checkbox" class="ra-order-check form-check-input" value="${esc(cartId)}" aria-label="Select order"></td>`
          + `<td>${esc(displayId)}</td>`
          + `<td>${esc(customer)}</td>`
          + `<td>${paymentBadge(isPaid ? 1 : 0)}</td>`
          + `</tr>`;
      }).join('');
    }

    raOrders.innerHTML = card('Orders to deliver',
      tableHtml(['', 'Order ID', 'Customer', 'Payment'], orderRowsHtml)
      + `<div class="card-body d-flex gap-2 align-items-center flex-wrap border-top bg-light">`
      + `<select id="rs" class="form-select form-select-sm w-auto" style="min-width:240px">${riderOptions}</select>`
      + button('Assign selected orders', 'assign-orders-click', 'primary')
      + `</div>`
    );

    if (_raTimer) clearInterval(_raTimer);
    _raTimer = setInterval(function () {
      if ($('raRiders') && $('raOrders')) {
        refreshRiderAvailabilityCounts();
      } else {
        clearInterval(_raTimer);
        _raTimer = null;
      }
    }, 10000);
  }).catch(function () {
    raRiders.innerHTML = `<div class="card mb-3"><div class="card-body">${loadError('ra-retry', 'Could not load rider availability.')}</div></div>`;
  });
}

function refreshRiderAvailabilityCounts() {
  if (typeof getRiderAvailabilityData !== 'function') return;
  getRiderAvailabilityData().then(function (data) {
    var raRiders = $('raRiders');
    if (!raRiders) return;
    var riders = (data && data.riders) || [];
    var riderRows = tableRows(riders, function (x) {
      var name = x.name || x[0];
      var status = x.status || x[1];
      var carrying = x.carrying != null ? x.carrying : x[2];
      return cells([esc(name), riderBadge(status), `<span class="badge text-bg-light border">${esc(carrying)} order(s)</span>`]);
    });
    raRiders.innerHTML = tableCard(['Rider', 'Status', 'Carrying'], riderRows);
  }).catch(function () {});
}

if (typeof getUsers !== 'function') {
  window.getUsers = function () { return apiGet('/users'); };
}
if (typeof getPartnerRequests !== 'function') {
  window.getPartnerRequests = function () { return apiGet('/partners/requests'); };
}
if (typeof getAcceptedPartners !== 'function') {
  window.getAcceptedPartners = function () { return apiGet('/partners/accepted'); };
}
if (typeof getPartnerInfo !== 'function') {
  window.getPartnerInfo = function (id) { return apiGet('/partners/' + encodeURIComponent(id) + '/info'); };
}
if (typeof acceptPartner !== 'function') {
  window.acceptPartner = function (id) { return apiSend('PATCH', '/partners/' + encodeURIComponent(id) + '/accept'); };
}
if (typeof declinePartner !== 'function') {
  window.declinePartner = function (id) { return apiSend('PATCH', '/partners/' + encodeURIComponent(id) + '/decline'); };
}

function loadUsers() {
  var usersList = $('usersList');
  if (!usersList) return;
  usersList.innerHTML = `<div class="card mb-3"><div class="card-body">${spinner('Loading users...')}</div></div>`;

  getUsers().then(function (list) {
    if (!list || !list.length) {
      usersList.innerHTML = `<div class="card mb-3"><div class="card-body text-center text-secondary py-4"><p class="mb-0">No registered customers found.</p></div></div>`;
      return;
    }

    var body = tableRows(list, function (x) {
      var id = x.id || x[0];
      var name = x.name || x[1];
      var contact = x.contact || x.contactNumber || x[2] || '—';
      var email = x.email || x.emailAddress || x[3] || '—';
      var location = x.location || x[4] || '—';

      return cells([esc(id), esc(name), esc(contact), esc(email), esc(location)])
        + `<td><button type="button" class="btn btn-sm btn-outline-primary" onclick="viewUserOrders('${esc(id)}', '${esc(name)}')">View Orders</button></td>`;
    }, 'ur');

    usersList.innerHTML = tableCard(['ID', 'Name', 'Contact Number', 'Email', 'Location', 'Order History'], body);
  }).catch(function () {
    usersList.innerHTML = `<div class="card mb-3"><div class="card-body">${loadError('users-retry', 'Could not load users.')}</div></div>`;
  });
}

function loadPartnerAccounts() {
  var paRequests = $('paRequests');
  var paAccepted = $('paAccepted');
  if (!paRequests || !paAccepted) return;

  paRequests.innerHTML = `<div class="card mb-3"><div class="card-body">${spinner('Loading partner requests...')}</div></div>`;
  paAccepted.innerHTML = `<div class="card mb-3"><div class="card-body">${spinner('Loading accepted partners...')}</div></div>`;

  Promise.all([getPartnerRequests(), getAcceptedPartners()]).then(function (results) {
    var requests = results[0] || [];
    var accepted = results[1] || [];

    if (!requests.length) {
      paRequests.innerHTML = card('Requests', '<div class="card-body text-center text-secondary py-3">No pending partner account requests.</div>');
    } else {
      var reqRows = tableRows(requests, function (p) {
        var id = p.id || p.ADMINISTRATOR_ID || p[0];
        var name = p.name || p.BUSINESS_NAME || p[1];
        var type = p.type || p.BUSINESS_TYPE || p[2] || '—';
        var barangay = p.barangay || p.BARANGAY || p[3] || '—';
        var contact = p.contact || p.CONTACT_NUMBER || p[4] || '—';

        var infoBtn = `<button type="button" class="btn btn-light border btn-sm text-primary" data-act="info" data-id="${esc(id)}">View Information</button>`;
        var actions = `<button type="button" class="btn btn-sm btn-primary" data-act="accept-partner" data-id="${esc(id)}">Accept</button> `
          + `<button type="button" class="btn btn-sm btn-outline-secondary" data-act="decline-partner" data-id="${esc(id)}">Decline</button>`;

        return cells([esc(name), esc(type), esc(barangay), esc(contact)])
          + `<td>${infoBtn}</td>`
          + `<td>${actions}</td>`;
      });
      paRequests.innerHTML = card('Requests', tableHtml(['Business', 'Type', 'Barangay', 'Contact', 'Information', 'Action'], reqRows));
    }

    if (!accepted.length) {
      paAccepted.innerHTML = card('Accepted Partners', '<div class="card-body text-center text-secondary py-3">No accepted partner accounts.</div>');
    } else {
      var accRows = tableRows(accepted, function (p) {
        var id = p.id || p.ADMINISTRATOR_ID || p[0];
        var name = p.name || p.BUSINESS_NAME || p[1];
        var type = p.type || p.BUSINESS_TYPE || p[2] || '—';
        var barangay = p.barangay || p.BARANGAY || p[3] || '—';
        var contact = p.contact || p.CONTACT_NUMBER || p[4] || '—';

        var infoBtn = `<button type="button" class="btn btn-light border btn-sm text-primary" data-act="info" data-id="${esc(id)}">View Information</button>`;

        return cells([esc(name), esc(type), esc(barangay), esc(contact), badge('Accepted', 'text-bg-success')])
          + `<td>${infoBtn}</td>`;
      });
      paAccepted.innerHTML = card('Accepted Partners', tableHtml(['Business', 'Type', 'Barangay', 'Contact', 'Status', 'Information'], accRows));
    }
  }).catch(function () {
    paRequests.innerHTML = `<div class="card mb-3"><div class="card-body">${loadError('pa-retry', 'Could not load partner accounts.')}</div></div>`;
    paAccepted.innerHTML = '';
  });
}


if (typeof getBusinessProfile !== 'function') {
  window.getBusinessProfile = function (adminID) {
    return apiGet('/profile');
  };
}

function loadBusinessProfile() {
  var bp = $('bpContainer');
  if (!bp) return;

  bp.innerHTML = `<div class="card mb-3"><div class="card-body">${spinner('Loading business profile...')}</div></div>`;

  Promise.resolve(getBusinessProfile(ADMIN)).then(function (b) {
    if (!b) {
      bp.innerHTML = `<div class="card mb-3"><div class="card-body text-center text-secondary py-4">No business profile found.</div></div>`;
      return;
    }

    var id = b.id || ADMIN;
    var name = b.name || b.businessName || '—';
    var type = b.type || b.businessType || '—';
    var status = b.status || b.accountStatus || 'Accepted';
    var contact = b.contact || b.contactNumber || '—';
    var email = b.email || b.emailAddress || '—';
    var street = b.street || '—';
    var barangay = b.barangay || '—';
    var city = b.city || '—';
    var province = b.province || '—';
    var landmark = b.landmark || '—';

    var statusBadgeClass = String(status).toLowerCase() === 'accepted' ? 'text-bg-success' : 'text-bg-warning text-dark';

    var items = [
      ['Administrator ID', `<span class="font-monospace fw-bold">${esc(id)}</span>`],
      ['Business Name', `<span class="fw-semibold text-primary fs-5">${esc(name)}</span>`],
      ['Business Type', `<span class="badge text-bg-light border">${esc(type)}</span>`],
      ['Account Status', badge(esc(status), statusBadgeClass)],
      ['Email Address', `<span class="text-body">${esc(email)}</span>`],
      ['Contact Number', `<span class="font-monospace">${esc(contact)}</span>`],
      ['Street Address', esc(street)],
      ['Barangay', esc(barangay)],
      ['City / Municipality', esc(city)],
      ['Province', esc(province)],
      ['Landmark', esc(landmark)]
    ];

    var rowsHtml = items.map(function (row) {
      return `
        <div class="col-sm-6 col-lg-4 mb-3">
          <div class="text-secondary small mb-1">${row[0]}</div>
          <div class="text-break">${row[1]}</div>
        </div>
      `;
    }).join('');

    bp.innerHTML = `
      <div class="card border shadow-sm mb-3">
        <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
          <div>
            <h5 class="h6 fw-bold mb-0">${esc(name)}</h5>
            <div class="text-secondary small">Business information record</div>
          </div>
          <div>
            <span class="badge ${statusBadgeClass} px-2 py-1">${esc(status)}</span>
          </div>
        </div>
        <div class="card-body p-4">
          <div class="row g-3">
            ${rowsHtml}
          </div>
        </div>
      </div>
    `;
  }).catch(function () {
    bp.innerHTML = `<div class="card mb-3"><div class="card-body">${loadError('bp-retry', 'Could not load business profile.')}</div></div>`;
  });
}


/* ===================== 4. SIDEBAR ===================== */

function renderSidebar() {
  var active = PARENT[page] || page;

  var html = `<div class="d-flex align-items-center gap-2 px-2 pb-2">`
    + `<div class="rounded bg-primary text-white fw-bold d-flex align-items-center justify-content-center" style="width:34px;height:34px">N</div>`
    + `<div class="lh-sm fw-semibold">Nnic Prints<div class="text-secondary small fw-normal">Admin Panel</div></div></div>`;

  NAV.forEach(function (group) {
    var items = group[1].filter(function (x) { return isMainAdmin() || MAIN_ONLY.indexOf(x[1]) < 0; });
    if (!items.length) return;

    if (group[0] !== 'Overview') {
      html += `<div class="text-uppercase text-secondary fw-semibold px-2 mt-3 mb-1" style="font-size:.7rem;letter-spacing:.06em">${group[0]}</div>`;
    }
    html += `<div class="nav nav-pills flex-column gap-1">` + items.map(function (x) {
      var cls = x[1] === active ? 'active border-primary' : 'text-body';
      return `<a class="nav-link text-nowrap text-start py-1 border ${cls}" href="${ROUTES[x[1]]}">${x[0]}</a>`;
    }).join('') + `</div>`;
  });

  html += `<div class="mt-3 pt-2 border-top">`
    + `<button type="button" class="btn btn-outline-danger btn-sm w-100" data-act="logout">Log out</button>`
    + `</div>`;

  $('side').innerHTML = html;
}


/* ===================== 5. BUTTON ACTIONS ===================== */
/* Front-end only. Each key matches a data-act="..." on a button. */

function setMsg(text) {
  var m = $('m');
  if (m) m.textContent = text;
}

function finishButton(el, text) {
  el.textContent = text;
  el.disabled = true;
}

var ACTIONS = {
  menu:    function ()   { $('side').classList.toggle('d-none'); },
  logout:  function ()   {
    try { sessionStorage.clear(); } catch (e) {}
    window.location.href = '../../login.html';
  },
  /* dashboard */
  'wk-prev':           function () { dash.weekOffset--; loadDashboardWeek(); },
  'wk-next':           function () { if (dash.weekOffset < 0) { dash.weekOffset++; loadDashboardWeek(); } },
  'wk-now':            function () { dash.weekOffset = 0; loadDashboardWeek(); },
  'dash-retry-stats':  function () { loadDashboardStats(); },
  'dash-retry-week':   function () { loadDashboardWeek(); },
  'dash-retry-riders': function () { loadDashboardRiders(); },
  done:    function (el) { finishButton(el, 'Completed'); },
  'mark-complete': function (el) { markCompleteClick(el); },
  'proc-retry':    function ()   { loadProcessingOrders(); },
  'comp-retry':    function ()   { loadCompletedOrders(); },
  /* payment verification */
  confirm: function (el) { confirmPaymentClick(el); },
  receipt: function (el) { toggleReceipt(el); },
  'pv-retry': function () { loadPaymentVerification(); },
  /* pending modified orders */
  'po-move':       function (el) { markProcessingClick(el); },
  'po-retry':      function ()   { loadPendingOrders(); },
  'order-details': function (el) { toggleOrderDetails(el); },   // defined in features/modified-order-details.js
  'details-retry': function (el) { retryOrderDetails(el); },    // defined in features/modified-order-details.js
  'view-edit-sizes': function (el) {
    if (typeof toggleProductSizes === 'function') toggleProductSizes(el);
  },
  'add-product-size-row': function () {
    if (typeof addSizeRowToAddProduct === 'function') addSizeRowToAddProduct();
  },
  'submit-add-product': function () {
    if (typeof submitAddProductForm === 'function') submitAddProductForm();
  },
  'confirm-remove-product': function (el) {
    var id = el.getAttribute('data-id');
    var name = el.getAttribute('data-name') || 'this product';
    if (confirm("Are you sure you want to remove '" + name + "'? This will completely delete the product and its size variations from the system.")) {
      var row = el.closest('tr');
      el.disabled = true;
      el.textContent = 'Removing...';
      removeProduct(id).then(function () {
        if (row) row.remove();
        setMsg("Product '" + name + "' has been removed from the system.");
      }).catch(function () {
        el.disabled = false;
        el.textContent = 'Remove';
        setMsg("Could not remove product. Please try again.");
      });
    }
  },
  'save-labels-click': function () {
    var rows = document.querySelectorAll('#plList .pl-row');
    var items = [];
    rows.forEach(function (r) {
      var name = r.cells[0].textContent.trim();
      var label = r.querySelector('.pl-label-select').value;
      var discount = r.querySelector('.pl-discount-input').value.trim();
      var active = r.querySelector('.pl-active-check').checked;
      items.push({ name: name, label: label, discount: discount, active: active });
    });
    setMsg('Saving labels...');
    saveProductLabels(items).then(function () {
      setMsg('Product labels saved successfully.');
    }).catch(function () {
      setMsg('Could not save labels. Please try again.');
    });
  },
  'mp-retry': function () { if (typeof loadMyProducts === 'function') loadMyProducts(); },
  'rp-retry': function () { if (typeof loadRemoveProducts === 'function') loadRemoveProducts(); },
  'pl-retry': function () { if (typeof loadProductLabelling === 'function') loadProductLabelling(); },
  'open-add-rider-modal': function () {
    if (typeof openAddRiderModal === 'function') openAddRiderModal();
  },
  'assign-orders-click': function (el) {
    var selectEl = $('rs');
    var riderId = selectEl ? selectEl.value : '';
    if (!riderId) {
      setMsg('Please choose a delivery rider from the combobox.');
      if (selectEl) selectEl.focus();
      return;
    }

    var checkedBoxes = document.querySelectorAll('.ra-order-check:checked, .ck:checked');
    if (!checkedBoxes.length) {
      setMsg('Please select at least one order using the checkboxes.');
      return;
    }

    var orderIds = [];
    checkedBoxes.forEach(function (cb) {
      if (cb.value) {
        orderIds.push(cb.value);
      } else {
        var row = cb.closest('tr');
        if (row && row.cells.length > 1) {
          orderIds.push(row.cells[1].textContent.trim());
        }
      }
    });

    el.disabled = true;
    el.textContent = 'Assigning...';
    setMsg('Assigning orders to rider...');

    assignOrdersToRider(riderId, orderIds)
      .then(function (res) {
        setMsg((res && res.message) || ('Successfully assigned ' + orderIds.length + ' order(s).'));
        if (typeof loadRiderAvailability === 'function') {
          loadRiderAvailability();
        }
      })
      .catch(function () {
        setMsg('Could not assign orders. Please try again.');
      })
      .finally(function () {
        el.disabled = false;
        el.textContent = 'Assign selected orders';
      });
  },
  assign: function (el) {
    ACTIONS['assign-orders-click'](el);
  },
  'dr-retry': function () { if (typeof loadDeliveryRiders === 'function') loadDeliveryRiders(); },
  'ra-retry': function () { if (typeof loadRiderAvailability === 'function') loadRiderAvailability(); },
  'accept-partner': function (el) {
    var id = el.getAttribute('data-id');
    if (!id) return;
    el.disabled = true;
    el.textContent = 'Accepting...';
    setMsg('Accepting partner account...');
    acceptPartner(id).then(function (res) {
      setMsg((res && res.message) || 'Partner account accepted successfully.');
      if (typeof loadPartnerAccounts === 'function') loadPartnerAccounts();
    }).catch(function () {
      setMsg('Could not accept partner account. Please try again.');
      el.disabled = false;
      el.textContent = 'Accept';
    });
  },
  'decline-partner': function (el) {
    var id = el.getAttribute('data-id');
    if (!id) return;
    if (!confirm('Are you sure you want to decline this partner account request?')) return;
    el.disabled = true;
    el.textContent = 'Declining...';
    setMsg('Declining partner account...');
    declinePartner(id).then(function (res) {
      setMsg((res && res.message) || 'Partner account declined.');
      if (typeof loadPartnerAccounts === 'function') loadPartnerAccounts();
    }).catch(function () {
      setMsg('Could not decline partner account. Please try again.');
      el.disabled = false;
      el.textContent = 'Decline';
    });
  },
  accept: function (el) {
    ACTIONS['accept-partner'](el);
  },
  decline: function (el) {
    ACTIONS['decline-partner'](el);
  },
  'users-retry': function () { if (typeof loadUsers === 'function') loadUsers(); },
  'pa-retry': function () { if (typeof loadPartnerAccounts === 'function') loadPartnerAccounts(); },
  'bp-retry': function () { if (typeof loadBusinessProfile === 'function') loadBusinessProfile(); },
  saved:   function ()   { setMsg('Saved.'); }
};

document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-act]');
  if (!el) return;
  var action = ACTIONS[el.getAttribute('data-act')];
  if (action) action(el);
});

/* Live search: hides table rows (class "ur") that don't match the search box */
document.addEventListener('input', function (e) {
  if (e.target.id !== 'q') return;
  var q = e.target.value.toLowerCase();
  document.querySelectorAll('.ur').forEach(function (row) {
    row.style.display = row.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none';
  });
});


/* ===================== 6. START ===================== */

if (page) { // only on administrator pages
  if (!isMainAdmin() && MAIN_ONLY.indexOf(page) >= 0) {
    location.replace(ROUTES['dashboard']); // partner admins can't open main-only pages
  } else {
    renderSidebar();
    if (PAGES[page]) $('pg').innerHTML = PAGES[page]();
    if (AFTER_RENDER[page]) AFTER_RENDER[page]();
  }
}


/* ===================================================================
   ENDPOINT REGISTRY (BOTTOM)  -  add a block here when a page is finished
   ===================================================================
   All endpoints live in ONE group in routes/api.php:
       Route::middleware('auth:sanctum')->prefix('admin')->group(...)
   so the browser calls  API_BASE + path  (example: /api/admin/dashboard/stats).
   The admin is found from the logged-in user on the server, never from the browser.

   PAGE: dashboard   (getters are in dashboard.html)
     getDashboardStats          GET /dashboard/stats             Admin\DashboardController@stats
                                tables: CART_ORDER (CartOrder), ADMINISTRATOR_ACCOUNT (AdministratorAccount)
     getCompletedOrdersByWeek   GET /dashboard/completed-orders  Admin\DashboardController@completedOrders
                                ?week_start=MM/DD/YYYY           table: CART_ORDER (DATE_COMPLETED)
     getRiderCounts             GET /dashboard/rider-counts      Admin\DashboardController@riderCounts
                                table: DELIVERY_RIDER (DeliveryRider)

   PAGE: payment-verification   (getters are in payment-verification.html)
     getPaymentsToVerify        GET   /payments/to-verify         Admin\PaymentVerificationController@index
                                tables: CART_ORDER (unpaid), CLIENT (name), CART_ITEM (sum of AMOUNT)
     confirmPayment             PATCH /payments/{cartId}/confirm  Admin\PaymentVerificationController@confirm
                                table: CART_ORDER (PAYMENT_STATUS 'unpaid' -> 'paid')
     Receipt images: storage/app/public/receipt-images/<RECEIPT_IMAGE_NAME>, shown through
     STORAGE_URL (php artisan storage:link). No endpoint serves images.

   PAGE: pending-orders   (getters are in pending-orders.html; "View Details" logic is in features/modified-order-details.js)
     getPendingOrders           GET   /orders/pending                       Admin\PendingOrderController@index
                                tables: CART_ORDER (ORDER_STATUS 'pending', PRODUCT_CATEGORY 'Modified Product'),
                                CLIENT (name), MODIFIED_PRODUCT_CHECKOUT (SERVICE_CATEGORY)
     getModifiedOrderDetails    GET   /orders/{cartId}/modified-details    Admin\PendingOrderController@details
                                table: MODIFIED_PRODUCT_CHECKOUT (SERVICE_CATEGORY, PERSONAL_DESCRIPTION, QUANTITY)
     markOrderProcessing        PATCH /orders/{cartId}/processing          Admin\PendingOrderController@markProcessing
                                table: CART_ORDER (ORDER_STATUS 'pending' -> 'processing')

   MODELS CREATED / PLANNED (one per table, shared by every page):
     CartOrder -> CART_ORDER     AdministratorAccount -> ADMINISTRATOR_ACCOUNT
     DeliveryRider -> DELIVERY_RIDER     Client -> CLIENT     CartItem -> CART_ITEM
     ModifiedProductCheckout -> MODIFIED_PRODUCT_CHECKOUT (confirm the exact table name)

   SHARED HELPERS IN THIS FILE (reuse them, never rewrite them in a page):
     USE_MOCK_DATA, API_BASE, STORAGE_URL, apiGet, apiSend, mockResponse, spinner, loadError,
     peso, parseMDY, formatMDY, dayName, addDays, startOfWeek,
     esc, badge, orderStatusBadge, button, card, tableHtml, tableCard, pageHeader, AFTER_RENDER, ACTIONS

   FEATURE FILES (features/): modified-order-details.js (pending-orders "View Details"). Load it after js/script.js.

   STILL MOCK (no Laravel yet): every page. Pages finished on the front end so far: dashboard, payment-verification, pending-orders.
   Dashboard "Low stock items" still uses a fixed number (no table given yet).
   =================================================================== */