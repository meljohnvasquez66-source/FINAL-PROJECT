document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-act="info"],[data-act="closeinfo"]');
  if (!b) return;
  var box = document.getElementById('pi');
  if (!box) return;

  if (b.getAttribute('data-act') === 'closeinfo') {
    box.innerHTML = '';
    return;
  }

  var id = b.getAttribute('data-id');
  box.innerHTML = `<div class="card mb-3"><div class="card-body">${spinner('Loading partner details...')}</div></div>`;
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  Promise.resolve(getPartnerInfo(id))
    .then(function (x) {
      if (!box.isConnected || !x) return;
      var rows = [
        ['Administrator ID', x.id],
        ['Business name', x.name],
        ['Business type', x.type],
        ['Street', x.street || '—'],
        ['Barangay', x.barangay || '—'],
        ['City', x.city || '—'],
        ['Province', x.province || '—'],
        ['Landmark', x.landmark || '—'],
        ['Contact number', x.contact],
        ['Email address', x.email],
        ['Account status', badge(x.status, (x.status && x.status.toLowerCase() === 'accepted') ? 'text-bg-success' : 'text-bg-warning text-dark')]
      ];

      box.innerHTML = '<div class="card mb-3 border shadow-sm">'
        + '<div class="card-header bg-light fw-semibold d-flex justify-content-between align-items-center">'
        + '<span>Partner Account Information</span>'
        + '<button type="button" class="btn btn-outline-secondary btn-sm" data-act="closeinfo">Close</button>'
        + '</div>'
        + '<div class="card-body"><dl class="row mb-0">'
        + rows.map(function (r) {
          return '<dt class="col-sm-3 text-secondary fw-normal">' + r[0] + '</dt><dd class="col-sm-9 fw-semibold">' + r[1] + '</dd>';
        }).join('')
        + '</dl></div></div>';
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    })
    .catch(function () {
      box.innerHTML = loadError('pi-retry', 'Could not load partner information.');
    });
});
