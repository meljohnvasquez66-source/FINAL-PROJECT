var PRODUCT_SIZES_COLSPAN = 4;

function productSizesTable(productId, productName, sizes) {
  var rows = (sizes || []).map(function (s) {
    return `<tr class="sz-item-row" data-id="${esc(s.id || '')}">`
      + `<td><input type="text" class="form-control form-control-sm sz-name" value="${esc(s.size)}" placeholder="e.g. Small, A4, 11 oz" required></td>`
      + `<td><div class="input-group input-group-sm"><span class="input-group-text">₱</span>`
      + `<input type="number" class="form-control sz-price" step="0.01" min="0" value="${Number(s.price || 0).toFixed(2)}" required></div></td>`
      + `<td><input type="number" class="form-control form-control-sm sz-stock" min="0" value="${parseInt(s.stocks || 0, 10)}" required></td>`
      + `<td class="text-center"><button type="button" class="btn btn-sm btn-outline-danger" onclick="this.closest('tr').remove()" title="Delete variation">×</button></td>`
      + `</tr>`;
  }).join('');

  return `<div class="card my-2 border shadow-sm">`
    + `<div class="card-header bg-light d-flex justify-content-between align-items-center py-2">`
    + `<span class="fw-bold small text-secondary">SIZES, PRICES &amp; STOCKS FOR: <span class="text-primary">${esc(productName)}</span></span>`
    + `<button type="button" class="btn btn-sm btn-outline-primary" onclick="addVariationRow('${esc(productId)}')">+ Add Size</button>`
    + `</div>`
    + `<div class="card-body p-0">`
    + `<div class="table-responsive">`
    + `<table class="table table-sm align-middle mb-0" id="szTable-${esc(productId)}">`
    + `<thead class="table-light"><tr><th style="width:35%">Size / Variation</th><th style="width:30%">Price (₱)</th><th style="width:25%">Stock</th><th style="width:10%" class="text-center">Action</th></tr></thead>`
    + `<tbody>${rows}</tbody>`
    + `</table>`
    + `</div>`
    + `</div>`
    + `<div class="card-footer bg-body d-flex justify-content-between align-items-center py-2">`
    + `<span class="small text-muted" id="szMsg-${esc(productId)}"></span>`
    + `<div class="d-flex gap-2">`
    + `<button type="button" class="btn btn-sm btn-secondary" onclick="closeProductSizes('${esc(productId)}')">Close</button>`
    + `<button type="button" class="btn btn-sm btn-primary" onclick="saveProductSizes('${esc(productId)}')">Save Changes</button>`
    + `</div>`
    + `</div>`
    + `</div>`;
}

function addVariationRow(productId) {
  var tbody = document.querySelector(`#szTable-${productId} tbody`);
  if (!tbody) return;
  var tr = document.createElement('tr');
  tr.className = 'sz-item-row';
  tr.innerHTML = `<td><input type="text" class="form-control form-control-sm sz-name" placeholder="e.g. Large, 500g" required></td>`
    + `<td><div class="input-group input-group-sm"><span class="input-group-text">₱</span>`
    + `<input type="number" class="form-control sz-price" step="0.01" min="0" placeholder="0.00" value="0.00" required></div></td>`
    + `<td><input type="number" class="form-control form-control-sm sz-stock" min="0" placeholder="0" value="0" required></td>`
    + `<td class="text-center"><button type="button" class="btn btn-sm btn-outline-danger" onclick="this.closest('tr').remove()" title="Delete variation">×</button></td>`;
  tbody.appendChild(tr);
  tr.querySelector('.sz-name').focus();
}

function toggleProductSizes(el) {
  var row = el.closest('tr');
  var open = row.nextElementSibling;
  if (open && open.classList.contains('sizes-row')) {
    open.remove();
    el.textContent = 'View / Edit';
    return;
  }

  var productId = el.getAttribute('data-id');
  var cell = document.createElement('td');
  cell.colSpan = PRODUCT_SIZES_COLSPAN;
  cell.className = 'bg-body-tertiary p-2';
  cell.innerHTML = spinner('Loading sizes & stocks...');

  var panel = document.createElement('tr');
  panel.className = 'sizes-row';
  panel.appendChild(cell);
  row.parentNode.insertBefore(panel, row.nextSibling);
  el.textContent = 'Hide';

  apiGet('/products/' + encodeURIComponent(productId) + '/sizes')
    .then(function (data) {
      if (!cell.isConnected) return;
      cell.innerHTML = productSizesTable(productId, data.productName || 'Product', data.sizes || []);
    })
    .catch(function () {
      if (!cell.isConnected) return;
      cell.innerHTML = loadError('sz-retry', 'Could not load size variations.');
    });
}

function closeProductSizes(productId) {
  var tbl = document.getElementById('szTable-' + productId);
  if (!tbl) return;
  var sizesRow = tbl.closest('.sizes-row');
  if (sizesRow) {
    var prev = sizesRow.previousElementSibling;
    if (prev) {
      var btn = prev.querySelector('[data-act="view-edit-sizes"]');
      if (btn) btn.textContent = 'View / Edit';
    }
    sizesRow.remove();
  }
}

function saveProductSizes(productId) {
  var tbl = document.getElementById('szTable-' + productId);
  if (!tbl) return;
  var msgEl = document.getElementById('szMsg-' + productId);

  var rows = tbl.querySelectorAll('.sz-item-row');
  var sizes = [];
  var valid = true;

  rows.forEach(function (r) {
    var nameInput = r.querySelector('.sz-name');
    var priceInput = r.querySelector('.sz-price');
    var stockInput = r.querySelector('.sz-stock');

    var name = nameInput ? nameInput.value.trim() : '';
    var price = priceInput ? parseFloat(priceInput.value) : 0;
    var stocks = stockInput ? parseInt(stockInput.value, 10) : 0;

    if (!name) {
      valid = false;
      if (nameInput) nameInput.classList.add('is-invalid');
    } else {
      if (nameInput) nameInput.classList.remove('is-invalid');
      sizes.push({ size: name, price: isNaN(price) ? 0 : price, stocks: isNaN(stocks) ? 0 : stocks });
    }
  });

  if (!valid) {
    if (msgEl) {
      msgEl.className = 'small text-danger';
      msgEl.textContent = 'Please provide a name for all size variations.';
    }
    return;
  }

  if (msgEl) {
    msgEl.className = 'small text-secondary';
    msgEl.textContent = 'Saving changes...';
  }

  apiSend('POST', '/products/' + encodeURIComponent(productId) + '/sizes', { sizes: sizes })
    .then(function () {
      if (msgEl) {
        msgEl.className = 'small text-success fw-bold';
        msgEl.textContent = 'Saved successfully!';
      }
      var sizesRow = tbl.closest('.sizes-row');
      if (sizesRow && sizesRow.previousElementSibling) {
        var parentRow = sizesRow.previousElementSibling;
        var cells = parentRow.querySelectorAll('td');
        if (cells.length >= 3) {
          var totalStock = sizes.reduce(function (sum, s) { return sum + s.stocks; }, 0);
          var minPrice = sizes.length ? Math.min.apply(null, sizes.map(function(s) { return s.price; })) : 0;
          var maxPrice = sizes.length ? Math.max.apply(null, sizes.map(function(s) { return s.price; })) : 0;
          var priceText = minPrice === maxPrice ? peso(minPrice) : peso(minPrice) + ' - ' + peso(maxPrice);

          cells[1].textContent = priceText;
          cells[2].textContent = totalStock;
        }
      }
      setTimeout(function () {
        closeProductSizes(productId);
      }, 1000);
    })
    .catch(function () {
      if (msgEl) {
        msgEl.className = 'small text-danger';
        msgEl.textContent = 'Could not save changes. Please try again.';
      }
    });
}
