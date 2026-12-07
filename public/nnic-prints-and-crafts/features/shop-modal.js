/**
 * features/shop-modal.js
 * Independent client-side module for:
 * 1. Dynamic category and partner navigation from ADMINISTRATOR_ACCOUNT
 * 2. Product rendering from COMPANY_PRODUCT & SUBCOMPANY_PRODUCT (for shop.html)
 * 3. Discovery section on index.html (limited to 4 main company products)
 * 4. Add to Cart popup modal with Select Size, where each size represents its own price & stocks
 * 5. Out-of-stock enforcement (button disabled if stock is zero)
 * 6. Product favorite/like toggle connected to LIKE_PRODUCT table
 */

(function () {
  'use strict';

  // API Endpoint Resolver
  const API_ENDPOINT = (function () {
    const loc = window.location;
    // When running under VS Code Live Server or external dev port
    if (loc.port === '5500' || (loc.port && loc.port !== '80' && loc.port !== '8000')) {
      return 'http://127.0.0.1/FINAL-PROJECT/public/nnic-prints-and-crafts/features/shop-api.php';
    }
    // Standard relative resolution
    return '../features/shop-api.php';
  })();

  // Storage Image Base URL Resolver
  const STORAGE_BASE = (function () {
    const loc = window.location;
    if (loc.port === '5500' || (loc.port && loc.port !== '80' && loc.port !== '8000')) {
      return 'http://127.0.0.1/FINAL-PROJECT/public/storage/product-images';
    }
    return '../../storage/product-images';
  })();

  let allProducts = [];
  let currentFilter = 'all';
  let currentSearch = '';
  let activeModalProduct = null;

  function getCurrentClientUser() {
    try {
      const u = localStorage.getItem('nnic_current_user') || sessionStorage.getItem('nnic_current_user');
      return u ? JSON.parse(u) : null;
    } catch (e) {
      return null;
    }
  }

  // ==========================================
  // 1. DYNAMIC CATEGORIES & PARTNERS (shop.html)
  // ==========================================
  async function initCategories() {
    const container = document.getElementById('shopCategoriesBar');
    if (!container) return;

    try {
      const res = await fetch(`${API_ENDPOINT}?action=categories`);
      if (!res.ok) throw new Error('Failed to load categories');
      const categories = await res.json();

      container.innerHTML = categories.map((cat) => `
        <button type="button"
                class="filter-btn shop-filter-btn ${cat.id === currentFilter ? 'active' : ''}"
                data-filter-id="${cat.id}">
          ${cat.name}
        </button>
      `).join('');

      container.querySelectorAll('.shop-filter-btn').forEach(btn => {
        btn.addEventListener('click', function () {
          container.querySelectorAll('.shop-filter-btn').forEach(b => b.classList.remove('active'));
          this.classList.add('active');
          currentFilter = this.getAttribute('data-filter-id');
          loadProducts();
        });
      });
    } catch (err) {
      console.warn('Could not fetch dynamic categories from API:', err);
    }
  }

  // ==========================================
  // 2. FETCH & RENDER PRODUCTS (shop.html)
  // ==========================================
  async function loadProducts() {
    const grid = document.getElementById('shopProductsGrid');
    if (!grid) return;

    grid.innerHTML = `
      <div class="col-12 text-center py-5">
        <div class="spinner-border text-danger" role="status"></div>
        <p class="text-muted small mt-2">Loading products from database...</p>
      </div>
    `;

    const user = getCurrentClientUser();
    const clientId = user ? (user.id || user.clientId || '') : '';

    let url = `${API_ENDPOINT}?action=products&filter=${encodeURIComponent(currentFilter)}`;
    if (currentSearch) url += `&search=${encodeURIComponent(currentSearch)}`;
    if (clientId) url += `&client_id=${encodeURIComponent(clientId)}`;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to load products');
      const products = await res.json();
      allProducts = products;

      if (!products.length) {
        grid.innerHTML = `
          <div class="col-12 text-center py-5">
            <i class="bi bi-box-seam text-secondary display-4 d-block mb-3"></i>
            <h5 class="fw-bold">No Products Found</h5>
            <p class="text-muted small">No items match your selected partner or search query.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = products.map(prod => renderProductCard(prod)).join('');
      attachProductEvents();
    } catch (err) {
      grid.innerHTML = `
        <div class="col-12 text-center py-5">
          <p class="text-danger fw-semibold"><i class="bi bi-exclamation-triangle me-1"></i> Failed to connect to product catalog.</p>
          <button class="btn btn-outline-danger btn-sm" onclick="window.shopModule.loadProducts()">Try Again</button>
        </div>
      `;
    }
  }

  // ==========================================
  // 3. DISCOVERY SECTION (index.html: max 4 main company products)
  // ==========================================
  async function loadDiscoveryProducts() {
    const discoveryGrid = document.getElementById('discoveryProductsGrid');
    if (!discoveryGrid) return;

    discoveryGrid.innerHTML = `
      <div class="col-12 text-center py-5">
        <div class="spinner-border text-danger" role="status"></div>
        <p class="text-muted small mt-2">Loading featured products...</p>
      </div>
    `;

    const user = getCurrentClientUser();
    const clientId = user ? (user.id || user.clientId || '') : '';

    // Filter by company (ADM-001) to fetch strictly main company products from COMPANY_PRODUCT
    let url = `${API_ENDPOINT}?action=products&filter=ADM-001`;
    if (clientId) url += `&client_id=${encodeURIComponent(clientId)}`;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to load discovery products');
      const products = await res.json();

      // Merge into allProducts cache so the modal can find them by ID
      products.forEach(p => {
        if (!allProducts.some(existing => existing.id === p.id)) {
          allProducts.push(p);
        }
      });

      // Limitation: strictly 4 products from the main company
      const discoveryList = products.slice(0, 4);

      if (!discoveryList.length) {
        discoveryGrid.innerHTML = `
          <div class="col-12 text-center py-4 text-muted small">
            No official company products available.
          </div>
        `;
        return;
      }

      discoveryGrid.innerHTML = discoveryList.map(prod => renderProductCard(prod)).join('');
      attachProductEvents();
    } catch (err) {
      discoveryGrid.innerHTML = `
        <div class="col-12 text-center py-4 text-danger small">
          Unable to load discovery products from server.
        </div>
      `;
    }
  }

  // ==========================================
  // 3.5 FEATURED PRODUCTS (featured.html)
  // ==========================================
  let currentFeaturedFilter = 'all';

  async function loadFeaturedProducts() {
    const grid = document.getElementById('featuredProductsGrid');
    if (!grid) return;

    grid.innerHTML = `
      <div class="col-12 text-center py-5">
        <div class="spinner-border text-danger" role="status"></div>
        <p class="text-muted small mt-2">Loading featured & labeled products from database...</p>
      </div>
    `;

    const user = getCurrentClientUser();
    const clientId = user ? (user.id || user.clientId || '') : '';

    let url = `${API_ENDPOINT}?action=featured&filter=${encodeURIComponent(currentFeaturedFilter)}`;
    if (clientId) url += `&client_id=${encodeURIComponent(clientId)}`;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to load featured products');
      const products = await res.json();

      // Merge into allProducts cache so the modal can find them by ID
      products.forEach(p => {
        if (!allProducts.some(existing => existing.id === p.id)) {
          allProducts.push(p);
        }
      });

      if (!products.length) {
        grid.innerHTML = `
          <div class="col-12 text-center py-5">
            <i class="bi bi-stars text-secondary display-4 d-block mb-3"></i>
            <h5 class="fw-bold">No Featured Products Found</h5>
            <p class="text-muted small">No items currently match the selected filter category.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = products.map(prod => renderProductCard(prod)).join('');
      attachProductEvents();
    } catch (err) {
      grid.innerHTML = `
        <div class="col-12 text-center py-5">
          <p class="text-danger fw-semibold"><i class="bi bi-exclamation-triangle me-1"></i> Failed to connect to featured catalog.</p>
          <button class="btn btn-outline-danger btn-sm" onclick="window.shopModule.loadFeaturedProducts()">Try Again</button>
        </div>
      `;
    }
  }

  function initFeaturedPage() {
    const grid = document.getElementById('featuredProductsGrid');
    if (!grid) return;

    loadFeaturedProducts();

    document.querySelectorAll('.featured-filter-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.featured-filter-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        currentFeaturedFilter = this.getAttribute('data-filter') || 'all';
        loadFeaturedProducts();
      });
    });
  }

  function renderProductCard(prod) {
    let labelBadge = '';
    if (prod.discountLabel) {
      labelBadge = `
        <span class="badge bg-success position-absolute top-0 start-0 m-3 shadow-sm text-uppercase fw-bold" style="font-size:0.7rem; z-index:2;">
          <i class="bi bi-tag-fill me-1"></i>${prod.discountLabel}
        </span>
      `;
    } else if (prod.label) {
      let bClass = 'bg-warning text-dark';
      const lbl = String(prod.label).toLowerCase();
      if (lbl.includes('hot')) bClass = 'bg-danger text-white';
      else if (lbl.includes('best seller')) bClass = 'bg-warning text-dark';
      else if (lbl.includes('discount')) bClass = 'bg-success text-white';
      else if (lbl.includes('new')) bClass = 'bg-primary text-white';

      labelBadge = `
        <span class="badge ${bClass} position-absolute top-0 start-0 m-3 shadow-sm text-uppercase fw-bold" style="font-size:0.7rem; z-index:2;">
          ${prod.label}
        </span>
      `;
    }

    const heartIcon = prod.isLiked ? 'bi-heart-fill text-danger' : 'bi-heart text-secondary';
    const isOutOfStock = prod.totalStocks <= 0;

    return `
      <div class="col-sm-6 col-lg-3 col-xl-3">
        <div class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden position-relative product-shop-card">
          ${labelBadge}

          <!-- Heart / Like Button (LIKE_PRODUCT) -->
          <button type="button"
                  class="btn btn-light rounded-circle shadow-sm position-absolute top-0 end-0 m-3 btn-shop-like"
                  data-prod-id="${prod.id}"
                  title="${prod.isLiked ? 'Remove from favorites' : 'Add to favorites'}"
                  style="width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; z-index: 5; border: 1px solid #f8bbd0;">
            <i class="bi ${heartIcon} fs-6"></i>
          </button>

          <!-- Product Image from storage/product-images -->
          <div class="d-flex align-items-center justify-content-center p-3" style="height: 190px; background: #fff5f8;">
            <img src="${STORAGE_BASE}/${prod.imageName}"
                 onerror="this.onerror=null; this.src='../images/nnic-page-8.png';"
                 alt="${prod.name}"
                 class="img-fluid"
                 style="max-height: 170px; object-fit: contain;">
          </div>

          <!-- Card Content -->
          <div class="card-body d-flex flex-column p-3">
            <div class="mb-1">
              <span class="badge bg-light text-secondary border small text-truncate" style="max-width: 100%;">
                <i class="bi bi-shop me-1 text-danger"></i>${prod.businessName}
              </span>
            </div>

            <h6 class="fw-bold text-dark mb-1 text-truncate" title="${prod.name}">${prod.name}</h6>

            <p class="small text-muted mb-3 flex-grow-1" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:38px;">
              ${prod.description || 'Quality handcrafted print item.'}
            </p>

            <div class="d-flex justify-content-between align-items-baseline mb-3">
              <div>
                <span class="fw-bold text-danger fs-5">₱${prod.minPrice.toFixed(2)}</span>
                ${prod.sizes && prod.sizes.length > 1 ? '<small class="text-muted ms-1">each</small>' : ''}
              </div>
              <div>
                ${isOutOfStock
                  ? '<span class="badge bg-danger-subtle text-danger border border-danger-subtle">Out of Stock</span>'
                  : `<span class="badge bg-success-subtle text-success border border-success-subtle">Stock: ${prod.totalStocks}</span>`}
              </div>
            </div>

            <button type="button"
                    class="btn btn-nnic-primary w-100 py-2 rounded-3 fw-bold btn-add-to-cart-trigger"
                    data-prod-id="${prod.id}">
              <i class="bi bi-cart-plus me-1"></i> Add to Cart
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function attachProductEvents() {
    // 1. Heart / Like toggles
    document.querySelectorAll('.btn-shop-like').forEach(btn => {
      btn.onclick = async function (e) {
        e.preventDefault();
        e.stopPropagation();
        const prodId = this.getAttribute('data-prod-id');
        await handleLikeClick(prodId, this);
      };
    });

    // 2. Add to Cart triggers
    document.querySelectorAll('.btn-add-to-cart-trigger').forEach(btn => {
      btn.onclick = function (e) {
        e.preventDefault();
        const prodId = this.getAttribute('data-prod-id');
        openAddToCartModal(prodId);
      };
    });
  }

  // ==========================================
  // 4. HEART / LIKE TOGGLE LOGIC (LIKE_PRODUCT)
  // ==========================================
  async function handleLikeClick(productId, btnEl) {
    const user = getCurrentClientUser();
    if (!user) {
      if (confirm('Please log in to your customer account to save favorites! Would you like to sign in now?')) {
        window.location.href = '../login.html';
      }
      return;
    }

    const clientId = user.id || user.clientId;
    const icon = btnEl.querySelector('i');

    try {
      const res = await fetch(`${API_ENDPOINT}?action=like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ client_id: clientId, product_id: productId })
      });
      const data = await res.json();

      if (data.status === 'success') {
        if (data.isLiked) {
          icon.className = 'bi bi-heart-fill text-danger fs-6';
          btnEl.setAttribute('title', 'Remove from favorites');
        } else {
          icon.className = 'bi bi-heart text-secondary fs-6';
          btnEl.setAttribute('title', 'Add to favorites');
        }
      }
    } catch (err) {
      console.error('Error toggling like:', err);
    }
  }

  // ==========================================
  // 5. ADD TO CART MODAL (SELECT SIZE & STOCK)
  // ==========================================
  function hasModifiedItemInCart() {
    try {
      const items = JSON.parse(localStorage.getItem('nnic_cart_items') || localStorage.getItem('nnic_cart') || '[]');
      return items.some(i => i.isModified || (i.productId && String(i.productId).startsWith('MOD-')));
    } catch (e) {
      return false;
    }
  }

  function showModifiedConflictPopup(pendingProdId) {
    let conflictModalEl = document.getElementById('modifiedConflictModal');
    if (!conflictModalEl) {
      const html = `
        <div class="modal fade" id="modifiedConflictModal" tabindex="-1" aria-hidden="true" style="z-index: 1065;">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
              <div class="modal-header bg-danger text-white py-3">
                <h5 class="modal-title fw-bold fs-6">
                  <i class="bi bi-exclamation-triangle-fill me-2"></i>Order Restriction Notice
                </h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
              </div>
              <div class="modal-body p-4 text-center">
                <div class="stat-icon bg-danger-subtle text-danger mx-auto mb-3" style="width: 65px; height: 65px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 2rem;">
                  <i class="bi bi-cart-x"></i>
                </div>
                <h5 class="fw-bold mb-2 text-dark">Customized Service Already in Cart</h5>
                <p class="text-secondary small mb-3">
                  You are not allowed to order any other products while a customized printing/photocopying service is inside your cart.
                </p>
                <div class="p-3 bg-danger-subtle border border-danger-subtle rounded-3 text-start small mb-3">
                  <i class="bi bi-info-circle-fill text-danger me-1"></i>
                  <strong>Required Action:</strong> You must either order your customized service or cancel it before adding other products.
                </div>
              </div>
              <div class="modal-footer bg-light p-3 d-flex justify-content-between">
                <button type="button" class="btn btn-outline-danger btn-sm px-3" id="btnCancelCustomizedFromConflict">
                  <i class="bi bi-trash me-1"></i> Cancel Customized Service
                </button>
                <a href="cart.html" class="btn btn-nnic-primary btn-sm px-4">
                  <i class="bi bi-cart3 me-1"></i> Go to Cart &amp; Order
                </a>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.insertAdjacentHTML('beforeend', html);
      conflictModalEl = document.getElementById('modifiedConflictModal');
    }

    const cancelBtn = document.getElementById('btnCancelCustomizedFromConflict');
    if (cancelBtn) {
      cancelBtn.onclick = function() {
        try {
          const cart = JSON.parse(localStorage.getItem('nnic_cart_items') || localStorage.getItem('nnic_cart') || '[]');
          const filtered = cart.filter(i => !i.isModified && (!i.productId || !String(i.productId).startsWith('MOD-')));
          localStorage.setItem('nnic_cart_items', JSON.stringify(filtered));
          localStorage.setItem('nnic_cart', JSON.stringify(filtered));
          updateCartBadge();
        } catch (e) {}

        const bsModal = bootstrap.Modal.getInstance(conflictModalEl);
        if (bsModal) bsModal.hide();

        if (pendingProdId) {
          setTimeout(() => {
            openAddToCartModal(pendingProdId);
          }, 350);
        }
      };
    }

    const bsModal = new bootstrap.Modal(conflictModalEl);
    bsModal.show();
  }

  function ensureShopModalMarkup() {
    let modalEl = document.getElementById('shopAddToCartModal');
    if (!modalEl) {
      const html = `
        <div class="modal fade" id="shopAddToCartModal" tabindex="-1" aria-labelledby="shopAddToCartModalLabel" aria-hidden="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
              <div class="modal-header border-bottom py-3 px-4 bg-white">
                <h5 class="modal-title fw-bold fs-5 text-dark" id="shopAddToCartModalLabel">Add Item to Cart</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
              </div>
              <div class="modal-body p-4 bg-white">
                <div class="d-flex gap-3 mb-3 align-items-center">
                  <div class="rounded-3 p-2 d-flex align-items-center justify-content-center flex-shrink-0" style="width: 80px; height: 80px; background: #fff5f8; border: 1px solid #f8bbd0;">
                    <img id="modalProdImg" src="../images/nnic-page-8.png" alt="Product" style="max-width: 100%; max-height: 100%; object-fit: contain;">
                  </div>
                  <div class="flex-grow-1 overflow-hidden">
                    <h6 class="fw-bold mb-1 fs-5 text-dark text-truncate" id="modalProdName">Product Title</h6>
                    <div class="small text-muted mb-1" id="modalProdBusiness">NNic Prints &amp; Crafts</div>
                    <div class="fw-bold text-danger fs-5" id="modalProdPrice">₱0.00 each</div>
                  </div>
                </div>
                
                <p class="small text-muted mb-3" id="modalProdDesc"></p>

                <div class="mb-3">
                  <label for="modalProdSize" class="form-label fw-bold small text-dark">Select Size:</label>
                  <select class="form-select py-2 rounded-3" id="modalProdSize"></select>
                  <div class="mt-2 small" id="modalStockLabel">
                    Stock: <span class="badge text-bg-success fw-bold">Checking stock...</span>
                  </div>
                </div>

                <div class="mb-2">
                  <label for="modalProdQty" class="form-label fw-bold small text-dark">Quantity:</label>
                  <input type="number" class="form-control py-2 rounded-3" id="modalProdQty" value="1" min="1" max="999">
                </div>
              </div>
              <div class="modal-footer border-top p-3 bg-light d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-outline-secondary px-4 py-2 rounded-3" data-bs-dismiss="modal">Cancel</button>
                <button type="button" class="btn btn-nnic-primary px-4 py-2 rounded-3 fw-bold" id="modalAddToCartBtn">
                  <i class="bi bi-cart-plus me-1"></i> Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.insertAdjacentHTML('beforeend', html);
      modalEl = document.getElementById('shopAddToCartModal');

      const sizeSelect = document.getElementById('modalProdSize');
      if (sizeSelect) sizeSelect.addEventListener('change', updateModalStockAndPrice);
      const modalAddBtn = document.getElementById('modalAddToCartBtn');
      if (modalAddBtn) modalAddBtn.addEventListener('click', submitAddToCart);
    }
    return modalEl;
  }

  async function openAddToCartModal(productId) {
    if (hasModifiedItemInCart()) {
      showModifiedConflictPopup(productId);
      return;
    }

    let prod = allProducts.find(p => p.id === productId);

    // If not in cache, fetch it individually
    if (!prod) {
      try {
        const res = await fetch(`${API_ENDPOINT}?action=products&filter=all`);
        const list = await res.json();
        allProducts = list;
        prod = allProducts.find(p => p.id === productId);
      } catch (e) {}
    }

    if (!prod) return;
    activeModalProduct = prod;

    const modalEl = ensureShopModalMarkup();
    if (!modalEl) return;

    document.getElementById('modalProdImg').src = `${STORAGE_BASE}/${prod.imageName}`;
    document.getElementById('modalProdImg').onerror = function () {
      this.src = '../images/nnic-page-8.png';
    };
    document.getElementById('modalProdName').textContent = prod.name;
    document.getElementById('modalProdBusiness').textContent = prod.businessName;
    document.getElementById('modalProdDesc').textContent = prod.description || '';

    // Populate "Select Size" dropdown
    // Each size represents its own price and its own stock
    const sizeSelect = document.getElementById('modalProdSize');
    const sizes = prod.sizes || [];

    if (!sizes.length) {
      sizeSelect.innerHTML = `<option value="standard" data-price="${prod.minPrice}" data-stocks="0">Standard Option — ₱${prod.minPrice.toFixed(2)} (Out of Stock)</option>`;
    } else {
      sizeSelect.innerHTML = sizes.map(s => {
        const stockText = s.stocks <= 0 ? 'Out of Stock (0)' : `Stock: ${s.stocks}`;
        return `<option value="${s.sizeStockId}" data-price="${s.price}" data-stocks="${s.stocks}">
          ${s.size} — ₱${Number(s.price).toFixed(2)} (${stockText})
        </option>`;
      }).join('');
    }

    // Reset quantity
    const qtyInput = document.getElementById('modalProdQty');
    if (qtyInput) qtyInput.value = 1;

    // Update real-time price & stock label for initial selection
    updateModalStockAndPrice();

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
  }

  function updateModalStockAndPrice() {
    const sizeSelect = document.getElementById('modalProdSize');
    if (!sizeSelect) return;
    const selectedOpt = sizeSelect.options[sizeSelect.selectedIndex];
    if (!selectedOpt) return;

    // Each size represents its own price and its own stocks
    const price = parseFloat(selectedOpt.getAttribute('data-price') || 0);
    const stock = parseInt(selectedOpt.getAttribute('data-stocks') || 0, 10);

    // Update Price display
    const priceEl = document.getElementById('modalProdPrice');
    if (priceEl) {
      priceEl.textContent = `₱${price.toFixed(2)} each`;
    }

    // Update Stock label and Add to Cart button status
    const stockLabel = document.getElementById('modalStockLabel');
    const addBtn = document.getElementById('modalAddToCartBtn');
    const qtyInput = document.getElementById('modalProdQty');

    if (stock <= 0) {
      // Stock is zero: User CANNOT buy it
      if (stockLabel) {
        stockLabel.innerHTML = `Stock: <span class="badge text-bg-danger fw-bold">Out of Stock (0 available)</span>`;
      }
      if (addBtn) {
        addBtn.disabled = true;
        addBtn.classList.remove('btn-nnic-primary');
        addBtn.classList.add('btn-secondary');
        addBtn.innerHTML = `<i class="bi bi-x-circle me-1"></i> Out of Stock`;
      }
      if (qtyInput) {
        qtyInput.disabled = true;
        qtyInput.value = 0;
      }
    } else {
      // In stock: User can select quantity up to available stock
      if (stockLabel) {
        stockLabel.innerHTML = `Stock: <span class="badge text-bg-success fw-bold">${stock} Available</span>`;
      }
      if (addBtn) {
        addBtn.disabled = false;
        addBtn.classList.remove('btn-secondary');
        addBtn.classList.add('btn-nnic-primary');
        addBtn.innerHTML = `<i class="bi bi-cart-plus me-1"></i> Add to Cart`;
      }
      if (qtyInput) {
        qtyInput.disabled = false;
        if (parseInt(qtyInput.value, 10) < 1) qtyInput.value = 1;
        qtyInput.max = stock;
      }
    }
  }

  function submitAddToCart() {
    if (!activeModalProduct) return;

    const sizeSelect = document.getElementById('modalProdSize');
    if (!sizeSelect) return;
    const selectedOpt = sizeSelect.options[sizeSelect.selectedIndex];
    if (!selectedOpt) return;

    const stock = parseInt(selectedOpt.getAttribute('data-stocks') || 0, 10);
    if (stock <= 0) {
      alert('This size is currently out of stock and cannot be added to cart.');
      return;
    }

    const sizeStockId = selectedOpt.value;
    const sizeName = selectedOpt.text.split(' — ₱')[0];
    const unitPrice = parseFloat(selectedOpt.getAttribute('data-price') || 0);
    const qtyInput = document.getElementById('modalProdQty');
    const qty = parseInt(qtyInput ? qtyInput.value : 1, 10) || 1;

    if (qty > stock) {
      alert(`Only ${stock} items available in stock for this size.`);
      return;
    }

    // Save to client cart in localStorage (both keys synchronized)
    const cartItem = {
      cartItemId: 'CART-' + Date.now(),
      productId: activeModalProduct.id,
      productType: activeModalProduct.type || 'company',
      name: activeModalProduct.name,
      business: activeModalProduct.businessName,
      businessName: activeModalProduct.businessName,
      sizeStockId: sizeStockId,
      size: sizeName,
      sizeName: sizeName,
      price: unitPrice,
      unitPrice: unitPrice,
      quantity: qty,
      qty: qty,
      imageName: activeModalProduct.imageName,
      image: `../storage/product-images/${activeModalProduct.imageName}`,
      subtotal: unitPrice * qty,
      isModified: false
    };

    let cart = [];
    try {
      cart = JSON.parse(localStorage.getItem('nnic_cart_items') || localStorage.getItem('nnic_cart') || '[]');
      if (!Array.isArray(cart)) cart = [];
    } catch (e) {
      cart = [];
    }

    const existingIdx = cart.findIndex(i => i.productId === cartItem.productId && i.sizeStockId === cartItem.sizeStockId);
    if (existingIdx !== -1) {
      const currentQty = cart[existingIdx].quantity || cart[existingIdx].qty || 0;
      const newQty = currentQty + qty;
      if (newQty > stock) {
        alert(`You already have ${currentQty} in cart. Total cannot exceed available stock (${stock}).`);
        return;
      }
      cart[existingIdx].quantity = newQty;
      cart[existingIdx].qty = newQty;
      cart[existingIdx].subtotal = newQty * unitPrice;
    } else {
      cart.push(cartItem);
    }

    localStorage.setItem('nnic_cart_items', JSON.stringify(cart));
    localStorage.setItem('nnic_cart', JSON.stringify(cart));

    // Update cart badge in navbar
    updateCartBadge();

    // Close modal
    const modalEl = document.getElementById('shopAddToCartModal');
    const bsModal = bootstrap.Modal.getInstance(modalEl);
    if (bsModal) bsModal.hide();

    // Directly redirect to cart page as user requested
    window.location.href = 'cart.html';
  }

  function updateCartBadge() {
    try {
      const cart = JSON.parse(localStorage.getItem('nnic_cart_items') || '[]');
      const totalCount = cart.reduce((acc, item) => acc + (item.quantity || 1), 0);
      document.querySelectorAll('.badge-cart').forEach(b => {
        b.textContent = totalCount;
      });
    } catch (e) {}
  }

  function showCartToast(prodName, qty) {
    let toastContainer = document.getElementById('cartToastContainer');
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.id = 'cartToastContainer';
      toastContainer.className = 'toast-container position-fixed bottom-0 end-0 p-3';
      toastContainer.style.zIndex = '9999';
      document.body.appendChild(toastContainer);
    }

    const toastEl = document.createElement('div');
    toastEl.className = 'toast align-items-center text-bg-dark border-0 shadow-lg';
    toastEl.setAttribute('role', 'alert');
    toastEl.setAttribute('aria-live', 'assertive');
    toastEl.setAttribute('aria-atomic', 'true');
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">
          <i class="bi bi-cart-check-fill text-success me-2 fs-5"></i>
          Added <strong>${qty}x ${prodName}</strong> to your cart!
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    `;
    toastContainer.appendChild(toastEl);

    const bsToast = new bootstrap.Toast(toastEl, { delay: 3500 });
    bsToast.show();
    toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
  }

  // ==========================================
  // INITIALIZATION ON DOM READY
  // ==========================================
  document.addEventListener('DOMContentLoaded', function () {
    // 1. If on shop.html
    if (document.getElementById('shopProductsGrid')) {
      initCategories();
      loadProducts();
    }

    // 2. If on index.html (Discovery section: 4 products from main company)
    if (document.getElementById('discoveryProductsGrid')) {
      loadDiscoveryProducts();
    }

    // 3. If on featured.html (Hot & Featured Showcase)
    if (document.getElementById('featuredProductsGrid')) {
      initFeaturedPage();
    }

    // 3. Search input handler (shop.html)
    const searchInput = document.getElementById('shopSearchInput');
    if (searchInput) {
      let debounceTimer = null;
      searchInput.addEventListener('input', function () {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          currentSearch = searchInput.value.trim();
          loadProducts();
        }, 300);
      });
    }

    // 4. Modal size change listener
    const sizeSelect = document.getElementById('modalProdSize');
    if (sizeSelect) {
      sizeSelect.addEventListener('change', updateModalStockAndPrice);
    }

    // 5. Modal submit listener
    const modalAddBtn = document.getElementById('modalAddToCartBtn');
    if (modalAddBtn) {
      modalAddBtn.addEventListener('click', submitAddToCart);
    }

    // 6. Update cart badge counter on page load
    updateCartBadge();
  });

  window.shopModule = {
    loadProducts: loadProducts,
    loadDiscoveryProducts: loadDiscoveryProducts,
    loadFeaturedProducts: loadFeaturedProducts,
    initFeaturedPage: initFeaturedPage,
    openAddToCartModal: openAddToCartModal,
    updateCartBadge: updateCartBadge,
    hasModifiedItemInCart: hasModifiedItemInCart,
    showModifiedConflictPopup: showModifiedConflictPopup
  };

  // Alias globally so existing inline onclick calls work seamlessly
  window.openAddToCartModal = openAddToCartModal;
  window.hasModifiedItemInCart = hasModifiedItemInCart;
  window.showModifiedConflictPopup = showModifiedConflictPopup;

})();
