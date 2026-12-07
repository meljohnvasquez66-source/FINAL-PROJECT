function viewUserOrders(clientId, clientName) {
  var modalEl = document.getElementById('userOrdersModal');
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.id = 'userOrdersModal';
    modalEl.className = 'modal fade';
    modalEl.tabIndex = -1;
    modalEl.setAttribute('aria-hidden', 'true');
    modalEl.innerHTML = `
      <div class="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header">
            <div>
              <h5 class="modal-title h6 fw-bold mb-0">Order History</h5>
              <div class="text-secondary small" id="uoCustomerInfo"></div>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" onclick="closeUserOrdersModal()"></button>
          </div>
          <div class="modal-body p-3" id="uoContent">
          </div>
          <div class="modal-footer py-2">
            <button type="button" class="btn btn-sm btn-secondary" data-bs-dismiss="modal" onclick="closeUserOrdersModal()">Close</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);
  }

  var custInfo = document.getElementById('uoCustomerInfo');
  if (custInfo) {
    custInfo.innerHTML = `Customer: <b class="text-body">${esc(clientName || 'Client')}</b> &middot; ID: <code>${esc(clientId)}</code>`;
  }

  var content = document.getElementById('uoContent');
  if (content) {
    content.innerHTML = spinner('Loading order history for customer...');
  }

  if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
    var modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
    modal.show();
  } else {
    modalEl.classList.add('show', 'd-block');
    modalEl.style.backgroundColor = 'rgba(0,0,0,0.5)';
  }

  apiGet('/users/' + encodeURIComponent(clientId) + '/orders')
    .then(function (data) {
      if (!content) return;

      function renderCategorySection(title, badgeClass, list) {
        var items = list || [];
        var badgeHtml = `<span class="badge ${badgeClass} ms-1">${items.length}</span>`;

        if (!items.length) {
          return `<div class="card mb-3 border shadow-none">`
            + `<div class="card-header bg-light py-2 fw-semibold small d-flex justify-content-between align-items-center">`
            + `<span>${title}</span>${badgeHtml}`
            + `</div>`
            + `<div class="card-body p-3 text-center text-muted small">No ${title.toLowerCase()} found for this customer.</div>`
            + `</div>`;
        }

        var rowsHtml = items.map(function (o) {
          var orderId = o.orderId || o[0];
          var product = o.product || o[1];
          var date = o.date || o[2];
          var isPaid = o.isPaid != null ? o.isPaid : (o[3] === 1 || o[3] === true || o.paymentStatus === 'paid');

          return `<tr>`
            + `<td class="fw-semibold text-primary">${esc(orderId)}</td>`
            + `<td>${esc(product)}</td>`
            + `<td>${esc(date)}</td>`
            + `<td>${paymentBadge(isPaid ? 1 : 0)}</td>`
            + `</tr>`;
        }).join('');

        return `<div class="card mb-3 border shadow-none">`
          + `<div class="card-header bg-light py-2 fw-semibold small d-flex justify-content-between align-items-center">`
          + `<span>${title}</span>${badgeHtml}`
          + `</div>`
          + `<div class="table-responsive">`
          + `<table class="table table-sm align-middle mb-0">`
          + `<thead class="table-light"><tr><th>Order ID</th><th>Products Bought</th><th>Order Date</th><th>Payment</th></tr></thead>`
          + `<tbody>${rowsHtml}</tbody>`
          + `</table>`
          + `</div>`
          + `</div>`;
      }

      var html = renderCategorySection('Pending Orders', 'bg-warning text-dark', data.pending)
        + renderCategorySection('Processing Orders', 'bg-primary text-white', data.processing)
        + renderCategorySection('Completed Orders', 'bg-success text-white', data.completed);

      content.innerHTML = html;
    })
    .catch(function () {
      if (content) {
        content.innerHTML = loadError('uo-retry', 'Could not load order history for this user.');
      }
    });
}

function closeUserOrdersModal() {
  var modalEl = document.getElementById('userOrdersModal');
  if (!modalEl) return;
  if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
    var modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
  }
  modalEl.classList.remove('show', 'd-block');
  modalEl.style.backgroundColor = '';
}
