/* ===================================================================
   main.js - Administrator UI Application Bootstrapper
   Location: public/administrator-ui/js/main.js
   
   Coordinates app lifecycle on all administrator screens:
     1. Evaluates role permissions (Security Guard)
     2. Renders dynamic sidebar navigation
     3. Renders the active screen markup (from PAGES map)
     4. Executes post-render data loaders (from AFTER_RENDER map)
   =================================================================== */

(function () {
  if (!page) return;

  if (!isMainAdmin() && MAIN_ONLY.indexOf(page) >= 0) {
    location.replace(ROUTES['dashboard']);
    return;
  }

  renderSidebar();

  var pageContainer = $('pg');
  if (pageContainer && PAGES[page]) {
    pageContainer.innerHTML = PAGES[page]();
  }

  if (AFTER_RENDER[page]) {
    AFTER_RENDER[page]();
  }
})();
