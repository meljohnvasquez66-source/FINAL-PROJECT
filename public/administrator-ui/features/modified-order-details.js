/* ===================================================================
   features/modified-order-details.js
   "View Details" for the Pending Modified Orders page.
   Tap the button on an order row: a row opens right under it with the
   MODIFIED_PRODUCT_CHECKOUT information of that order:
     - SERVICE_CATEGORY (same as product name)
     - PERSONAL_DESCRIPTION from the user
     - QUANTITY
     - PRICE
     - DESIGN IMAGE from storage/app/public/modified-product-images/
   Tap again ("Hide Details") to close it.
   =================================================================== */

var MOD_DETAILS_COLSPAN = 8;

/* The little table inside the opened row */
function orderDetailsTable(items) {
  var baseStorage = (function () {
    if (typeof STORAGE_URL !== 'undefined' && STORAGE_URL) return STORAGE_URL;
    if (window.location.port === '5500' || (window.location.port && window.location.port !== '80' && window.location.port !== '8000')) {
      return 'http://127.0.0.1/FINAL-PROJECT/public/storage';
    }
    return '/FINAL-PROJECT/public/storage';
  })();

  var body = items.map(function (x) {
    var description = x.personalDescription ? esc(x.personalDescription) : '<span class="text-secondary">—</span>';
    var imgName = x.imageName || '';
    var primaryUrl = imgName ? (baseStorage + '/modified-product-images/' + encodeURIComponent(imgName)) : (x.imageUrl || '');
    var fallbackUrl = imgName ? ('http://127.0.0.1/FINAL-PROJECT/public/storage/modified-product-images/' + encodeURIComponent(imgName)) : '';

    var imgHtml = '';
    if (primaryUrl) {
      imgHtml = `<a href="${esc(primaryUrl)}" target="_blank" title="Click to view full image in new tab">`
        + `<img src="${esc(primaryUrl)}" alt="Product Image" class="img-thumbnail rounded shadow-sm" style="width: 75px; height: 75px; object-fit: cover;" `
        + `onerror="if (this.src !== '${esc(fallbackUrl)}') { this.src = '${esc(fallbackUrl)}'; } else { this.onerror=null; this.parentElement.innerHTML='<span class=\\'badge text-bg-light border\\'>No Image</span>'; }">`
        + `</a>`;
    } else {
      imgHtml = '<span class="text-secondary small">No image</span>';
    }

    var isB2b = (x.backToBack === true || x.backToBack === 1 || x.backToBack === 'Yes' || x.backToBack === '1');
    var b2bBadge = isB2b ? '<span class="badge bg-primary">Yes</span>' : '<span class="badge bg-secondary">No</span>';

    var priceFormatted = typeof peso === 'function' ? peso(x.price) : '₱' + Number(x.price || 0).toFixed(2);
    var subtotal = typeof peso === 'function' ? peso((x.price || 0) * (x.quantity || 1)) : '₱' + (Number(x.price || 0) * Number(x.quantity || 1)).toFixed(2);

    return `<tr>`
      + `<td class="text-center align-middle" style="width: 95px;">${imgHtml}</td>`
      + `<td class="fw-semibold align-middle">${esc(x.serviceCategory)}</td>`
      + `<td class="text-center align-middle">${b2bBadge}</td>`
      + `<td class="align-middle" style="white-space:pre-line">${description}</td>`
      + `<td class="text-center align-middle fw-semibold">${esc(x.quantity)}</td>`
      + `<td class="text-end align-middle">${priceFormatted}</td>`
      + `<td class="text-end align-middle fw-bold text-primary">${subtotal}</td>`
      + `</tr>`;
  }).join('');

  return `<div class="border rounded overflow-hidden bg-body shadow-sm my-2">`
    + `<div class="p-2 bg-light border-bottom d-flex justify-content-between align-items-center">`
    + `<span class="fw-bold text-secondary small text-uppercase"><i class="bi bi-image text-danger me-1"></i>Modified Product Specifications &amp; Design Image</span>`
    + `</div>`
    + tableHtml(['Design Image', 'Service Category (Product)', 'Back-to-Back', 'Personal Description', 'Quantity', 'Price', 'Subtotal'], body)
    + `</div>`;
}

/* Fills one opened details cell: loading circle -> table (or a message) */
function loadOrderDetails(cell) {
  cell.innerHTML = spinner('Loading details...');
  getModifiedOrderDetails(cell.getAttribute('data-id')).then(function (items) {
    if (!cell.isConnected) return; // the row was closed or removed while loading
    cell.innerHTML = items && items.length
      ? orderDetailsTable(items)
      : '<p class="text-secondary small text-center mb-0 py-2">No details were saved for this order.</p>';
  }).catch(function () {
    if (!cell.isConnected) return;
    cell.innerHTML = loadError('details-retry', 'Could not load the details.');
  });
}

/* "View Details" / "Hide Details" */
function toggleOrderDetails(el) {
  var row = el.closest('tr');
  var open = row.nextElementSibling;
  if (open && open.classList.contains('details-row')) {
    open.remove();
    el.textContent = 'View Details';
    return;
  }
  var cell = document.createElement('td');
  cell.colSpan = MOD_DETAILS_COLSPAN;
  cell.className = 'bg-body-tertiary';
  cell.setAttribute('data-id', el.getAttribute('data-id'));
  var panel = document.createElement('tr');
  panel.className = 'details-row';
  panel.appendChild(cell);
  row.parentNode.insertBefore(panel, row.nextSibling);
  el.textContent = 'Hide Details';
  loadOrderDetails(cell);
}

/* "Try again" after the details failed to load */
function retryOrderDetails(el) {
  var cell = el.closest('td');
  if (cell) loadOrderDetails(cell);
}
