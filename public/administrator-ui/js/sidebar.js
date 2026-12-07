/* ===================================================================
   sidebar.js - Dynamic Navigation Sidebar Builder
   Location: public/administrator-ui/js/sidebar.js
   
   Builds the left navigation sidebar based on NAV array and current user role.
   Automatically excludes MAIN_ONLY pages for Partner accounts.
   =================================================================== */

function renderSidebar() {
  var sideEl = $('side');
  if (!sideEl) return;

  var active = PARENT[page] || page;

  var html = `<div class="d-flex align-items-center gap-2 px-2 pb-2">`
    + `<div class="rounded bg-primary text-white fw-bold d-flex align-items-center justify-content-center" style="width:34px;height:34px">N</div>`
    + `<div class="lh-sm fw-semibold">Nnic Prints<div class="text-secondary small fw-normal">Admin Panel</div></div></div>`;

  NAV.forEach(function (group) {
    var items = group[1].filter(function (x) {
      return isMainAdmin() || MAIN_ONLY.indexOf(x[1]) < 0;
    });

    if (!items.length) return;

    if (group[0] !== 'Overview') {
      html += `<div class="text-uppercase text-secondary fw-semibold px-2 mt-3 mb-1" style="font-size:.7rem;letter-spacing:.06em">${group[0]}</div>`;
    }

    html += `<div class="nav nav-pills flex-column gap-1">`
      + items.map(function (x) {
          var cls = x[1] === active ? 'active border-primary' : 'text-body';
          return `<a class="nav-link text-nowrap text-start py-1 border ${cls}" href="${ROUTES[x[1]]}">${x[0]}</a>`;
        }).join('')
      + `</div>`;
  });

  html += `<div class="mt-3 pt-2 border-top">`
    + `<button type="button" class="btn btn-outline-danger btn-sm w-100" data-act="logout">Log out</button>`
    + `</div>`;

  sideEl.innerHTML = html;
}
