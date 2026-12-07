/* ===================================================================
   loaders.js - Data Loaders & Post-Render Lifecycle Hooks
   Location: public/administrator-ui/js/loaders.js
   
   Contains the asynchronous data fetching functions that populate
   dashboard widgets, receipt lists, and order review tables.
   Executed via the AFTER_RENDER map immediately after page markup renders.
   =================================================================== */

/* ===================== 1. DASHBOARD LOADERS ===================== */

var dash = { weekOffset: 0, weekReq: 0 }; // 0 = this week, -1 = last week, -2 = 2 weeks ago...

function dashWeekTitle() {
  var n = -dash.weekOffset;
  return n === 0 ? 'this week' : n === 1 ? 'last week' : n + ' weeks ago';
}

function dashLoadingCard(text) {
  return `<div class="col-12"><div class="card"><div class="card-body">${spinner(text)}</div></div></div>`;
}

function loadDashboardStats() {
  var dStats = $('dStats');
  if (!dStats) return;

  dStats.innerHTML = dashLoadingCard('Loading numbers...');

  getDashboardStats(ADMIN).then(function (s) {
    var stats = [
      ['Payments to verify', s.paymentsToVerify],
      ['Pending Modified Orders', s.pendingModified],
      ['Out for Delivery', s.outForDelivery],
      isMainAdmin() ? ['Partner requests', s.partnerRequests] : ['Low stock items', s.lowStock]
    ];

    dStats.innerHTML = stats.map(function (x) {
      return `<div class="col-6 col-lg-3"><div class="card h-100"><div class="card-body"><div class="text-secondary small">${x[0]}</div><div class="fs-2 fw-semibold text-primary">${x[1]}</div></div></div></div>`;
    }).join('');
  }).catch(function () {
    dStats.innerHTML = `<div class="col-12"><div class="card"><div class="card-body">${loadError('dash-retry-stats', 'Could not load the numbers.')}</div></div></div>`;
  });
}

function loadDashboardWeek() {
  var dWeek = $('dWeek');
  if (!dWeek) return;

  var thisRequest = ++dash.weekReq;
  var monday = addDays(startOfWeek(new Date()), dash.weekOffset * 7);
  var days = [];
  for (var i = 0; i < 7; i++) days.push(formatMDY(addDays(monday, i)));

  if ($('wkTitle')) $('wkTitle').textContent = dashWeekTitle();
  if ($('wkRange')) $('wkRange').textContent = days[0] + ' – ' + days[6];
  if ($('wkNext')) $('wkNext').disabled = dash.weekOffset >= 0;
  if ($('wkNow')) $('wkNow').classList.toggle('d-none', dash.weekOffset === 0);

  dWeek.innerHTML = spinner('Loading completed orders...');

  getCompletedOrdersByWeek(ADMIN, days[0]).then(function (rows) {
    if (thisRequest !== dash.weekReq) return;

    var counts = {};
    rows.forEach(function (r) {
      counts[formatMDY(parseMDY(r.date))] = r.count;
    });

    var week = days.map(function (date) {
      return { date: date, day: dayName(date), count: counts[date] || 0 };
    });

    var max = Math.max.apply(null, week.map(function (d) { return d.count; }));

    function bar(d) {
      var height = max ? Math.round(d.count / max * 100) : 0;
      return `<div class="col bg-primary rounded-top position-relative" style="height:${height}%;min-width:0"><span class="position-absolute bottom-100 start-0 end-0 text-center fw-semibold small pb-1">${d.count}</span></div>`;
    }

    function barLabel(d) {
      return `<div class="col text-center lh-sm" style="min-width:0"><span class="d-block">${d.day}</span>`
        + `<span class="d-block" style="font-size:clamp(.55rem,1.6vw,.75rem)">${d.date.slice(0, 6)}<wbr>${d.date.slice(6)}</span></div>`;
    }

    dWeek.innerHTML = `<div class="d-flex align-items-end gap-1 gap-sm-3 px-1 pt-4" style="height:170px">${week.map(bar).join('')}</div>`
      + `<div class="d-flex gap-1 gap-sm-3 px-1 pt-2 text-secondary small">${week.map(barLabel).join('')}</div>`;
  }).catch(function () {
    if (thisRequest !== dash.weekReq) return;
    dWeek.innerHTML = loadError('dash-retry-week', 'Could not load completed orders.');
  });
}

function loadDashboardRiders() {
  var dRiders = $('dRiders');
  if (!dRiders) return;

  dRiders.innerHTML = spinner('Loading riders...');

  getRiderCounts(ADMIN).then(function (riders) {
    var total = riders.available + riders.onDelivery + riders.offDuty;
    if (!total) {
      dRiders.innerHTML = '<p class="text-secondary mb-0">No riders yet.</p>';
      return;
    }

    function segment(n, cls) {
      return `<div class="progress" style="width:${n / total * 100}%"><div class="progress-bar ${cls}"></div></div>`;
    }

    function legend(cls, text) {
      return `<span><span class="d-inline-block rounded-circle border ${cls} me-1" style="width:.65rem;height:.65rem"></span>${text}</span>`;
    }

    dRiders.innerHTML = `<div class="progress-stacked">${segment(riders.available, '')}${segment(riders.onDelivery, 'bg-secondary opacity-50')}${segment(riders.offDuty, 'bg-secondary-subtle')}</div>`
      + `<p class="text-secondary small mt-2 mb-0 d-flex flex-wrap gap-3">`
      + legend('bg-primary', 'Available ' + riders.available)
      + legend('bg-secondary opacity-50', 'On delivery ' + riders.onDelivery)
      + legend('bg-secondary-subtle', 'Off duty ' + riders.offDuty)
      + `</p>`;
  }).catch(function () {
    dRiders.innerHTML = loadError('dash-retry-riders', 'Could not load rider availability.');
  });
}

function initDashboard() {
  dash.weekOffset = 0;
  loadDashboardStats();
  loadDashboardWeek();
  loadDashboardRiders();
}


/* ===================== 2. PAYMENT VERIFICATION LOADERS ===================== */

function receiptUrl(imageName) {
  return STORAGE_URL + '/receipt-images/' + encodeURIComponent(imageName);
}

function pvCard(inner) {
  return `<div class="card mb-3"><div class="card-body">${inner}</div></div>`;
}

function loadPaymentVerification() {
  var pvList = $('pvList');
  if (!pvList) return;

  pvList.innerHTML = pvCard(spinner('Loading payments...'));

  getPaymentsToVerify(ADMIN).then(function (list) {
    if (!list.length) {
      pvList.innerHTML = pvCard('<p class="text-secondary text-center mb-0">No payments are waiting to be verified.</p>');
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

    pvList.innerHTML = tableCard(['Order ID', 'Customer', 'Amount', 'Receipt', 'Action'], body);
  }).catch(function () {
    pvList.innerHTML = pvCard(loadError('pv-retry', 'Could not load the payments.'));
  });
}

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
  img.addEventListener('error', function () {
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


/* ===================== 3. PENDING MODIFIED ORDERS LOADERS ===================== */

function poCard(inner) {
  return `<div class="card mb-3"><div class="card-body">${inner}</div></div>`;
}

function pendingEmpty() {
  var poList = $('poList');
  if (poList) {
    poList.innerHTML = poCard('<p class="text-secondary text-center mb-0">No pending modified orders right now.</p>');
  }
}

function loadPendingOrders() {
  var poList = $('poList');
  if (!poList) return;

  poList.innerHTML = poCard(spinner('Loading orders...'));

  getPendingOrders(ADMIN).then(function (list) {
    if (!list.length) {
      pendingEmpty();
      return;
    }

    var body = tableRows(list, function (x) {
      var id = `data-id="${esc(x.orderId)}"`;
      return cells(['#' + esc(x.orderId), esc(x.customerName), esc(x.product) || '—', esc(x.orderDate),
                    paymentBadge(x.paymentStatus === 'paid'), orderStatusBadge(x.orderStatus)])
        + `<td>${button('View Details', 'order-details', 'outline-primary', id)}</td>`
        + `<td>${button('Mark as Processing', 'po-move', 'primary', id)}</td>`;
    }, 'order-row');

    poList.innerHTML = tableCard(['Order ID', 'Customer Name', 'Product', 'Order Date', 'Payment', 'Status', 'Details', 'Action'], body);
  }).catch(function () {
    poList.innerHTML = poCard(loadError('po-retry', 'Could not load the pending orders.'));
  });
}

function markProcessingClick(el) {
  var cartId = el.getAttribute('data-id');
  var cell = el.parentNode;
  var row = cell.closest('tr');

  cell.innerHTML = `<div class="d-flex align-items-center gap-2 text-secondary small">`
    + `<div class="spinner-border spinner-border-sm text-primary" role="status"><span class="visually-hidden">Loading...</span></div>Updating...</div>`;

  markOrderProcessing(cartId).then(function () {
    var next = row.nextElementSibling;
    if (next && next.classList.contains('details-row')) next.remove();
    row.remove();
    if (!document.querySelector('#poList tr.order-row')) pendingEmpty();
    setMsg('Order #' + cartId + ' moved to Processing.');
  }).catch(function () {
    cell.innerHTML = button('Mark as Processing', 'po-move', 'primary', `data-id="${esc(cartId)}"`);
    setMsg('Could not update order #' + cartId + '. Please try again.');
  });
}


/* ===================== 4. PROCESSING ORDERS LOADERS ===================== */

function procCard(inner) {
  return `<div class="card mb-3"><div class="card-body">${inner}</div></div>`;
}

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
    if (!list || !list.length) {
      processingEmpty();
      return;
    }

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


/* ===================== 5. COMPLETED ORDERS LOADERS ===================== */

function compCard(inner) {
  return `<div class="card mb-3"><div class="card-body">${inner}</div></div>`;
}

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

    var labels = ['None', 'Hot', 'New', 'Discounted', 'Other'];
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
    sizes: sizes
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


/* ===================== 7. AFTER_RENDER HOOK REGISTRY ===================== */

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

function loadMessages() {
  if (typeof initMessenger === 'function') {
    initMessenger();
  }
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
