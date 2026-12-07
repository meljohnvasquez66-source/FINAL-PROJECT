/* ===================================================================
   pages.js - Administrator Screen Templates (PAGES Map)
   Location: public/administrator-ui/js/pages.js
   
   Contains the layout and markup generators for all administrator screens.
   Each key in PAGES matches a 'data-page' attribute on <body>.
   =================================================================== */

var PAGES = {

  /* ---- 1. DASHBOARD ---- */
  'dashboard': function () {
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

  /* ---- 2. PAYMENT VERIFICATION ---- */
  'payment-verification': function () {
    return pageHeader('Payment Verification', 'Review uploaded receipts and confirm payments.')
      + `<div id="pvList"></div>` + MSG;
  },

  /* ---- 3. PENDING MODIFIED ORDERS ---- */
  'pending-orders': function () {
    return pageHeader('Pending Modified Orders', 'Review newly placed orders awaiting processing.')
      + `<div id="poList"></div>` + MSG;
  },

  /* ---- 4. PROCESSING ORDERS ---- */
  'processing-orders': function () {
    return pageHeader('Processing Orders', 'Track and fulfill orders currently in production or delivery.')
      + `<div id="procList"></div>` + MSG;
  },

  /* ---- 5. COMPLETED ORDERS ---- */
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
      + `<select id="ap-label" class="form-select"><option value="">None</option><option value="Hot">Hot</option><option value="New">New</option><option value="Discounted">Discounted</option></select></div>`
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

  /* ---- 15. BUSINESS PROFILE ---- */
  'business-profile': function () {
    return pageHeader('Business Profile', 'Registered administrator business details.')
      + `<div id="bpContainer"></div>` + MSG;
  }
};
