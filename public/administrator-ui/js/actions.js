/* ===================================================================
   actions.js - Button Actions & Event Delegators
   Location: public/administrator-ui/js/actions.js
   
   Contains the click action dispatch map and document-level listeners
   for button commands and real-time table filtering.
   =================================================================== */

var ACTIONS = {
  menu: function () {
    var sideEl = $('side');
    if (sideEl) sideEl.classList.toggle('d-none');
  },
  logout: function () {
    try { sessionStorage.clear(); } catch (e) {}
    window.location.href = '../../login.html';
  },

  /* ---- Dashboard Weekly Calendar Controls ---- */
  'wk-prev': function () {
    dash.weekOffset--;
    loadDashboardWeek();
  },
  'wk-next': function () {
    if (dash.weekOffset < 0) {
      dash.weekOffset++;
      loadDashboardWeek();
    }
  },
  'wk-now': function () {
    dash.weekOffset = 0;
    loadDashboardWeek();
  },

  /* ---- Retry Handlers for Network Errors ---- */
  'dash-retry-stats':  function () { loadDashboardStats(); },
  'dash-retry-week':   function () { loadDashboardWeek(); },
  'dash-retry-riders': function () { loadDashboardRiders(); },

  /* ---- Order Processing Actions ---- */
  done: function (el) {
    finishButton(el, 'Completed');
  },
  'mark-complete': function (el) {
    if (typeof markCompleteClick === 'function') markCompleteClick(el);
  },
  'proc-retry': function () {
    if (typeof loadProcessingOrders === 'function') loadProcessingOrders();
  },
  'comp-retry': function () {
    if (typeof loadCompletedOrders === 'function') loadCompletedOrders();
  },

  /* ---- Payment Verification Actions ---- */
  confirm: function (el) {
    confirmPaymentClick(el);
  },
  receipt: function (el) {
    toggleReceipt(el);
  },
  'pv-retry': function () {
    loadPaymentVerification();
  },

  /* ---- Pending Modified Order Actions ---- */
  'po-move': function (el) {
    markProcessingClick(el);
  },
  'po-retry': function () {
    loadPendingOrders();
  },
  'order-details': function (el) {
    if (typeof toggleOrderDetails === 'function') {
      toggleOrderDetails(el);
    }
  },
  'details-retry': function (el) {
    if (typeof retryOrderDetails === 'function') {
      retryOrderDetails(el);
    }
  },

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
  saved: function () {
    setMsg('Saved.');
  },

  /* ---- Partner Account Requests Actions ---- */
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
  'users-retry': function () { if (typeof loadUsers === 'function') loadUsers(); },
  'pa-retry': function () { if (typeof loadPartnerAccounts === 'function') loadPartnerAccounts(); },
  'bp-retry': function () { if (typeof loadBusinessProfile === 'function') loadBusinessProfile(); },
};

document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-act]');
  if (!el) return;

  var actionKey = el.getAttribute('data-act');
  var actionFn = ACTIONS[actionKey];

  if (actionFn) {
    actionFn(el);
  }
});

document.addEventListener('input', function (e) {
  if (e.target.id !== 'q') return;

  var q = e.target.value.toLowerCase();
  document.querySelectorAll('.ur').forEach(function (row) {
    row.style.display = row.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none';
  });
});
