/* ===================================================================
   helpers.js - Shared Utilities & HTML Component Builders
   Location: public/administrator-ui/js/helpers.js
   
   Contains:
     1. DOM Selectors & String Escaping
     2. Currency & Date Utility Functions
     3. Network & API Request Handlers (Real vs Mock)
     4. Dynamic HTML Component Generators (Badges, Cards, Tables, Forms)
   =================================================================== */

var GREY = 'bg-light text-secondary border';
var BLUE = 'bg-light text-primary border';
var MSG  = '<p class="text-primary small mt-2 mb-0" id="m"></p>';

function $(id) {
  return document.getElementById(id);
}

function esc(value) {
  var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
    return map[c];
  });
}

function setMsg(text) {
  var m = $('m');
  if (m) m.textContent = text;
}

function finishButton(el, text) {
  el.textContent = text;
  el.disabled = true;
}

function peso(amount) {
  return '₱' + Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

var DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseMDY(text) {
  var p = String(text).split('/');
  return new Date(Number(p[2]), Number(p[0]) - 1, Number(p[1]));
}

function formatMDY(date) {
  function two(n) { return n < 10 ? '0' + n : String(n); }
  return two(date.getMonth() + 1) + '/' + two(date.getDate()) + '/' + date.getFullYear();
}

function dayName(text) {
  return DAY_NAMES[parseMDY(text).getDay()];
}

function addDays(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

function startOfWeek(date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

function apiRequest(method, url, body) {
  var headers = { 'Accept': 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  try {
    var token = sessionStorage.getItem('authToken');
    if (token) headers['Authorization'] = 'Bearer ' + token;

    var adminId = sessionStorage.getItem('administratorID') || (typeof ADMIN !== 'undefined' ? ADMIN : 'ADM-001');
    if (adminId) headers['X-Administrator-Id'] = adminId;
  } catch (e) {}

  var controller = new AbortController();
  var timer = setTimeout(function () {
    controller.abort();
  }, API_TIMEOUT_MS);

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
    .finally(function () {
      clearTimeout(timer);
    });
}

function apiGet(path, params) {
  return apiRequest('GET', API_BASE + path + (params ? '?' + new URLSearchParams(params).toString() : ''));
}

function apiSend(method, path, body) {
  return apiRequest(method, API_BASE + path, body || {});
}

function mockResponse(data) {
  return new Promise(function (resolve, reject) {
    setTimeout(function () {
      if (MOCK_SIMULATE_ERROR) {
        reject(new Error('Simulated error'));
      } else {
        resolve(data);
      }
    }, MOCK_DELAY_MS);
  });
}

function spinner(text) {
  return `<div class="text-center text-secondary py-4">`
    + `<div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div>`
    + `${text ? `<div class="small mt-2">${text}</div>` : ''}`
    + `</div>`;
}

function loadError(action, text) {
  return `<div class="text-center py-4">`
    + `<p class="text-secondary small mb-2">${text || 'Could not load this data.'}</p>`
    + `${button('Try again', action, 'outline-primary')}`
    + `</div>`;
}

function badge(text, cls) {
  return `<span class="badge ${cls}">${text}</span>`;
}

function paymentBadge(paid) {
  return paid
    ? badge('Paid', 'text-bg-primary')
    : badge('Unpaid', 'bg-white text-primary border border-primary');
}

function riderBadge(status) {
  var cls = status === 'Available' ? 'text-bg-primary' : status === 'On delivery' ? BLUE : GREY;
  return badge(status, cls);
}

function orderStatusBadge(status) {
  var text = String(status || '');
  var cls = text === 'processing' ? BLUE : GREY;
  return badge(esc(text.charAt(0).toUpperCase() + text.slice(1)), cls);
}

function cells(values) {
  return values.map(function (v, i) {
    return i ? `<td>${v}</td>` : `<td class="fw-semibold">${v}</td>`;
  }).join('');
}

function tableRows(list, fn, rowClass) {
  return list.map(function (item, i) {
    return `<tr${rowClass ? ` class="${rowClass}"` : ''}>${fn(item, i)}</tr>`;
  }).join('');
}

function tableHtml(headers, body) {
  var ths = headers.map(function (h) { return `<th>${h}</th>`; }).join('');
  return `<div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light"><tr>${ths}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function card(title, inner) {
  return `<div class="card mb-3 overflow-hidden"><div class="card-header bg-body fw-semibold">${title}</div>${inner}</div>`;
}

function tableCard(headers, body) {
  return `<div class="card mb-3 overflow-hidden">${tableHtml(headers, body)}</div>`;
}

function pageHeader(title, subtitle, right) {
  return `<div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">`
    + `<div><h1 class="h3 mb-1">${title}</h1><p class="text-secondary mb-0">${subtitle}</p></div>`
    + (right || '')
    + `</div>`;
}

function field(id, label, attrs, colClass) {
  return `<div class="${colClass || 'col-md-6'}"><label class="form-label" for="${id}">${label}</label><input id="${id}" class="form-control" ${attrs}></div>`;
}

function button(text, action, variant, extraAttrs) {
  return `<button class="btn btn-${variant || 'outline-primary'} btn-sm"${action ? ` data-act="${action}"` : ''}${extraAttrs ? ' ' + extraAttrs : ''}>${text}</button>`;
}

function searchBox(placeholder) {
  return `<input id="q" type="search" aria-label="Search" class="form-control form-control-sm" placeholder="${placeholder}" style="width:230px">`;
}

function orderPage(title, subtitle, list, status, statusClass, actionLabel, action) {
  var body = tableRows(list, function (x) {
    return cells([x[0], x[1], x[2], x[3], paymentBadge(x[4]), badge(status, statusClass)])
      + `<td>${button(actionLabel, action, 'primary')}</td>`;
  });
  return pageHeader(title, subtitle)
    + tableCard(['Order ID', 'Customer Name', 'Product', 'Order Date', 'Payment', 'Status', 'Action'], body);
}
