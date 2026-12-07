function openAddRiderModal() {
  var modalEl = document.getElementById('addRiderModal');
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.id = 'addRiderModal';
    modalEl.className = 'modal fade';
    modalEl.tabIndex = -1;
    modalEl.setAttribute('aria-hidden', 'true');
    modalEl.innerHTML = `
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title h6 fw-bold">Add Delivery Rider</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" onclick="closeAddRiderModal()"></button>
          </div>
          <div class="modal-body">
            <form id="addRiderForm" onsubmit="event.preventDefault(); submitAddRider();">
              <div class="row g-2 mb-2">
                <div class="col-sm-6">
                  <label class="form-label small fw-semibold" for="ar-first-name">First Name</label>
                  <input type="text" class="form-control form-control-sm" id="ar-first-name" placeholder="e.g. Juan" required>
                </div>
                <div class="col-sm-6">
                  <label class="form-label small fw-semibold" for="ar-last-name">Last Name</label>
                  <input type="text" class="form-control form-control-sm" id="ar-last-name" placeholder="e.g. Dela Cruz" required>
                </div>
              </div>
              <div class="mb-2">
                <label class="form-label small fw-semibold" for="ar-contact">Contact Number</label>
                <input type="text" class="form-control form-control-sm" id="ar-contact" placeholder="e.g. 0917-123-4567" required>
              </div>
              <div class="mb-2">
                <label class="form-label small fw-semibold" for="ar-vehicle">Vehicle Type</label>
                <select class="form-select form-select-sm" id="ar-vehicle" required>
                  <option value="Motorcycle" selected>Motorcycle</option>
                  <option value="Bicycle">Bicycle</option>
                  <option value="Four wheels">Four wheels (Car / Van)</option>
                  <option value="Scooter">Scooter</option>
                </select>
              </div>
              <div class="mb-3">
                <label class="form-label small fw-semibold" for="ar-status">Initial Status</label>
                <select class="form-select form-select-sm" id="ar-status">
                  <option value="Available" selected>Available</option>
                  <option value="On delivery">On delivery</option>
                  <option value="Off duty">Off duty</option>
                </select>
              </div>
              <div id="ar-error" class="text-danger small mb-2 d-none"></div>
              <div class="d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-sm btn-secondary" data-bs-dismiss="modal" onclick="closeAddRiderModal()">Cancel</button>
                <button type="submit" class="btn btn-sm btn-primary" id="ar-submit-btn">+ Save Rider</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);
  }

  // Clear inputs and error
  document.getElementById('ar-first-name').value = '';
  document.getElementById('ar-last-name').value = '';
  document.getElementById('ar-contact').value = '';
  document.getElementById('ar-vehicle').value = 'Motorcycle';
  document.getElementById('ar-status').value = 'Available';
  var errEl = document.getElementById('ar-error');
  if (errEl) {
    errEl.textContent = '';
    errEl.classList.add('d-none');
  }

  if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
    var modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
    modal.show();
  } else {
    modalEl.classList.add('show', 'd-block');
    modalEl.style.backgroundColor = 'rgba(0,0,0,0.5)';
  }
}

function closeAddRiderModal() {
  var modalEl = document.getElementById('addRiderModal');
  if (!modalEl) return;
  if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
    var modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
  }
  modalEl.classList.remove('show', 'd-block');
  modalEl.style.backgroundColor = '';
}

function submitAddRider() {
  var firstNameEl = document.getElementById('ar-first-name');
  var lastNameEl = document.getElementById('ar-last-name');
  var contactEl = document.getElementById('ar-contact');
  var vehicleEl = document.getElementById('ar-vehicle');
  var statusEl = document.getElementById('ar-status');
  var errEl = document.getElementById('ar-error');
  var btnEl = document.getElementById('ar-submit-btn');

  var firstName = firstNameEl ? firstNameEl.value.trim() : '';
  var lastName = lastNameEl ? lastNameEl.value.trim() : '';
  var contact = contactEl ? contactEl.value.trim() : '';
  var vehicle = vehicleEl ? vehicleEl.value : 'Motorcycle';
  var status = statusEl ? statusEl.value : 'Available';

  if (!firstName || !lastName || !contact || !vehicle) {
    if (errEl) {
      errEl.textContent = 'Please fill out all required fields.';
      errEl.classList.remove('d-none');
    }
    return;
  }

  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = 'Saving...';
  }

  apiSend('POST', '/riders', {
    first_name: firstName,
    last_name: lastName,
    contact_number: contact,
    vehicle_type: vehicle,
    status: status
  })
    .then(function () {
      closeAddRiderModal();
      setMsg("Delivery rider '" + firstName + " " + lastName + "' added successfully.");
      if (typeof loadDeliveryRiders === 'function') {
        loadDeliveryRiders();
      }
    })
    .catch(function () {
      if (errEl) {
        errEl.textContent = 'Could not save rider. Please check the values and try again.';
        errEl.classList.remove('d-none');
      }
    })
    .finally(function () {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = '+ Save Rider';
      }
    });
}

function updateRiderStatus(selectEl, riderId) {
  var newStatus = selectEl.value;
  selectEl.disabled = true;

  apiSend('PATCH', '/riders/' + encodeURIComponent(riderId) + '/status', { status: newStatus })
    .then(function () {
      setMsg("Rider status updated to '" + newStatus + "'.");
      var row = selectEl.closest('tr');
      if (row && row.cells.length >= 4) {
        row.cells[3].innerHTML = riderBadge(newStatus);
      }
    })
    .catch(function () {
      alert('Could not update rider status. Please try again.');
    })
    .finally(function () {
      selectEl.disabled = false;
    });
}
