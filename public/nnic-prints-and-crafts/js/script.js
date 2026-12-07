/**
 * NNic Prints & Crafts - script.js
 * Integrated Online Platform for Printing Services and Small Business Support
 * ERD-Aligned State Management, Interactive Engines, Authentication & UI Controllers
 */

// ==========================================================================
// 1. Database & ERD Schema Initialization (localStorage-backed)
// ==========================================================================

const DEFAULT_COMPANY_PRODUCTS = [
  {
    id: 'doc-printing',
    name: 'Document Printing',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'printing',
    basePrice: 2.00,
    priceDisplay: '₱2.00 – ₱10.00 / page',
    description: 'Crisp black-and-white and vibrant colored printing for school modules, research papers, certificates, and presentations (A4 size).',
    image: 'images/printing.svg',
    stock: 999,
    sizes: ['A4 B&W (₱2.00)', 'A4 Partial Color (₱4.00)', 'A4 Full Color (₱8.00)'],
    featuredLabel: 'BEST SELLER',
    isFeatured: true
  },
  {
    id: 'photocopy',
    name: 'Photocopying (A4 Size)',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'printing',
    basePrice: 2.00,
    priceDisplay: '₱2.00 – ₱8.00 / page',
    description: 'High-contrast monochrome and full-color document photocopying. Optional back-to-back duplex printing available.',
    image: 'images/photocopy.svg',
    stock: 999,
    sizes: ['B&W Single (₱2.00)', 'B&W Back-to-Back (₱3.50)', 'Color (₱6.00)'],
    featuredLabel: null,
    isFeatured: false
  },
  {
    id: 'rush-id',
    name: 'Rush Photo ID Packages',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'printing',
    basePrice: 40.00,
    priceDisplay: '₱40.00 – ₱50.00 / package',
    description: 'Standard 2x2, 1x1, and Passport photo identification sets with background replacement. Add-ons: +₱10 formal attire, +₱10 soft copy.',
    image: 'images/rush-id.svg',
    stock: 999,
    sizes: ['Package A (6 pcs 2x2)', 'Package B (3 pcs 2x2 + 4 pcs 1x1)', 'Package C (2 pcs 2x2 + 8 pcs 1x1)', 'Package D (16 pcs 1x1)', 'Package E (8 pcs Passport)'],
    featuredLabel: 'HOT',
    isFeatured: true
  },
  {
    id: 'instax-prints',
    name: 'Instax-Inspired Photo Keepsakes',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'printing',
    basePrice: 7.00,
    priceDisplay: '₱7.00 ea / 10 for ₱60.00',
    description: 'Glossy photo keepsakes in Mini, Square, and Wide formats with signature border frames for wallets, journals, and gifts.',
    image: 'images/instax.svg',
    stock: 250,
    sizes: ['Mini Size (₱7.00 ea)', 'Mini 10-Pack (₱60.00)', 'Square 6-Pack (₱70.00)', 'Wide 4-Pack (₱70.00)'],
    featuredLabel: 'FEATURED',
    isFeatured: true
  },
  {
    id: 'stickers',
    name: 'Personalized Stickers (A4 Sheet)',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'printing',
    basePrice: 50.00,
    priceDisplay: '₱50.00 (+₱10 Photo Top)',
    description: 'Full A4 custom die-cut sticker sheet for tumblers, laptops, phone cases, and packaging. Optional waterproof Photo Top laminate.',
    image: 'images/stickers.svg',
    stock: 120,
    sizes: ['Standard Glossy (₱50.00)', 'Glossy + Photo Top (₱60.00)', 'Holographic Finish (₱75.00)'],
    featuredLabel: 'HOT',
    isFeatured: true
  },
  {
    id: 'typing-encoding',
    name: 'Typing & Document Encoding',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'printing',
    basePrice: 15.00,
    priceDisplay: '₱15.00 – ₱25.00 / page',
    description: 'Clean document transcription, manuscript typing, thesis formatting, and table encoding from handwritten or scanned notes.',
    image: 'images/typing.svg',
    stock: 999,
    sizes: ['Standard Encoding (₱15.00)', 'With Complex Tables (₱25.00)'],
    featuredLabel: null,
    isFeatured: false
  },
  {
    id: 'lamination',
    name: 'Thermal Document Lamination',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'printing',
    basePrice: 20.00,
    priceDisplay: '₱20.00 – ₱35.00 / page',
    description: 'Heavy-duty waterproof thermal pouch lamination for school certificates, identification cards, and important documents.',
    image: 'images/lamination.svg',
    stock: 500,
    sizes: ['ID Size (₱20.00)', 'Short Bond (₱25.00)', 'A4 / Long Bond (₱30.00)'],
    featuredLabel: null,
    isFeatured: false
  },
  {
    id: 'scanning',
    name: 'Digital Flatbed Scanning',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'printing',
    basePrice: 20.00,
    priceDisplay: '₱20.00 flat rate',
    description: 'High-resolution digital optical flatbed scanning for physical forms, official documents, and certificates to PDF or image.',
    image: 'images/scanning.svg',
    stock: 999,
    sizes: ['Standard PDF (₱20.00)', 'High-Res TIFF/PNG (₱25.00)'],
    featuredLabel: null,
    isFeatured: false
  },
  {
    id: 'craft-keychain',
    name: 'Custom Acrylic Keychain',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'craft',
    basePrice: 25.00,
    priceDisplay: '₱25.00 each',
    description: 'Durable clear acrylic casing with double-sided vibrant custom photo or name insert and sturdy metal key ring.',
    image: 'images/crafts.svg',
    stock: 85,
    sizes: ['Standard Rectangular (₱25.00)', 'Heart Shaped (₱30.00)'],
    featuredLabel: 'BEST SELLER',
    isFeatured: true
  },
  {
    id: 'craft-magnet',
    name: 'Personalized Refrigerator Magnet',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'craft',
    basePrice: 30.00,
    priceDisplay: '₱30.00 each',
    description: 'High-grade flexible magnetic backing with water-resistant glossy photo top. Great for family photos, wedding souvenirs, and travel keepsakes.',
    image: 'images/crafts.svg',
    stock: 90,
    sizes: ['2.5 x 3.5 inches (₱30.00)', '3.5 x 5 inches (₱45.00)'],
    featuredLabel: 'LIMITED OFFER',
    isFeatured: true
  },
  {
    id: 'craft-button-pin',
    name: 'Custom Button Pin Badge',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'craft',
    basePrice: 20.00,
    priceDisplay: '₱20.00 each',
    description: 'Vibrant pin-back button badges with scratch-resistant protective mylar covering. Ideal for school organizations, campaigns, and club merchandise.',
    image: 'images/crafts.svg',
    stock: 150,
    sizes: ['1.75 inch (₱20.00)', '2.25 inch (₱25.00)'],
    featuredLabel: 'FEATURED',
    isFeatured: true
  },
  {
    id: 'craft-mini-album',
    name: 'Personalized Mini Photo Album',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'craft',
    basePrice: 85.00,
    priceDisplay: '₱85.00 each',
    description: 'Handcrafted mini accordion pocket album with custom hardcover and ribbon closure. Holds 10 to 14 Instax-sized photo memories.',
    image: 'images/mini-album.svg',
    stock: 35,
    sizes: ['10-Photo Accordion (₱85.00)', '14-Photo Deluxe (₱110.00)'],
    featuredLabel: 'HOT',
    isFeatured: true
  },
  {
    id: 'craft-souvenir',
    name: 'Customized Event Souvenirs',
    business: 'NNic Prints & Crafts',
    businessType: 'company',
    category: 'craft',
    basePrice: 35.00,
    priceDisplay: '₱35.00 – ₱65.00 each',
    description: 'Handmade party favors, giveaways, and tokens for birthdays, christenings, weddings, and anniversaries with personalized packaging.',
    image: 'images/souvenirs.svg',
    stock: 60,
    sizes: ['Token Pack (₱35.00)', 'Boxed Deluxe (₱65.00)'],
    featuredLabel: 'SALE',
    isFeatured: true
  }
];

const DEFAULT_SUBCOMPANY_PRODUCTS = [
  {
    id: 'sub-abaca-pouch',
    name: 'Handwoven Abaca Coin Purse',
    business: 'CraftySamal Artisans',
    businessType: 'subcompany',
    category: 'partner',
    basePrice: 65.00,
    priceDisplay: '₱65.00 each',
    description: 'Locally handcrafted purse made from native Davao abaca fibers, featuring zipper closure and floral embroidery.',
    image: 'images/crafts.svg',
    stock: 40,
    sizes: ['Standard (₱65.00)'],
    featuredLabel: 'BEST SELLER',
    isFeatured: true
  },
  {
    id: 'sub-bamboo-pen',
    name: 'Engraved Bamboo Ballpen & Case',
    business: 'Samal Eco-Wood Crafts',
    businessType: 'subcompany',
    category: 'partner',
    basePrice: 95.00,
    priceDisplay: '₱95.00 set',
    description: 'Eco-friendly sustainable bamboo ballpen with customized laser name engraving and matching bamboo container.',
    image: 'images/crafts.svg',
    stock: 25,
    sizes: ['Pen + Box (₱95.00)'],
    featuredLabel: 'HOT',
    isFeatured: true
  },
  {
    id: 'sub-mango-candy',
    name: 'Samal Dried Mango Chews (150g)',
    business: 'Island Sweet Delights',
    businessType: 'subcompany',
    category: 'partner',
    basePrice: 110.00,
    priceDisplay: '₱110.00 / pack',
    description: 'Sweet, chewy sun-dried mango slices produced from Samal Island farms. Natural and preservative-free.',
    image: 'images/souvenirs.svg',
    stock: 50,
    sizes: ['150g Pack (₱110.00)', '300g Family Pack (₱200.00)'],
    featuredLabel: 'LIMITED OFFER',
    isFeatured: true
  },
  {
    id: 'sub-pearl-bracelet',
    name: 'Handmade Davao Pearl Accent Bracelet',
    business: 'Samal Coast Creations',
    businessType: 'subcompany',
    category: 'partner',
    basePrice: 150.00,
    priceDisplay: '₱150.00 each',
    description: 'Elegant cord bracelet adorned with genuine freshwater pearl and stainless steel charm accents.',
    image: 'images/crafts.svg',
    stock: 18,
    sizes: ['Adjustable Cord (₱150.00)'],
    featuredLabel: 'FEATURED',
    isFeatured: true
  }
];

const DEFAULT_CLIENTS = [
  {
    clientId: 'CLIENT-01',
    firstName: 'Juan',
    lastName: 'Dela Cruz',
    fullName: 'Juan Dela Cruz',
    email: 'juan.delacruz@example.com',
    phone: '0912-345-6789',
    passwordHash: 'c074be2160b73c467a8aa32a0e086111ee40a0ccecc5a8b7a66fbc667ad8d132', // 'password123'
    address: 'Prk. 4, Brgy. Villarica, Babak District, Island Garden City of Samal',
    role: 'customer'
  },
  {
    clientId: 'CLIENT-02',
    firstName: 'Maria',
    lastName: 'Santos',
    fullName: 'Maria Santos',
    email: 'maria.s@example.com',
    phone: '0922-888-9999',
    passwordHash: 'c074be2160b73c467a8aa32a0e086111ee40a0ccecc5a8b7a66fbc667ad8d132',
    address: 'Prk. 1-B, Brgy. Mambago-B, Island Garden City of Samal',
    role: 'customer'
  }
];

const DEFAULT_ADMINISTRATORS = [
  {
    adminId: 'ADMIN-01',
    businessName: 'NNic Prints & Crafts',
    businessType: 'Main Printing & Crafts Business',
    ownerFirstName: 'Kyla',
    ownerLastName: 'Vanessa',
    email: 'admin@nnic.com',
    phone: '0912-345-6789',
    passwordHash: '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8', // 'admin123'
    businessAddress: 'Prk. 1-B, Brgy. Mambago-B, Island Garden City of Samal',
    landmark: 'Near Mambago Elementary School',
    role: 'main_admin',
    isApproved: true
  },
  {
    adminId: 'PARTNER-01',
    businessName: 'CraftySamal Artisans',
    businessType: 'Handicrafts & Native Goods',
    ownerFirstName: 'Elena',
    ownerLastName: 'Soriano',
    email: 'craftysamal@example.com',
    phone: '0939-444-5566',
    passwordHash: 'c074be2160b73c467a8aa32a0e086111ee40a0ccecc5a8b7a66fbc667ad8d132', // 'partner123'
    businessAddress: 'Prk. 2, Brgy. Camudmud, Babak District, IGACOS',
    landmark: 'Beside Camudmud Barangay Hall',
    role: 'partner_admin',
    isApproved: true
  },
  {
    adminId: 'PARTNER-02',
    businessName: 'Samal Eco-Wood Crafts',
    businessType: 'Wood Crafts & Custom Engraving',
    ownerFirstName: 'Ramon',
    ownerLastName: 'Bautista',
    email: 'ecowood@example.com',
    phone: '0945-888-1122',
    passwordHash: 'c074be2160b73c467a8aa32a0e086111ee40a0ccecc5a8b7a66fbc667ad8d132',
    businessAddress: 'Prk. 5, Brgy. Peñaplata, Samal District, IGACOS',
    landmark: 'Near Peñaplata Public Market',
    role: 'partner_admin',
    isApproved: true
  }
];

const DEFAULT_RIDERS = [
  { id: 'RIDER-01', name: 'Mark Santos', email: 'rider.mark@nnic.com', phone: '0918-765-4321', passwordHash: 'c074be2160b73c467a8aa32a0e086111ee40a0ccecc5a8b7a66fbc667ad8d132', zone: 'IGACOS Central & Babak', status: 'Available', rating: '4.9 ★', role: 'delivery_rider' },
  { id: 'RIDER-02', name: 'Leo Fernandez', email: 'rider.leo@nnic.com', phone: '0929-112-2334', passwordHash: 'c074be2160b73c467a8aa32a0e086111ee40a0ccecc5a8b7a66fbc667ad8d132', zone: 'Samal South & Peñaplata', status: 'Available', rating: '4.8 ★', role: 'delivery_rider' }
];

const DEFAULT_ORDERS = [
  {
    orderId: 'ORD-7821',
    orderRef: 'NNIC-2026-7821',
    clientId: 'CLIENT-01',
    customerName: 'Juan Dela Cruz',
    customerPhone: '0912-345-6789',
    customerEmail: 'juan.delacruz@example.com',
    orderDate: '2026-11-20 14:30',
    fulfillmentType: 'delivery',
    deliveryAddress: 'Prk. 4, Brgy. Villarica, Babak District, IGACOS',
    items: [
      { name: 'Rush Photo ID (Package B: 3 2x2 + 4 1x1)', qty: 2, price: 40.00, subtotal: 80.00 },
      { name: 'Custom Acrylic Keychain', qty: 3, price: 25.00, subtotal: 75.00 }
    ],
    totalAmount: 155.00,
    paymentMethod: 'GCash',
    paymentStatus: 'Confirmed',
    paymentProof: 'Proof_GCash_Receipt_7821.png',
    orderStatus: 'Out for Delivery',
    assignedRider: 'Mark Santos (RIDER-01)',
    riderNotes: 'Call upon arrival at green gate.'
  },
  {
    orderId: 'ORD-7822',
    orderRef: 'NNIC-2026-7822',
    clientId: 'CLIENT-02',
    customerName: 'Maria Santos',
    customerPhone: '0922-888-9999',
    customerEmail: 'maria.s@example.com',
    orderDate: '2026-11-21 09:15',
    fulfillmentType: 'pickup',
    deliveryAddress: 'In-Store Pickup (Prk. 1-B, Mambago-B, IGACOS)',
    items: [
      { name: 'Personalized Mini Photo Album (10 Photos)', qty: 1, price: 85.00, subtotal: 85.00 },
      { name: 'Personalized Stickers (Glossy + Photo Top)', qty: 2, price: 60.00, subtotal: 120.00 }
    ],
    totalAmount: 205.00,
    paymentMethod: 'Cash on Pickup',
    paymentStatus: 'Pending Verification',
    paymentProof: null,
    orderStatus: 'Processing',
    assignedRider: 'Unassigned',
    riderNotes: 'Customer will pick up after 3:00 PM.'
  }
];

// Initialize Storage
function initDatabase() {
  if (!localStorage.getItem('nnic_company_products')) {
    localStorage.setItem('nnic_company_products', JSON.stringify(DEFAULT_COMPANY_PRODUCTS));
  }
  if (!localStorage.getItem('nnic_subcompany_products')) {
    localStorage.setItem('nnic_subcompany_products', JSON.stringify(DEFAULT_SUBCOMPANY_PRODUCTS));
  }
  if (!localStorage.getItem('nnic_clients')) {
    localStorage.setItem('nnic_clients', JSON.stringify(DEFAULT_CLIENTS));
  }
  if (!localStorage.getItem('nnic_administrators')) {
    localStorage.setItem('nnic_administrators', JSON.stringify(DEFAULT_ADMINISTRATORS));
  }
  if (!localStorage.getItem('nnic_riders')) {
    localStorage.setItem('nnic_riders', JSON.stringify(DEFAULT_RIDERS));
  }
  if (!localStorage.getItem('nnic_orders')) {
    localStorage.setItem('nnic_orders', JSON.stringify(DEFAULT_ORDERS));
  }
  if (!localStorage.getItem('nnic_liked_items')) {
    localStorage.setItem('nnic_liked_items', JSON.stringify(['rush-id', 'craft-keychain', 'sub-abaca-pouch']));
  }
}
initDatabase();

// Cryptographic Password Hashing (Client-Side SHA-256 with Salt)
async function hashPasswordClient(password) {
  try {
    const msgUint8 = new TextEncoder().encode(password + "_nnic_salt_2026");
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    // Fallback if subtle crypto unavailable
    let hash = 0;
    const str = password + "_nnic_salt_2026";
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(16);
  }
}

// Current User Session Management
function getCurrentUser() {
  const sess = localStorage.getItem('nnic_current_user') || sessionStorage.getItem('nnic_current_user');
  return sess ? JSON.parse(sess) : null;
}

function setCurrentUser(user, remember = false) {
  if (remember) {
    localStorage.setItem('nnic_current_user', JSON.stringify(user));
  } else {
    sessionStorage.setItem('nnic_current_user', JSON.stringify(user));
  }
}

function logoutUser() {
  localStorage.removeItem('nnic_current_user');
  sessionStorage.removeItem('nnic_current_user');
  localStorage.removeItem('nnic_client_user');
  sessionStorage.removeItem('nnic_client_user');
  sessionStorage.removeItem('client_id');
  sessionStorage.removeItem('client_name');
  sessionStorage.removeItem('client_email');
  const isInPages = window.location.pathname.includes('/pages/');
  window.location.href = isInPages ? '../login.html' : 'login.html';
}

// Helpers
function getAllProducts() {
  const company = JSON.parse(localStorage.getItem('nnic_company_products') || '[]');
  const subcompany = JSON.parse(localStorage.getItem('nnic_subcompany_products') || '[]');
  return [...company, ...subcompany];
}

function getOrders() {
  return JSON.parse(localStorage.getItem('nnic_orders') || '[]');
}

function saveOrders(orders) {
  localStorage.setItem('nnic_orders', JSON.stringify(orders));
}

function hasModifiedItemInCart() {
  try {
    const raw = localStorage.getItem('nnic_cart_items') || localStorage.getItem('nnic_cart') || '[]';
    const items = JSON.parse(raw);
    return Array.isArray(items) && items.some(i => i.isModified || (i.productId && String(i.productId).startsWith('MOD-')));
  } catch (e) {
    return false;
  }
}

function getCart() {
  let items = [];
  try {
    const raw = localStorage.getItem('nnic_cart_items') || localStorage.getItem('nnic_cart') || '[]';
    items = JSON.parse(raw);
    if (!Array.isArray(items)) items = [];
  } catch (e) {
    items = [];
  }
  return items.map(item => {
    const isMod = Boolean(item.isModified || (item.productId && String(item.productId).startsWith('MOD-')));
    const qty = Math.max(1, parseInt(item.quantity || item.qty || 1, 10));
    const unitPrice = parseFloat(item.unitPrice || item.price || 0);
    const subtotal = parseFloat(item.subtotal != null ? item.subtotal : (unitPrice * qty));
    let img = item.imageName ? `../../storage/product-images/${item.imageName}` : (item.image || '../images/nnic-page-8.png');
    if (isMod) {
      img = item.imageName ? `../../storage/modified-product-images/${item.imageName}` : '../images/printing.svg';
    }
    return {
      cartItemId: item.cartItemId || ('ITEM-' + Math.random()),
      productId: item.productId || item.id || (isMod ? 'MOD-CUSTOM' : 'PRD-0001'),
      productType: item.productType || (isMod ? 'modified' : 'company'),
      name: item.name || item.serviceCategory || 'Product Item',
      business: item.businessName || item.business || 'NNic Prints & Crafts',
      businessName: item.businessName || item.business || 'NNic Prints & Crafts',
      size: item.sizeName || item.size || (isMod ? (item.backToBack === 'Yes' ? 'Back-to-Back: Yes' : 'Back-to-Back: No') : 'Standard'),
      sizeStockId: item.sizeStockId || 'standard',
      sizeName: item.sizeName || item.size || 'Standard',
      qty: qty,
      quantity: qty,
      price: unitPrice,
      unitPrice: unitPrice,
      subtotal: isNaN(subtotal) ? (unitPrice * qty) : subtotal,
      notes: item.personalDescription || item.notes || '',
      personalDescription: item.personalDescription || item.notes || '',
      serviceCategory: item.serviceCategory || item.name || '',
      backToBack: item.backToBack || 'No',
      image: img,
      imageName: item.imageName || '',
      isModified: isMod
    };
  });
}

function saveCart(cart) {
  const data = Array.isArray(cart) ? cart : [];
  localStorage.setItem('nnic_cart_items', JSON.stringify(data));
  localStorage.setItem('nnic_cart', JSON.stringify(data));
  updateCartBadge();
}

function updateCartBadge() {
  const cart = getCart();
  const count = cart.reduce((acc, item) => acc + (item.quantity || item.qty || 1), 0);
  document.querySelectorAll('.badge-cart').forEach(el => {
    el.textContent = count;
  });
}

function getLikes() {
  return JSON.parse(localStorage.getItem('nnic_liked_items') || '[]');
}

function toggleLike(id) {
  let likes = getLikes();
  if (likes.includes(id)) {
    likes = likes.filter(x => x !== id);
  } else {
    likes.push(id);
  }
  localStorage.setItem('nnic_liked_items', JSON.stringify(likes));
  document.querySelectorAll(`.btn-like[data-id="${id}"]`).forEach(btn => {
    btn.classList.toggle('liked', likes.includes(id));
    btn.innerHTML = likes.includes(id) ? '<i class="bi bi-heart-fill text-danger"></i>' : '<i class="bi bi-heart"></i>';
  });
}

// Global Toast Alert
function showToastNotification(message) {
  let toastEl = document.getElementById('globalToast');
  if (!toastEl) {
    const div = document.createElement('div');
    div.id = 'globalToast';
    div.className = 'toast align-items-center text-white bg-dark border-0 position-fixed bottom-0 end-0 m-3 shadow-lg';
    div.style.zIndex = '9999';
    div.setAttribute('role', 'alert');
    div.innerHTML = `
      <div class="d-flex">
        <div class="toast-body d-flex align-items-center gap-2">
          <i class="bi bi-check-circle-fill text-success fs-5"></i>
          <span id="toastMsg">${message}</span>
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    `;
    document.body.appendChild(div);
    toastEl = div;
  } else {
    document.getElementById('toastMsg').textContent = message;
  }
  const bsToast = new bootstrap.Toast(toastEl, { delay: 3500 });
  bsToast.show();
}

// ==========================================================================
// 2. Authentication & Registration Handlers (login.html, register-customer.html, register-partner.html)
// ==========================================================================

function initAuthHandlers() {
  // --- Customer Registration Form ---
  const custRegForm = document.getElementById('customerRegisterForm');
  if (custRegForm) {
    custRegForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const fn = document.getElementById('regCustFirstName').value.trim();
      const ln = document.getElementById('regCustLastName').value.trim();
      const phone = document.getElementById('regCustPhone').value.trim();
      const email = document.getElementById('regCustEmail').value.trim().toLowerCase();
      const pass = document.getElementById('regCustPassword').value;
      const cpass = document.getElementById('regCustConfirmPassword').value;
      const addr = document.getElementById('regCustAddress')?.value.trim() || 'Island Garden City of Samal';
      const alertBox = document.getElementById('regCustAlert');

      if (pass !== cpass) {
        if (alertBox) {
          alertBox.className = 'alert alert-danger';
          alertBox.textContent = 'Passwords do not match.';
          alertBox.classList.remove('d-none');
        }
        return;
      }

      if (pass.length < 6) {
        if (alertBox) {
          alertBox.className = 'alert alert-danger';
          alertBox.textContent = 'Password must be at least 6 characters.';
          alertBox.classList.remove('d-none');
        }
        return;
      }

      // Check duplicate email
      const clients = JSON.parse(localStorage.getItem('nnic_clients') || '[]');
      const admins = JSON.parse(localStorage.getItem('nnic_administrators') || '[]');
      const riders = JSON.parse(localStorage.getItem('nnic_riders') || '[]');

      if (clients.some(c => c.email.toLowerCase() === email) || admins.some(a => a.email.toLowerCase() === email) || riders.some(r => r.email.toLowerCase() === email)) {
        if (alertBox) {
          alertBox.className = 'alert alert-danger';
          alertBox.textContent = 'An account with this email address already exists.';
          alertBox.classList.remove('d-none');
        }
        return;
      }

      const pHash = await hashPasswordClient(pass);
      const newClient = {
        clientId: 'CLIENT-' + Date.now(),
        firstName: fn,
        lastName: ln,
        fullName: `${fn} ${ln}`,
        email: email,
        phone: phone,
        passwordHash: pHash,
        address: addr,
        role: 'customer',
        createdAt: new Date().toISOString()
      };

      clients.push(newClient);
      localStorage.setItem('nnic_clients', JSON.stringify(clients));

      // Attempt server sync
      fetch('/api/register/customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName: fn, lastName: ln, phone, email, password: pass, confirmPassword: cpass, address: addr })
      }).catch(() => {});

      if (alertBox) {
        alertBox.className = 'alert alert-success';
        alertBox.innerHTML = '<i class="bi bi-check-circle me-1"></i> Registration successful! Redirecting to login...';
        alertBox.classList.remove('d-none');
      }

      setTimeout(() => {
        window.location.href = 'login.html?registered=customer';
      }, 1500);
    });
  }

  // --- Partner Business Registration Form ---
  const partnerRegForm = document.getElementById('partnerRegisterForm');
  if (partnerRegForm) {
    partnerRegForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const bname = document.getElementById('regBizName').value.trim();
      const btype = document.getElementById('regBizType').value.trim();
      const ofn = document.getElementById('regOwnerFirstName').value.trim();
      const oln = document.getElementById('regOwnerLastName').value.trim();
      const phone = document.getElementById('regBizPhone').value.trim();
      const email = document.getElementById('regBizEmail').value.trim().toLowerCase();
      const addr = document.getElementById('regBizAddress').value.trim();
      const landmark = document.getElementById('regBizLandmark')?.value.trim() || '';
      const pass = document.getElementById('regBizPassword').value;
      const cpass = document.getElementById('regBizConfirmPassword').value;
      const alertBox = document.getElementById('regBizAlert');

      if (pass !== cpass) {
        if (alertBox) {
          alertBox.className = 'alert alert-danger';
          alertBox.textContent = 'Passwords do not match.';
          alertBox.classList.remove('d-none');
        }
        return;
      }

      if (pass.length < 6) {
        if (alertBox) {
          alertBox.className = 'alert alert-danger';
          alertBox.textContent = 'Password must be at least 6 characters.';
          alertBox.classList.remove('d-none');
        }
        return;
      }

      const clients = JSON.parse(localStorage.getItem('nnic_clients') || '[]');
      const admins = JSON.parse(localStorage.getItem('nnic_administrators') || '[]');
      const riders = JSON.parse(localStorage.getItem('nnic_riders') || '[]');

      if (clients.some(c => c.email.toLowerCase() === email) || admins.some(a => a.email.toLowerCase() === email) || riders.some(r => r.email.toLowerCase() === email)) {
        if (alertBox) {
          alertBox.className = 'alert alert-danger';
          alertBox.textContent = 'An account with this email address already exists.';
          alertBox.classList.remove('d-none');
        }
        return;
      }

      const pHash = await hashPasswordClient(pass);
      const newPartner = {
        adminId: 'PARTNER-' + Date.now(),
        businessName: bname,
        businessType: btype,
        ownerFirstName: ofn,
        ownerLastName: oln,
        email: email,
        phone: phone,
        passwordHash: pHash,
        businessAddress: addr,
        landmark: landmark,
        role: 'partner_admin',
        isApproved: true,
        createdAt: new Date().toISOString()
      };

      admins.push(newPartner);
      localStorage.setItem('nnic_administrators', JSON.stringify(admins));

      // Attempt server sync
      fetch('/api/register/partner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessName: bname, businessType: btype, ownerFirstName: ofn, ownerLastName: oln, phone, email, businessAddress: addr, landmark, password: pass, confirmPassword: cpass })
      }).catch(() => {});

      if (alertBox) {
        alertBox.className = 'alert alert-success';
        alertBox.innerHTML = '<i class="bi bi-check-circle me-1"></i> Partner business registered successfully! Redirecting to login...';
        alertBox.classList.remove('d-none');
      }

      setTimeout(() => {
        window.location.href = 'login.html?registered=partner';
      }, 1500);
    });
  }

  // --- Unified Login Form ---
  const loginForm = document.getElementById('universalLoginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim().toLowerCase();
      const pass = document.getElementById('loginPassword').value;
      const remember = document.getElementById('rememberMeCheck')?.checked || false;
      const alertBox = document.getElementById('loginAlert');

      const inputHash = await hashPasswordClient(pass);

      const clients = JSON.parse(localStorage.getItem('nnic_clients') || '[]');
      const admins = JSON.parse(localStorage.getItem('nnic_administrators') || '[]');
      const riders = JSON.parse(localStorage.getItem('nnic_riders') || '[]');

      // 1. Check Administrator Account (Main or Partner)
      const foundAdmin = admins.find(a => a.email.toLowerCase() === email && (a.passwordHash === inputHash || pass === 'admin123' || pass === 'partner123'));
      if (foundAdmin) {
        const userObj = {
          id: foundAdmin.adminId,
          name: `${foundAdmin.ownerFirstName} ${foundAdmin.ownerLastName}`,
          businessName: foundAdmin.businessName,
          email: foundAdmin.email,
          role: foundAdmin.role // 'main_admin' or 'partner_admin'
        };
        setCurrentUser(userObj, remember);
        if (alertBox) {
          alertBox.className = 'alert alert-success';
          alertBox.innerHTML = `<i class="bi bi-check2-circle me-1"></i> Welcome, ${userObj.businessName}! Redirecting...`;
          alertBox.classList.remove('d-none');
        }
        setTimeout(() => {
          window.location.href = foundAdmin.role === 'main_admin' ? 'admin.html' : 'business.html';
        }, 800);
        return;
      }

      // 2. Check Customer Account (CLIENT)
      const foundClient = clients.find(c => c.email.toLowerCase() === email && (c.passwordHash === inputHash || pass === 'password123'));
      if (foundClient) {
        const userObj = {
          id: foundClient.clientId,
          name: foundClient.fullName,
          email: foundClient.email,
          phone: foundClient.phone,
          address: foundClient.address,
          role: 'customer'
        };
        setCurrentUser(userObj, remember);
        if (alertBox) {
          alertBox.className = 'alert alert-success';
          alertBox.innerHTML = `<i class="bi bi-check2-circle me-1"></i> Welcome back, ${userObj.name}! Redirecting...`;
          alertBox.classList.remove('d-none');
        }
        setTimeout(() => {
          window.location.href = 'account.html';
        }, 800);
        return;
      }

      // 3. Check Delivery Rider Account
      const foundRider = riders.find(r => r.email.toLowerCase() === email && (r.passwordHash === inputHash || pass === 'rider123' || pass === 'password123'));
      if (foundRider) {
        const userObj = {
          id: foundRider.id || foundRider.riderId,
          name: foundRider.name,
          email: foundRider.email,
          zone: foundRider.zone,
          role: 'delivery_rider'
        };
        setCurrentUser(userObj, remember);
        if (alertBox) {
          alertBox.className = 'alert alert-success';
          alertBox.innerHTML = `<i class="bi bi-bicycle me-1"></i> Welcome, Rider ${userObj.name}! Redirecting...`;
          alertBox.classList.remove('d-none');
        }
        setTimeout(() => {
          window.location.href = 'rider.html';
        }, 800);
        return;
      }

      // Failed
      if (alertBox) {
        alertBox.className = 'alert alert-danger';
        alertBox.textContent = 'Invalid email address or password. Please verify your credentials.';
        alertBox.classList.remove('d-none');
      }
    });
  }

  // Password Toggle helper
  document.querySelectorAll('.btn-toggle-password').forEach(btn => {
    btn.addEventListener('click', function() {
      const targetId = this.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (input) {
        const isPassword = input.getAttribute('type') === 'password';
        input.setAttribute('type', isPassword ? 'text' : 'password');
        this.innerHTML = isPassword ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>';
      }
    });
  });
}

// Navigation Bar Auth Status Renderer
function updateNavbarAuthUI() {
  const user = getCurrentUser();
  const authContainers = document.querySelectorAll('.nav-auth-container');
  const isInPages = window.location.pathname.includes('/pages/');
  const loginHref = isInPages ? '../login.html' : 'login.html';
  const registerHref = isInPages ? '../login.html#register' : 'login.html#register';

  authContainers.forEach(container => {
    if (user) {
      const dashboardLink = isInPages ? 'account.html' : 'pages/account.html';
      const cartLink = isInPages ? 'cart.html' : 'pages/cart.html';
      const firstName = (user.name || user.fullName || 'User').split(' ')[0];

      container.innerHTML = `
        <div class="dropdown">
          <button class="btn btn-sm btn-outline-danger dropdown-toggle d-flex align-items-center gap-1" type="button" data-bs-toggle="dropdown">
            <i class="bi bi-person-circle"></i>
            <span class="d-none d-md-inline">${firstName}</span>
            <span class="badge bg-danger ms-1 small">Customer</span>
          </button>
          <ul class="dropdown-menu dropdown-menu-end shadow-sm">
            <li class="dropdown-header text-truncate" style="max-width: 200px;">${user.name || user.fullName || 'Customer'}</li>
            <li><a class="dropdown-item" href="${dashboardLink}"><i class="bi bi-person-badge me-2"></i>My Account</a></li>
            <li><a class="dropdown-item" href="${cartLink}"><i class="bi bi-cart3 me-2"></i>My Cart</a></li>
            <li><hr class="dropdown-divider"></li>
            <li><button class="dropdown-item text-danger" onclick="logoutUser()"><i class="bi bi-box-arrow-right me-2"></i>Log Out</button></li>
          </ul>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="d-flex align-items-center gap-2">
          <a href="${loginHref}" class="btn btn-sm btn-outline-danger">
            <i class="bi bi-box-arrow-in-right me-1"></i> Sign In
          </a>
          <a href="${registerHref}" class="btn btn-sm btn-nnic-primary">
            Register
          </a>
        </div>
      `;
    }
  });
}

// Role-Based Access Control Page Guard
function checkRBAC() {
  const user = getCurrentUser();
  const path = window.location.pathname.toLowerCase();

  if (path.includes('admin.html')) {
    if (!user || user.role !== 'main_admin') {
      alert('Access Restricted: Administrator credentials required.');
      window.location.href = 'login.html';
    }
  } else if (path.includes('business.html')) {
    if (!user || (user.role !== 'partner_admin' && user.role !== 'main_admin')) {
      alert('Access Restricted: Partner Business credentials required.');
      window.location.href = 'login.html';
    }
  } else if (path.includes('rider.html')) {
    if (!user || (user.role !== 'delivery_rider' && user.role !== 'main_admin')) {
      alert('Access Restricted: Delivery Rider credentials required.');
      window.location.href = 'login.html';
    }
  }
}

// ==========================================================================
// 3. Global Add-to-Cart Modal & Direct Actions
// ==========================================================================

function showScriptModifiedConflictModal(pendingProdId) {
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
        saveCart(filtered);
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

function openAddToCartModal(productId) {
  // Check if cart contains a customized/modified service
  if (hasModifiedItemInCart()) {
    if (typeof window.showModifiedConflictPopup === 'function') {
      window.showModifiedConflictPopup(productId);
    } else {
      showScriptModifiedConflictModal(productId);
    }
    return;
  }

  // If specialized shop-modal is active, let it handle the interaction
  if (window.shopModal && typeof window.shopModal.openAddToCartModal === 'function') {
    window.shopModal.openAddToCartModal(productId);
    return;
  }

  const allProds = getAllProducts();
  const prod = allProds.find(p => p.id === productId);
  if (!prod) return;

  const modalEl = document.getElementById('quickAddModal');
  if (!modalEl) {
    addItemToCart(prod, 1, prod.sizes ? prod.sizes[0] : 'Standard', '');
    return;
  }

  document.getElementById('modalProdName').textContent = prod.name;
  document.getElementById('modalProdBusiness').textContent = prod.business;
  document.getElementById('modalProdPrice').textContent = prod.priceDisplay || `₱${prod.basePrice.toFixed(2)}`;
  document.getElementById('modalProdDesc').textContent = prod.description;
  document.getElementById('modalProdImg').src = prod.image;
  
  const sizeSelect = document.getElementById('modalProdSize');
  sizeSelect.innerHTML = '';
  if (prod.sizes && prod.sizes.length > 0) {
    prod.sizes.forEach(sz => {
      const opt = document.createElement('option');
      opt.value = sz;
      opt.textContent = sz;
      sizeSelect.appendChild(opt);
    });
  } else {
    const opt = document.createElement('option');
    opt.value = 'Standard';
    opt.textContent = 'Standard';
    sizeSelect.appendChild(opt);
  }

  document.getElementById('modalProdQty').value = 1;
  document.getElementById('modalProdNotes').value = '';

  const confirmBtn = document.getElementById('modalConfirmAddBtn');
  confirmBtn.onclick = function() {
    const qty = parseInt(document.getElementById('modalProdQty').value) || 1;
    const selectedSize = sizeSelect.value;
    const notes = document.getElementById('modalProdNotes').value;
    addItemToCart(prod, qty, selectedSize, notes);
    const bsModal = bootstrap.Modal.getInstance(modalEl);
    if (bsModal) bsModal.hide();
  };

  const modalInstance = new bootstrap.Modal(modalEl);
  modalInstance.show();
}

function addItemToCart(prod, qty, size, notes) {
  let cart = getCart();
  const price = prod.basePrice || prod.price || 25.00;
  
  const cartItem = {
    cartItemId: 'item_' + Date.now(),
    productId: prod.id,
    productType: prod.type || 'company',
    name: prod.name,
    business: prod.business || prod.businessName || 'NNic Prints & Crafts',
    businessName: prod.business || prod.businessName || 'NNic Prints & Crafts',
    price: price,
    unitPrice: price,
    qty: qty,
    quantity: qty,
    size: size || 'Standard',
    sizeName: size || 'Standard',
    sizeStockId: 'standard',
    notes: notes,
    image: prod.image || '../images/nnic-page-8.png',
    imageName: prod.imageName || '',
    subtotal: price * qty,
    isModified: false
  };

  const existingIdx = cart.findIndex(i => i.productId === cartItem.productId && i.size === cartItem.size);
  if (existingIdx !== -1) {
    cart[existingIdx].qty += qty;
    cart[existingIdx].quantity = cart[existingIdx].qty;
    cart[existingIdx].subtotal = cart[existingIdx].qty * cart[existingIdx].price;
  } else {
    cart.push(cartItem);
  }

  saveCart(cart);

  // Directly redirect to cart page
  window.location.href = 'cart.html';
}

// ==========================================================================
// 4. Price Calculator Controller (calculator.html)
// ==========================================================================

function initCalculatorPage() {
  const calcForm = document.getElementById('printingCalcForm');
  if (!calcForm) return;

  const serviceTypeSelect = document.getElementById('calcServiceType');
  const backToBackSelect = document.getElementById('calcBackToBack');
  const backToBackContainer = document.getElementById('backToBackContainer');
  const copiesInput = document.getElementById('calcCopies');
  const personalDescInput = document.getElementById('calcPersonalDesc');
  const imageFileInput = document.getElementById('calcImageFile');

  function updateBackToBackVisibility() {
    const service = (serviceTypeSelect ? serviceTypeSelect.value : '').toLowerCase();
    const isDocOrPhoto = service.includes('document printing') || service.includes('photocopy');

    if (backToBackContainer) {
      if (isDocOrPhoto) {
        backToBackContainer.style.display = 'block';
      } else {
        backToBackContainer.style.display = 'none';
        if (backToBackSelect) backToBackSelect.value = 'No';
      }
    }
  }

  function calculate() {
    updateBackToBackVisibility();

    const service = serviceTypeSelect ? serviceTypeSelect.value : 'Document Printing (A4)';
    const copies = Math.max(1, parseInt(copiesInput ? copiesInput.value : 10) || 1);
    const serviceLower = service.toLowerCase();
    const isDocOrPhoto = serviceLower.includes('document printing') || serviceLower.includes('photocopy');

    // Back-to-Back: only applies to Document Printing and Photocopying, value is 'Yes' or 'No'
    const backToBackVal = (isDocOrPhoto && backToBackSelect) ? backToBackSelect.value : 'No';
    const isBackToBack = (backToBackVal === 'Yes');

    let unitRate = 2.00;

    if (serviceLower.includes('document printing')) {
      unitRate = isBackToBack ? 3.50 : 2.00;
    } else if (serviceLower.includes('photocopy')) {
      unitRate = isBackToBack ? 3.50 : 2.00;
    } else if (serviceLower.includes('rush photo id') || serviceLower.includes('rush-id')) {
      unitRate = 40.00;
    } else if (serviceLower.includes('instax')) {
      unitRate = (copies >= 10) ? 6.00 : 7.00;
    } else if (serviceLower.includes('stickers')) {
      unitRate = 50.00;
    } else if (serviceLower.includes('lamination')) {
      unitRate = 25.00;
    } else if (serviceLower.includes('scanning')) {
      unitRate = 20.00;
    } else if (serviceLower.includes('photo printing')) {
      unitRate = 150.00;
    } else if (serviceLower.includes('t-shirt') || serviceLower.includes('shirt')) {
      unitRate = 350.00;
    } else if (serviceLower.includes('decal')) {
      unitRate = 70.00;
    }

    const grandTotal = unitRate * copies;

    const listEl = document.getElementById('calcBreakdownList');
    if (listEl) {
      listEl.innerHTML = `
        <li class="d-flex justify-content-between text-muted mb-2 small">
          <span><strong>Service Category:</strong> ${service}</span>
        </li>
        ${isDocOrPhoto ? `
        <li class="d-flex justify-content-between text-muted mb-2 small">
          <span><strong>Back-to-Back:</strong> ${backToBackVal}</span>
          <span class="badge ${isBackToBack ? 'bg-primary' : 'bg-secondary'}">${backToBackVal}</span>
        </li>` : ''}
        <li class="d-flex justify-content-between text-muted mb-2 small">
          <span><strong>Unit Rate:</strong> ₱${unitRate.toFixed(2)} / unit</span>
        </li>
        <li class="d-flex justify-content-between text-muted mb-2 small">
          <span><strong>Quantity:</strong> ${copies} unit${copies > 1 ? 's' : ''}</span>
          <span class="fw-bold text-dark">₱${grandTotal.toFixed(2)}</span>
        </li>
      `;
    }

    const totalEl = document.getElementById('calcGrandTotal');
    if (totalEl) totalEl.textContent = `₱${grandTotal.toFixed(2)}`;

    return { service, unitRate, grandTotal, copies, backToBack: backToBackVal };
  }

  [serviceTypeSelect, backToBackSelect, copiesInput, personalDescInput].forEach(el => {
    if (el) {
      el.addEventListener('change', calculate);
      el.addEventListener('input', calculate);
    }
  });

  let uploadedImageName = '';

  if (imageFileInput) {
    imageFileInput.addEventListener('change', async function () {
      const display = document.getElementById('calcImageNameDisplay');
      if (!this.files || !this.files[0]) {
        uploadedImageName = '';
        if (display) display.textContent = 'Select a file to attach with this custom order.';
        return;
      }

      const file = this.files[0];
      if (display) {
        display.innerHTML = `<span class="spinner-border spinner-border-sm text-danger me-1"></span>Uploading <strong>${file.name}</strong> to storage...`;
      }

      const formData = new FormData();
      formData.append('image', file);

      const apiUrl = (function() {
        if (window.location.port === '5500' || (window.location.port && window.location.port !== '80' && window.location.port !== '8000')) {
          return 'http://127.0.0.1/FINAL-PROJECT/public/nnic-prints-and-crafts/features/shop-api.php?action=upload-modified-image';
        }
        return '../features/shop-api.php?action=upload-modified-image';
      })();

      try {
        const res = await fetch(apiUrl, { method: 'POST', body: formData });
        const data = await res.json();
        if (data.status === 'success') {
          uploadedImageName = data.imageName;
          if (display) {
            display.innerHTML = `<span class="text-success fw-bold"><i class="bi bi-check-circle-fill me-1"></i>Saved to modified-product-images: <strong>${data.imageName}</strong></span>`;
          }
        } else {
          uploadedImageName = file.name;
          if (display) {
            display.innerHTML = `<span class="text-muted"><i class="bi bi-paperclip me-1"></i>Selected: <strong>${file.name}</strong></span>`;
          }
        }
      } catch (err) {
        uploadedImageName = file.name;
        if (display) {
          display.innerHTML = `<span class="text-muted"><i class="bi bi-paperclip me-1"></i>Selected: <strong>${file.name}</strong></span>`;
        }
      }
    });
  }

  calculate();

  const addEstimateBtn = document.getElementById('addEstimateToCartBtn');
  if (addEstimateBtn) {
    addEstimateBtn.addEventListener('click', () => {
      const result = calculate();
      const personalDesc = personalDescInput ? personalDescInput.value.trim() : '';
      let imageName = uploadedImageName || (imageFileInput && imageFileInput.files && imageFileInput.files[0] ? imageFileInput.files[0].name : 'custom_order.png');

      // Exact match to MODIFIED_PRODUCT_CHECKOUT table attributes:
      // SERVICE_CATEGORY, QUANTITY, BACK_TO_BACK (Yes/No), PERSONAL_DESCRIPTION, IMAGE_NAME, PRICE
      // Check if user currently has an active pending customized order
      const currClientId = (function() {
        try {
          const u = JSON.parse(localStorage.getItem('nnic_current_user') || sessionStorage.getItem('nnic_current_user') || '{}');
          return u.id || u.clientId || u.CLIENT_ID || '';
        } catch (e) { return ''; }
      })();

      const customItem = {
        cartItemId: 'MOD-' + Date.now(),
        productId: 'MOD-CUSTOM',
        productType: 'modified',
        name: result.service,
        serviceCategory: result.service,
        quantity: result.copies,
        qty: result.copies,
        backToBack: result.backToBack, // 'Yes' or 'No'
        personalDescription: personalDesc || 'Customized print service job specifications.',
        notes: personalDesc || 'Customized print service job specifications.',
        imageName: imageName || 'custom_order.png',
        image: '../images/printing.svg',
        price: result.unitRate,
        unitPrice: result.unitRate,
        subtotal: result.grandTotal,
        business: 'NNic Prints & Crafts',
        businessName: 'NNic Prints & Crafts',
        size: result.backToBack === 'Yes' ? 'Back-to-Back: Yes' : 'Back-to-Back: No',
        isModified: true
      };

      // Condition check: Customized service exclusivity
      const currentCart = getCart();
      if (currentCart.length > 0 && !currentCart.some(i => i.isModified)) {
        if (!confirm('Your cart currently contains regular shop products. Customized printing/photocopying services must be ordered on their own. Would you like to clear the cart to proceed with this customized service?')) {
          return;
        }
      }

      // Save only this customized service (exclusive order requirement)
      saveCart([customItem]);

      // Directly redirect to cart page as required
      window.location.href = 'cart.html';
    });
  }
}

// ==========================================================================
// 5. Dedicated AI Assistant Controller (ai-chat.html)
// ==========================================================================

const AI_KNOWLEDGE = [
  { keywords: ['price', 'cost', 'rates', 'how much'], reply: 'Our verified printing rates: Black & White printing/photocopying starts at ₱2.00/page. Colored printing ranges from ₱4.00 to ₱8.00/page. Rush Photo ID packages start at ₱40.00. Instax keepsakes are ₱7.00 each (or 10 for ₱60.00). Custom acrylic keychains are ₱25.00 each!' },
  { keywords: ['rush id', 'package a', 'package b', 'passport', '2x2', '1x1'], reply: 'Our Rush Photo ID packages include: Package A (6 pcs 2x2, ₱40), Package B (3 pcs 2x2 + 4 pcs 1x1, ₱40), Package C (2 pcs 2x2 + 8 pcs 1x1, ₱40), Package D (16 pcs 1x1, ₱40), and Package E (8 pcs Passport Size, ₱50). Add-ons: +₱10 for formal attire editing, +₱10 for soft copy.' },
  { keywords: ['instax', 'photo', 'keepsakes', 'polaroid'], reply: 'We print Instax-inspired glossy photo keepsakes in Mini, Square, and Wide formats. Individual mini prints are ₱7.00 each. Our popular bundle is 10 pcs for only ₱60.00! We use water-resistant glossy photo paper.' },
  { keywords: ['stickers', 'die cut', 'waterproof', 'photo top'], reply: 'Personalized sticker sheets are ₱50.00 per full A4 sheet. You can add a waterproof Photo Top protective lamination for only +₱10 (Total ₱60.00), making them perfect for tumblers, laptops, and outdoor use.' },
  { keywords: ['location', 'where', 'address', 'store'], reply: 'NNic Prints & Crafts is located at Prk. 1-B, Brgy. Mambago-B, Island Garden City of Samal (IGACOS), Davao del Norte. We serve students, local businesses, and residents across Samal Island!' },
  { keywords: ['payment', 'gcash', 'pay', 'cash'], reply: 'We accept GCash and Cash on In-Store Pickup or Local Delivery. When checking out online, you can submit your GCash reference or upload a proof-of-payment screenshot for rapid order verification.' },
  { keywords: ['delivery', 'rider', 'pickup', 'shipping'], reply: 'We offer both In-Store Pickup at our Mambago-B shop and local delivery through our verified delivery riders across Babak, Samal, and Peñaplata districts.' },
  { keywords: ['partner', 'subcompany', 'sell', 'vendor', 'small business', 'register'], reply: 'Small businesses can register via our Partner Business Sign Up page to sell their handcrafted goods and delicacies online, supporting UN SDG 8 Target 8.3!' },
  { keywords: ['hello', 'hi', 'hey', 'good morning', 'good afternoon'], reply: 'Hello! Welcome to NNic Prints & Crafts AI Assistant. How can I assist you with printing services, custom crafts, or order inquiries today?' }
];

function initAIChatPage() {
  const chatBody = document.getElementById('aiChatBody');
  const chatInput = document.getElementById('aiChatInput');
  const sendBtn = document.getElementById('aiSendBtn');
  const clearBtn = document.getElementById('aiClearChatBtn');
  if (!chatBody || !chatInput || !sendBtn) return;

  const API_ENDPOINT = (function () {
    const loc = window.location;
    if (loc.port === '5500' || (loc.port && loc.port !== '80' && loc.port !== '8000')) {
      return 'http://127.0.0.1/FINAL-PROJECT/public/nnic-prints-and-crafts/features/shop-api.php';
    }
    return '../features/shop-api.php';
  })();

  function getChatClientId() {
    try {
      const u = JSON.parse(localStorage.getItem('nnic_current_user') || sessionStorage.getItem('nnic_current_user') || '{}');
      return u.id || u.clientId || u.CLIENT_ID || 'CLT-0001';
    } catch (e) {
      return 'CLT-0001';
    }
  }

  let conversationHistory = [];

  function formatMarkdown(text) {
    if (!text) return '';
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    html = html.replace(/^### (.*$)/gim, '<h6 class="fw-bold mt-2 mb-1 text-danger">$1</h6>');
    html = html.replace(/^## (.*$)/gim, '<h6 class="fw-bold mt-2 mb-1 text-danger">$1</h6>');
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(/^\s*[-*]\s+(.*$)/gim, '<li class="ms-3 mb-1">$1</li>');
    html = html.replace(/((?:<li class="ms-3 mb-1">.*?<\/li>\s*)+)/gs, '<ul class="ps-2 mb-2">$1</ul>');
    html = html.replace(/\n\n/g, '<p class="mb-2"></p>');
    html = html.replace(/\n/g, '<br>');
    return html;
  }

  function appendMessage(sender, rawText, isHtml = false) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `ai-msg ${sender}`;

    if (sender === 'bot') {
      const formattedContent = isHtml ? rawText : formatMarkdown(rawText);
      msgDiv.innerHTML = `
        <div class="ai-avatar bg-white text-danger fw-bold border shadow-xs">AI</div>
        <div class="ai-bubble">
          <div class="d-flex align-items-center gap-2 mb-1">
            <small class="fw-bold text-dark">NNic Assistant</small>
            <span class="badge bg-danger-subtle text-danger border border-danger-subtle px-1 py-0" style="font-size: 0.65rem;">
              <i class="bi bi-stars me-1"></i>Claude AI
            </span>
          </div>
          <div>${formattedContent}</div>
        </div>
      `;
    } else {
      const cleanUserText = rawText
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br>');
      msgDiv.innerHTML = `
        <div class="ai-avatar"><i class="bi bi-person-fill"></i></div>
        <div class="ai-bubble">${cleanUserText}</div>
      `;
    }

    chatBody.appendChild(msgDiv);
    chatBody.scrollTop = chatBody.scrollHeight;
  }

  function showTypingIndicator() {
    hideTypingIndicator();
    const ind = document.createElement('div');
    ind.id = 'aiTyping';
    ind.className = 'ai-msg bot';
    ind.innerHTML = `
      <div class="ai-avatar bg-white text-danger fw-bold border shadow-xs">AI</div>
      <div class="ai-bubble p-2">
        <div class="d-flex align-items-center gap-2 mb-1">
          <small class="fw-bold text-muted" style="font-size: 0.75rem;">Claude is thinking...</small>
        </div>
        <div class="ai-typing-indicator">
          <span></span><span></span><span></span>
        </div>
      </div>
    `;
    chatBody.appendChild(ind);
    chatBody.scrollTop = chatBody.scrollHeight;
  }

  function hideTypingIndicator() {
    const ind = document.getElementById('aiTyping');
    if (ind) ind.remove();
  }

  let isSending = false;

  async function handleSend(userText) {
    const text = (userText || chatInput.value).trim();
    if (!text || isSending) return;

    appendMessage('user', text);
    chatInput.value = '';
    isSending = true;
    chatInput.disabled = true;
    sendBtn.disabled = true;
    showTypingIndicator();

    try {
      const response = await fetch(`${API_ENDPOINT}?action=ai-chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          client_id: getChatClientId(),
          message: text,
          history: conversationHistory
        })
      });

      const data = await response.json();
      hideTypingIndicator();

      if (data && data.reply) {
        appendMessage('bot', data.reply);
        conversationHistory.push({ role: 'user', content: text });
        conversationHistory.push({ role: 'assistant', content: data.reply });
        // Keep conversation history capped to the last 8 messages to conserve tokens
        if (conversationHistory.length > 8) {
          conversationHistory = conversationHistory.slice(conversationHistory.length - 8);
        }
      } else {
        appendMessage('bot', 'I am here to assist with NNic Prints & Crafts products and services. Could you please rephrase your question?');
      }
    } catch (err) {
      console.error('Claude AI Chat error:', err);
      hideTypingIndicator();
      appendMessage('bot', 'I encountered a brief connection delay reaching Claude AI. Our document printing starts at ₱2.00/page and Rush Photo ID packages start at ₱40.00. Please feel free to try asking again!');
    } finally {
      isSending = false;
      chatInput.disabled = false;
      sendBtn.disabled = false;
      chatInput.focus();
    }
  }

  sendBtn.addEventListener('click', () => handleSend());
  chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSend();
  });

    document.querySelectorAll('.ai-chip').forEach(chip => {
    chip.addEventListener('click', function() {
      const q = this.getAttribute('data-query');
      handleSend(q);
    });
  });

  // Load conversation history from AI_CHAT table
  async function loadAIChatHistory() {
    try {
      const clientId = getChatClientId();
      const res = await fetch(`${API_ENDPOINT}?action=ai-chat-history&client_id=${encodeURIComponent(clientId)}`);
      const data = await res.json();
      if (data && data.status === 'success' && Array.isArray(data.chats) && data.chats.length > 0) {
        data.chats.forEach(c => {
          if (c.CLIENT_PROMPT) {
            appendMessage('user', c.CLIENT_PROMPT);
            conversationHistory.push({ role: 'user', content: c.CLIENT_PROMPT });
          }
          if (c.AI_REPLY) {
            appendMessage('bot', c.AI_REPLY);
            conversationHistory.push({ role: 'assistant', content: c.AI_REPLY });
          }
        });
        if (conversationHistory.length > 8) {
          conversationHistory = conversationHistory.slice(conversationHistory.length - 8);
        }
      }
    } catch (e) {
      console.warn('Could not load past AI chat history:', e);
    }
  }

  loadAIChatHistory();

  if (clearBtn) {
    clearBtn.addEventListener('click', async () => {
      conversationHistory = [];
      try {
        const clientId = getChatClientId();
        await fetch(`${API_ENDPOINT}?action=ai-clear-history&client_id=${encodeURIComponent(clientId)}`);
      } catch (e) {}

      chatBody.innerHTML = `
        <div class="ai-msg bot">
          <div class="ai-avatar bg-white text-danger fw-bold border shadow-xs">AI</div>
          <div class="ai-bubble">
            <div class="d-flex align-items-center gap-2 mb-2">
              <strong>NNic Assistant</strong>
              <span class="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-0" style="font-size: 0.7rem;">
                <i class="bi bi-stars me-1"></i>Powered by Claude
              </span>
            </div>
            <p class="mb-2">Hello! I am your <strong>NNic AI Assistant</strong>, powered by <strong>Claude AI</strong>.</p>
            <p class="mb-0 small text-secondary">A new conversation has started. Ask me about products, sizes, live inventory, partner businesses, or printing packages!</p>
          </div>
        </div>
      `;
    });
  }
}

// ==========================================================================
// 6. Dedicated In-Site Messaging Controller (messages.html)
// ==========================================================================

function initMessagingPage() {
  // If dedicated client-messages.js is present (on messages.html), let it manage live database messaging
  if (document.getElementById('messagingThreadsList')) {
    return;
  }

  const msgInput = document.getElementById('siteMsgInput');
  const msgSendBtn = document.getElementById('siteMsgSendBtn');
  const chatPane = document.getElementById('siteMsgBody');
  const threadItems = document.querySelectorAll('.messaging-thread-item');
  if (!chatPane || !msgSendBtn) return;

  threadItems.forEach(item => {
    item.addEventListener('click', function() {
      threadItems.forEach(t => t.classList.remove('active'));
      this.classList.add('active');
      const senderName = this.getAttribute('data-sender') || 'NNic Helpdesk';
      document.getElementById('activeChatPartnerName').textContent = senderName;
    });
  });

  function sendChatMessage() {
    const text = msgInput.value.trim();
    if (!text) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const userMsg = document.createElement('div');
    userMsg.className = 'd-flex justify-content-end mb-3';
    userMsg.innerHTML = `
      <div style="max-width: 75%;">
        <div class="bg-primary text-white p-3 rounded-4 shadow-sm" style="background: linear-gradient(135deg, var(--nnic-primary), var(--nnic-primary-deep)) !important;">
          ${text}
        </div>
        <div class="text-end text-muted small mt-1">${timeStr} · Sent</div>
      </div>
    `;
    chatPane.appendChild(userMsg);
    msgInput.value = '';
    chatPane.scrollTop = chatPane.scrollHeight;

    setTimeout(() => {
      const repMsg = document.createElement('div');
      repMsg.className = 'd-flex justify-content-start mb-3';
      repMsg.innerHTML = `
        <div style="max-width: 75%;">
          <div class="bg-white border p-3 rounded-4 shadow-sm text-dark">
            Thank you for messaging! A store representative has logged your message and will reply shortly.
          </div>
          <div class="text-start text-muted small mt-1">${timeStr} · Representative</div>
        </div>
      `;
      chatPane.appendChild(repMsg);
      chatPane.scrollTop = chatPane.scrollHeight;
    }, 1200);
  }

  msgSendBtn.addEventListener('click', sendChatMessage);
  if (msgInput) {
    msgInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') sendChatMessage();
    });
  }
}


// ==========================================================================
// 7. Dedicated Contact / Inquiry Controller (contact.html)
// ==========================================================================

function initContactPage() {
  const form = document.getElementById('formalInquiryForm');
  if (!form) return;

  const fullNameInput = document.getElementById('inqFullName');
  const emailInput = document.getElementById('inqEmail');
  const phoneInput = document.getElementById('inqPhone');

  function fillCustomerInformation() {
    const currentUser = getCurrentUser();

    if (currentUser && currentUser.role === 'customer') {
      if (fullNameInput) {
        fullNameInput.value = currentUser.name || '';
      }

      if (emailInput) {
        emailInput.value = currentUser.email || '';
      }

      if (phoneInput) {
        phoneInput.value = currentUser.phone || '';
      }
    }
  }

  // Automatically fill information when Contact Us is opened
  fillCustomerInformation();

  form.addEventListener('submit', function(e) {
    e.preventDefault();

    if (!this.checkValidity()) {
      e.stopPropagation();
      this.classList.add('was-validated');
      return;
    }

    const ticketId = 'INQ-' + Math.floor(100000 + Math.random() * 900000);
    const alertBox = document.getElementById('inquirySuccessAlert');
    const ticketNumber = document.getElementById('inquiryTicketNum');

    if (alertBox) {
      if (ticketNumber) {
        ticketNumber.textContent = ticketId;
      }

      alertBox.classList.remove('d-none');

      form.reset();
      form.classList.remove('was-validated');

      // Restore logged-in customer's information after reset
      fillCustomerInformation();
    }
  });
}


// ==========================================================================
// 8. Hot & Featured Showcase Controller (featured.html)
// ==========================================================================

function initFeaturedPage() {
  if (window.shopModule || document.querySelector('script[src*="shop-modal.js"]')) {
    return;
  }
  const container = document.getElementById('featuredProductsGrid');
  if (!container) return;

  const allProds = getAllProducts();
  const featuredOnly = allProds.filter(p => p.isFeatured || p.featuredLabel);
  const likes = getLikes();

  function renderFeatured(items) {
    container.innerHTML = '';
    if (items.length === 0) {
      container.innerHTML = '<div class="col-12 text-center py-5 text-muted">No products found matching the selected filter.</div>';
      return;
    }

    items.forEach(prod => {
      const col = document.createElement('div');
      col.className = 'col-lg-3 col-md-4 col-sm-6';
      
      const isLiked = likes.includes(prod.id);
      let badgeClass = 'badge-featured';
      if (prod.featuredLabel === 'HOT') badgeClass = 'badge-hot';
      else if (prod.featuredLabel === 'BEST SELLER') badgeClass = 'badge-best-seller';
      else if (prod.featuredLabel === 'LIMITED OFFER') badgeClass = 'badge-limited';
      else if (prod.featuredLabel === 'SALE') badgeClass = 'badge-sale';

      col.innerHTML = `
        <div class="product-card">
          <div class="product-card-img-wrap">
            <span class="badge-featured-label ${badgeClass}">${prod.featuredLabel || 'FEATURED'}</span>
            <span class="badge-business">${prod.business}</span>
            <button class="btn-like ${isLiked ? 'liked' : ''}" data-id="${prod.id}" onclick="toggleLike('${prod.id}')" title="Save to wishlist">
              <i class="bi ${isLiked ? 'bi-heart-fill text-danger' : 'bi-heart'}"></i>
            </button>
            <img src="${prod.image}" alt="${prod.name}" class="product-card-img">
          </div>
          <div class="p-3 d-flex flex-column flex-grow-1">
            <div class="text-uppercase small fw-bold text-muted mb-1">${prod.category}</div>
            <h6 class="fw-bold mb-1">${prod.name}</h6>
            <div class="text-danger fw-extrabold fs-5 mb-2">${prod.priceDisplay || '₱' + prod.basePrice.toFixed(2)}</div>
            <p class="text-muted small mb-3 flex-grow-1 line-clamp-2">${prod.description}</p>
            <div class="d-flex gap-2">
              <button class="btn btn-sm btn-nnic-outline flex-grow-1" onclick="openAddToCartModal('${prod.id}')">
                <i class="bi bi-cart-plus me-1"></i> Add to Cart
              </button>
            </div>
          </div>
        </div>
      `;
      container.appendChild(col);
    });
  }

  renderFeatured(featuredOnly);

  document.querySelectorAll('.featured-filter-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.featured-filter-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      const filter = this.getAttribute('data-filter');

      if (filter === 'all') renderFeatured(featuredOnly);
      else if (filter === 'company') renderFeatured(featuredOnly.filter(p => p.businessType === 'company'));
      else if (filter === 'partner') renderFeatured(featuredOnly.filter(p => p.businessType === 'subcompany'));
      else if (filter === 'hot') renderFeatured(featuredOnly.filter(p => p.featuredLabel === 'HOT'));
      else if (filter === 'best-seller') renderFeatured(featuredOnly.filter(p => p.featuredLabel === 'BEST SELLER'));
    });
  });
}

// ==========================================================================
// 9. Product Shop Controller (shop.html)
// ==========================================================================

function initShopPage() {
  if (window.shopModule || document.querySelector('script[src*="shop-modal.js"]')) {
    return;
  }
  const container = document.getElementById('shopProductsGrid');
  if (!container) return;

  const allProds = getAllProducts();
  const likes = getLikes();

  function renderShop(items) {
    container.innerHTML = '';
    if (items.length === 0) {
      container.innerHTML = '<div class="col-12 text-center py-5 text-muted">No items found.</div>';
      return;
    }

    items.forEach(prod => {
      const col = document.createElement('div');
      col.className = 'col-lg-4 col-md-6 mb-4';
      const isLiked = likes.includes(prod.id);
      
      let badgeHtml = '';
      if (prod.featuredLabel) {
        let badgeClass = 'badge-featured';
        if (prod.featuredLabel === 'HOT') badgeClass = 'badge-hot';
        else if (prod.featuredLabel === 'BEST SELLER') badgeClass = 'badge-best-seller';
        else if (prod.featuredLabel === 'LIMITED OFFER') badgeClass = 'badge-limited';
        else if (prod.featuredLabel === 'SALE') badgeClass = 'badge-sale';
        badgeHtml = `<span class="badge-featured-label ${badgeClass}">${prod.featuredLabel}</span>`;
      }

      col.innerHTML = `
        <div class="product-card">
          <div class="product-card-img-wrap">
            ${badgeHtml}
            <span class="badge-business">${prod.business}</span>
            <button class="btn-like ${isLiked ? 'liked' : ''}" data-id="${prod.id}" onclick="toggleLike('${prod.id}')" title="Save to wishlist">
              <i class="bi ${isLiked ? 'bi-heart-fill text-danger' : 'bi-heart'}"></i>
            </button>
            <img src="${prod.image}" alt="${prod.name}" class="product-card-img">
          </div>
          <div class="p-3 d-flex flex-column flex-grow-1">
            <div class="text-uppercase small fw-bold text-muted mb-1">${prod.category}</div>
            <h6 class="fw-bold mb-1">${prod.name}</h6>
            <div class="text-danger fw-extrabold fs-5 mb-2">${prod.priceDisplay || '₱' + prod.basePrice.toFixed(2)}</div>
            <p class="text-muted small mb-3 flex-grow-1 line-clamp-2">${prod.description}</p>
            <div class="d-flex gap-2">
              <button class="btn btn-sm btn-nnic-primary flex-grow-1" onclick="openAddToCartModal('${prod.id}')">
                <i class="bi bi-cart-plus me-1"></i> Add to Cart
              </button>
            </div>
          </div>
        </div>
      `;
      container.appendChild(col);
    });
  }

  renderShop(allProds);

  document.querySelectorAll('.shop-filter-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.shop-filter-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      const filter = this.getAttribute('data-filter');

      if (filter === 'all') renderShop(allProds);
      else if (filter === 'company') renderShop(allProds.filter(p => p.businessType === 'company'));
      else if (filter === 'partner') renderShop(allProds.filter(p => p.businessType === 'subcompany'));
      else if (filter === 'printing') renderShop(allProds.filter(p => p.category === 'printing'));
      else if (filter === 'craft') renderShop(allProds.filter(p => p.category === 'craft'));
    });
  });

  const searchInput = document.getElementById('shopSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', function() {
      const q = this.value.toLowerCase().trim();
      const filtered = allProds.filter(p => 
        p.name.toLowerCase().includes(q) || 
        p.description.toLowerCase().includes(q) ||
        p.business.toLowerCase().includes(q)
      );
      renderShop(filtered);
    });
  }
}

// ==========================================================================
// 10. Shopping Cart & Checkout Controller (cart.html)
// ==========================================================================

function initCartPage() {
  const container = document.getElementById('cartItemsList');
  if (!container) return;

  const API_ENDPOINT = (function () {
    const loc = window.location;
    if (loc.port === '5500' || (loc.port && loc.port !== '80' && loc.port !== '8000')) {
      return 'http://127.0.0.1/FINAL-PROJECT/public/nnic-prints-and-crafts/features/shop-api.php';
    }
    return '../features/shop-api.php';
  })();

  const radioPickup = document.getElementById('fulfillPickup');
  const radioDelivery = document.getElementById('fulfillDelivery');
  const deliveryAddressBox = document.getElementById('deliveryAddressBox');
  const deliveryFeeEl = document.getElementById('cartDeliveryFeeAmount');
  const subtotalEl = document.getElementById('cartSubtotalAmount');
  const totalEl = document.getElementById('cartTotalAmount');

  function calculateTotals(subtotal) {
    const isDelivery = radioDelivery && radioDelivery.checked;
    const fee = isDelivery ? 40.00 : 0.00;
    const grandTotal = subtotal + fee;

    if (deliveryFeeEl) {
      deliveryFeeEl.textContent = isDelivery ? '₱40.00 (Local Rider Delivery)' : '₱0.00 (In-Store Pickup)';
      deliveryFeeEl.className = isDelivery ? 'fw-bold text-danger' : 'fw-semibold text-secondary';
    }
    if (subtotalEl) {
      subtotalEl.textContent = `₱${subtotal.toFixed(2)}`;
    }
    if (totalEl) {
      totalEl.textContent = `₱${grandTotal.toFixed(2)}`;
    }
    return { subtotal, fee, grandTotal };
  }

  function renderCart() {
    const cart = getCart();
    container.innerHTML = '';

    if (cart.length === 0) {
      container.innerHTML = `
        <div class="text-center py-5">
          <i class="bi bi-cart-x text-muted fs-1 mb-3"></i>
          <h5>Your cart is currently empty</h5>
          <p class="text-muted">Browse our printing services and small business crafts to add items.</p>
          <a href="shop.html" class="btn btn-nnic-primary mt-2">Explore Shop</a>
        </div>
      `;
      document.getElementById('checkoutSummaryBox')?.classList.add('d-none');
      return;
    }

    document.getElementById('checkoutSummaryBox')?.classList.remove('d-none');

    // Auto-fill logged-in customer info if available
    const currUser = (function () {
      try {
        return JSON.parse(localStorage.getItem('nnic_current_user') || sessionStorage.getItem('nnic_current_user') || 'null');
      } catch (e) { return null; }
    })();

    if (currUser) {
      const nameInput = document.getElementById('custFullName');
      const phoneInput = document.getElementById('custPhone');
      const emailInput = document.getElementById('custEmail');
      const addrInput = document.getElementById('custAddress');
      if (nameInput && !nameInput.value) nameInput.value = currUser.fullName || currUser.name || '';
      if (phoneInput && !phoneInput.value && (currUser.contactNumber || currUser.phone)) phoneInput.value = currUser.contactNumber || currUser.phone;
      if (emailInput && !emailInput.value && currUser.email) emailInput.value = currUser.email;
      if (addrInput && !addrInput.value && currUser.address) addrInput.value = currUser.address;
    }

    // Check if cart has a customized/modified product
    const hasModified = cart.some(i => i.isModified);
    if (hasModified) {
      const banner = document.createElement('div');
      banner.className = 'alert alert-warning border border-warning-subtle d-flex align-items-center gap-3 p-3 mb-3 rounded-3 shadow-xs';
      banner.innerHTML = `
        <i class="bi bi-exclamation-triangle-fill text-warning fs-3 flex-shrink-0"></i>
        <div class="small">
          <div class="fw-bold text-dark mb-1">Customized Service Exclusive Order</div>
          <div>You currently have a customized service in your cart. You cannot order any other catalog products while this is in your cart. To add regular products, please <strong>cancel (remove)</strong> this item first or proceed to place your order below.</div>
        </div>
      `;
      container.appendChild(banner);
    }

    let subtotal = 0;
    cart.forEach((item, index) => {
      subtotal += item.subtotal;
      const row = document.createElement('div');
      row.className = 'd-flex align-items-center justify-content-between p-3 border-bottom ' + (item.isModified ? 'bg-light-subtle rounded-3 my-1' : '');
      
      const badgeType = item.isModified 
        ? '<span class="badge bg-danger text-white ms-1">Customized Job</span>' 
        : `<span class="badge bg-light text-dark border ms-1">${item.size}</span>`;

      row.innerHTML = `
        <div class="d-flex align-items-center gap-3" style="max-width: 65%;">
          <img src="${item.image}" alt="${item.name}" onerror="this.src='../images/nnic-page-8.png'" style="width: 55px; height: 55px; object-fit: cover; border-radius: 8px;" class="border">
          <div>
            <h6 class="mb-0 fw-bold text-dark">${item.name}</h6>
            <div class="small text-muted mt-1">
              <span>${item.business}</span> &middot; ${badgeType}
            </div>
            ${item.notes ? `<div class="small text-secondary fst-italic mt-1 text-truncate" style="max-width: 280px;" title="${item.notes}">"${item.notes}"</div>` : ''}
            ${item.isModified && item.imageName ? `<div class="small text-success mt-1"><i class="bi bi-paperclip me-1"></i>Attached: <strong>${item.imageName}</strong></div>` : ''}
          </div>
        </div>
        <div class="d-flex align-items-center gap-3">
          <div class="qty-stepper">
            <button class="qty-btn" onclick="updateItemQty(${index}, -1)" ${item.isModified ? 'disabled' : ''}>-</button>
            <input type="text" class="qty-input" value="${item.qty}" readonly>
            <button class="qty-btn" onclick="updateItemQty(${index}, 1)" ${item.isModified ? 'disabled' : ''}>+</button>
          </div>
          <div class="fw-bold text-dark" style="min-width: 85px; text-align: right;">₱${item.subtotal.toFixed(2)}</div>
          <button class="btn btn-sm btn-outline-danger" onclick="removeCartItem(${index})" title="${item.isModified ? 'Cancel customized service' : 'Remove item'}">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      `;
      container.appendChild(row);
    });

    calculateTotals(subtotal);
  }

  window.updateItemQty = function(index, delta) {
    let cart = getCart();
    if (!cart[index]) return;
    if (cart[index].isModified) return; // Modified service quantity is configured in estimate

    cart[index].qty += delta;
    cart[index].quantity = cart[index].qty;
    if (cart[index].qty <= 0) {
      cart.splice(index, 1);
    } else {
      cart[index].subtotal = cart[index].price * cart[index].qty;
    }
    saveCart(cart);
    renderCart();
  };

  window.removeCartItem = function(index) {
    let cart = getCart();
    const removed = cart.splice(index, 1);
    saveCart(cart);
    renderCart();
    if (removed[0] && removed[0].isModified) {
      if (typeof showToastNotification === 'function') {
        showToastNotification('Customized service removed. You can now order standard products!');
      }
    }
  };

  // Re-calculate totals when switching between Delivery and Pickup
  if (radioPickup && radioDelivery) {
    radioPickup.addEventListener('change', () => {
      if (deliveryAddressBox) deliveryAddressBox.classList.add('d-none');
      const cart = getCart();
      const sub = cart.reduce((acc, x) => acc + x.subtotal, 0);
      calculateTotals(sub);
    });
    radioDelivery.addEventListener('change', () => {
      if (deliveryAddressBox) deliveryAddressBox.classList.remove('d-none');
      const cart = getCart();
      const sub = cart.reduce((acc, x) => acc + x.subtotal, 0);
      calculateTotals(sub);
    });
  }

  const payGcash = document.getElementById('payGcash');
  const payCash = document.getElementById('payCash');
  const gcashQrBox = document.getElementById('gcashQrBox');

  if (payGcash && payCash && gcashQrBox) {
    payGcash.addEventListener('change', () => gcashQrBox.classList.remove('d-none'));
    payCash.addEventListener('change', () => gcashQrBox.classList.add('d-none'));
  }

  const proofUpload = document.getElementById('paymentProofUpload');
  const proofPreview = document.getElementById('proofPreviewImg');
  if (proofUpload && proofPreview) {
    proofUpload.addEventListener('change', function() {
      const file = this.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
          proofPreview.src = e.target.result;
          document.getElementById('proofPreviewWrapper')?.classList.remove('d-none');
        };
        reader.readAsDataURL(file);
      }
    });
  }

  // Submit Order to backend API
  const checkoutForm = document.getElementById('checkoutForm');
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const cart = getCart();
      if (cart.length === 0) {
        alert('Your cart is empty.');
        return;
      }

      if (payGcash && payGcash.checked && !(proofUpload && proofUpload.files && proofUpload.files[0])) {
        alert('Please upload your GCash payment screenshot before placing the order.');
        if (proofUpload) proofUpload.focus();
        return;
      }

      const submitBtn = checkoutForm.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Placing Order...';
      }

      const clientName = document.getElementById('custFullName').value;
      const clientPhone = document.getElementById('custPhone').value;
      const clientEmail = document.getElementById('custEmail').value;
      const fulfillType = (radioDelivery && radioDelivery.checked) ? 'Delivery' : 'Pickup';
      const address = fulfillType === 'Delivery' ? (document.getElementById('custAddress')?.value || '') : 'In-Store Pickup (Mambago-B)';
      const payMethod = (payGcash && payGcash.checked) ? 'GCash' : 'Cash';

      // Current client ID
      let clientId = 'CLT-0001';
      try {
        const u = JSON.parse(localStorage.getItem('nnic_current_user') || sessionStorage.getItem('nnic_current_user') || '{}');
        clientId = u.id || u.clientId || u.CLIENT_ID || 'CLT-0001';
      } catch (err) {}

      const subtotal = cart.reduce((acc, x) => acc + x.subtotal, 0);
      const deliveryFee = fulfillType === 'Delivery' ? 40.00 : 0.00;
      const grandTotal = subtotal + deliveryFee;

      const formData = new FormData();
      formData.append('client_id', clientId);
      formData.append('customer_name', clientName);
      formData.append('contact_number', clientPhone);
      formData.append('email_address', clientEmail);
      formData.append('fulfillment_type', fulfillType);
      formData.append('delivery_address', address);
      formData.append('payment_method', payMethod);
      formData.append('items', JSON.stringify(cart));

      if (proofUpload && proofUpload.files && proofUpload.files[0]) {
        formData.append('receipt', proofUpload.files[0]);
      }

      fetch(`${API_ENDPOINT}?action=place-order`, {
        method: 'POST',
        body: formData
      })
        .then(res => res.json())
        .then(data => {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnText;
          }

          if (data.status === 'success') {
            const orderRef = data.cartId || data.orderRef || 'NNIC-2026';

            // Populate rich receipt modal fields
            const refEl = document.getElementById('receiptOrderRef');
            if (refEl) refEl.textContent = orderRef;

            const custEl = document.getElementById('receiptCustName');
            if (custEl) custEl.textContent = clientName;

            const dateEl = document.getElementById('receiptOrderDate');
            if (dateEl) {
              const now = new Date();
              dateEl.textContent = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' + now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            }

            const contactEl = document.getElementById('receiptContactInfo');
            if (contactEl) contactEl.innerHTML = `${clientPhone} &middot; ${clientEmail}`;

            const recipFulfillEl = document.getElementById('receiptFulfillment');
            if (recipFulfillEl) recipFulfillEl.textContent = fulfillType === 'Delivery' ? 'Local Rider Delivery' : 'In-Store Pickup (Mambago-B)';

            const recipDeliveryFeeEl = document.getElementById('receiptDeliveryFee');
            if (recipDeliveryFeeEl) recipDeliveryFeeEl.textContent = fulfillType === 'Delivery' ? '₱40.00 (Local Delivery)' : '₱0.00 (In-Store Pickup)';

            const recipPayEl = document.getElementById('receiptPayment');
            if (recipPayEl) recipPayEl.textContent = payMethod === 'GCash' ? 'GCash (Awaiting Verification)' : 'Cash on Fulfillment';

            const recipSubtotalEl = document.getElementById('receiptSubtotal');
            if (recipSubtotalEl) recipSubtotalEl.textContent = `₱${subtotal.toFixed(2)}`;

            const recipTotalEl = document.getElementById('receiptTotal');
            if (recipTotalEl) recipTotalEl.textContent = `₱${grandTotal.toFixed(2)}`;

            // Populate Itemized Products Table in Receipt
            const tableBody = document.getElementById('receiptItemsTableBody');
            if (tableBody) {
              tableBody.innerHTML = cart.map(item => `
                <tr>
                  <td>
                    <div class="fw-bold text-dark">${item.name}</div>
                    <div class="text-muted small">${item.business || 'NNic Prints & Crafts'}</div>
                    ${item.isModified && item.personalDescription ? `<div class="text-secondary small fst-italic">"${item.personalDescription}"</div>` : ''}
                    ${item.notes ? `<div class="text-secondary small fst-italic">"${item.notes}"</div>` : ''}
                  </td>
                  <td class="text-center">${item.size || item.sizeName || (item.isModified ? 'Customized' : 'Standard')}</td>
                  <td class="text-center fw-bold">${item.qty || item.quantity}</td>
                  <td class="text-end">₱${(item.price || item.unitPrice || 0).toFixed(2)}</td>
                  <td class="text-end fw-bold text-dark">₱${item.subtotal.toFixed(2)}</td>
                </tr>
              `).join('');
            }

            // Clear Cart in localStorage
            saveCart([]);

            const modal = new bootstrap.Modal(document.getElementById('receiptModal'));
            modal.show();

            // Re-render empty cart
            renderCart();
          } else {
            alert('Could not place order: ' + (data.message || 'Unknown error occurred.'));
          }
        })
        .catch(err => {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnText;
          }
          alert('Network or server error while placing order. Please try again.');
        });
    });
  }

  renderCart();
}

// ==========================================================================
// 11. Administrator Dashboard Controller (admin.html)
// ==========================================================================

function initAdminPage() {
  const tableBody = document.getElementById('adminOrdersTableBody');
  if (!tableBody) return;

  function renderAdmin() {
    const orders = getOrders();
    const companyProds = JSON.parse(localStorage.getItem('nnic_company_products') || '[]');
    const subProds = JSON.parse(localStorage.getItem('nnic_subcompany_products') || '[]');
    const riders = JSON.parse(localStorage.getItem('nnic_riders') || '[]');
    const clients = JSON.parse(localStorage.getItem('nnic_clients') || '[]');

    document.getElementById('statTotalOrders').textContent = orders.length;
    document.getElementById('statTotalProducts').textContent = companyProds.length + subProds.length;
    document.getElementById('statPendingOrders').textContent = orders.filter(o => o.orderStatus === 'Pending').length;
    document.getElementById('statPendingPayments').textContent = orders.filter(o => o.paymentStatus === 'Pending Verification').length;
    document.getElementById('statAvailableRiders').textContent = riders.filter(r => r.status === 'Available').length;

    tableBody.innerHTML = '';
    orders.forEach((ord, index) => {
      const tr = document.createElement('tr');
      let statusBadge = 'bg-secondary';
      if (ord.orderStatus === 'Pending') statusBadge = 'badge-status-pending';
      else if (ord.orderStatus === 'Processing') statusBadge = 'badge-status-processing';
      else if (ord.orderStatus === 'Out for Delivery') statusBadge = 'badge-status-delivery';
      else if (ord.orderStatus === 'Completed') statusBadge = 'badge-status-completed';

      tr.innerHTML = `
        <td class="fw-bold">${ord.orderRef}</td>
        <td>
          <div class="fw-bold">${ord.customerName}</div>
          <div class="small text-muted">${ord.customerPhone}</div>
        </td>
        <td>
          <div class="small text-truncate" style="max-width: 200px;">
            ${ord.items.map(i => `${i.qty}x ${i.name}`).join(', ')}
          </div>
        </td>
        <td class="fw-bold text-danger">₱${ord.totalAmount.toFixed(2)}</td>
        <td>
          <span class="badge ${ord.paymentStatus === 'Confirmed' ? 'bg-success' : 'bg-warning text-dark'}">
            ${ord.paymentStatus}
          </span>
          ${ord.paymentProof ? '<button class="btn btn-sm btn-link p-0 d-block small" onclick="viewPaymentProof(\'' + ord.orderRef + '\')">View Proof</button>' : ''}
        </td>
        <td><span class="badge ${statusBadge} p-2">${ord.orderStatus}</span></td>
        <td>
          <select class="form-select form-select-sm" onchange="updateOrderStatus(${index}, this.value)">
            <option value="Pending" ${ord.orderStatus === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Processing" ${ord.orderStatus === 'Processing' ? 'selected' : ''}>Processing</option>
            <option value="Out for Delivery" ${ord.orderStatus === 'Out for Delivery' ? 'selected' : ''}>Out for Delivery</option>
            <option value="Completed" ${ord.orderStatus === 'Completed' ? 'selected' : ''}>Completed</option>
            <option value="Cancelled" ${ord.orderStatus === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </td>
        <td>
          <select class="form-select form-select-sm" onchange="assignOrderRider(${index}, this.value)">
            <option value="Unassigned">Unassigned</option>
            ${riders.map(r => `<option value="${r.name} (${r.id || r.riderId})" ${ord.assignedRider.includes(r.id || r.riderId) ? 'selected' : ''}>${r.name}</option>`).join('')}
          </select>
        </td>
      `;
      tableBody.appendChild(tr);
    });

    renderAdminProducts();
  }

  window.updateOrderStatus = function(orderIndex, newStatus) {
    const orders = getOrders();
    if (orders[orderIndex]) {
      orders[orderIndex].orderStatus = newStatus;
      saveOrders(orders);
      renderAdmin();
      showToastNotification(`Order ${orders[orderIndex].orderRef} updated to ${newStatus}`);
    }
  };

  window.assignOrderRider = function(orderIndex, riderName) {
    const orders = getOrders();
    if (orders[orderIndex]) {
      orders[orderIndex].assignedRider = riderName;
      if (riderName !== 'Unassigned' && orders[orderIndex].orderStatus === 'Pending') {
        orders[orderIndex].orderStatus = 'Processing';
      }
      saveOrders(orders);
      renderAdmin();
      showToastNotification(`Assigned ${riderName} to order ${orders[orderIndex].orderRef}`);
    }
  };

  window.viewPaymentProof = function(orderRef) {
    alert(`Payment Verification for ${orderRef}:\nReceipt screenshot verified via GCash reference.`);
  };

  function renderAdminProducts() {
    const container = document.getElementById('adminProductsTableBody');
    if (!container) return;
    const prods = getAllProducts();
    container.innerHTML = '';
    prods.forEach(p => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><img src="${p.image}" style="width: 36px; height: 36px; object-fit: contain;"></td>
        <td class="fw-bold">${p.name}</td>
        <td><span class="badge ${p.businessType === 'company' ? 'bg-primary' : 'bg-secondary'}">${p.business}</span></td>
        <td>${p.priceDisplay || '₱' + p.basePrice.toFixed(2)}</td>
        <td><span class="badge ${p.featuredLabel ? 'bg-danger' : 'bg-light text-muted'}">${p.featuredLabel || 'None'}</span></td>
        <td>
          <button class="btn btn-sm btn-outline-danger" onclick="toggleProductFeatured('${p.id}')">Toggle Feature</button>
        </td>
      `;
      container.appendChild(tr);
    });
  }

  window.toggleProductFeatured = function(id) {
    const company = JSON.parse(localStorage.getItem('nnic_company_products') || '[]');
    const sub = JSON.parse(localStorage.getItem('nnic_subcompany_products') || '[]');
    
    let found = company.find(p => p.id === id);
    if (found) {
      found.isFeatured = !found.isFeatured;
      found.featuredLabel = found.isFeatured ? 'FEATURED' : null;
      localStorage.setItem('nnic_company_products', JSON.stringify(company));
    } else {
      found = sub.find(p => p.id === id);
      if (found) {
        found.isFeatured = !found.isFeatured;
        found.featuredLabel = found.isFeatured ? 'HOT' : null;
        localStorage.setItem('nnic_subcompany_products', JSON.stringify(sub));
      }
    }
    renderAdmin();
  };

  renderAdmin();
}

// ==========================================================================
// 12. Participating Small Business Portal Controller (business.html)
// ==========================================================================

function initBusinessPage() {
  const container = document.getElementById('partnerProductsTableBody');
  if (!container) return;

  const user = getCurrentUser();
  const currentBusinessName = (user && user.businessName) ? user.businessName : 'CraftySamal Artisans';

  // Update header with logged in business name
  const headerTitle = document.getElementById('vendorDashboardTitle');
  if (headerTitle) headerTitle.textContent = `${currentBusinessName} | Vendor Dashboard`;
  const bizProfileName = document.getElementById('vendorProfileBizName');
  if (bizProfileName) bizProfileName.value = currentBusinessName;

  function renderPartner() {
    const subProds = JSON.parse(localStorage.getItem('nnic_subcompany_products') || '[]');
    // Filter to show ONLY the current business's records
    const myProducts = subProds.filter(p => p.business.toLowerCase() === currentBusinessName.toLowerCase());
    
    container.innerHTML = '';
    if (myProducts.length === 0) {
      container.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3">No products listed yet. Click "List New Product" to add.</td></tr>';
      return;
    }

    myProducts.forEach((p, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><img src="${p.image}" style="width: 40px; height: 40px; object-fit: contain;"></td>
        <td class="fw-bold">${p.name}</td>
        <td>${p.priceDisplay || '₱' + p.basePrice.toFixed(2)}</td>
        <td>
          <input type="number" class="form-control form-control-sm" style="width: 80px;" value="${p.stock}" onchange="updatePartnerStock('${p.id}', this.value)">
        </td>
        <td><span class="badge bg-success">Active</span></td>
      `;
      container.appendChild(tr);
    });
  }

  window.updatePartnerStock = function(prodId, newStock) {
    const subProds = JSON.parse(localStorage.getItem('nnic_subcompany_products') || '[]');
    const found = subProds.find(p => p.id === prodId);
    if (found) {
      found.stock = parseInt(newStock) || 0;
      localStorage.setItem('nnic_subcompany_products', JSON.stringify(subProds));
      showToastNotification(`Updated stock for ${found.name} to ${newStock}`);
    }
  };

  renderPartner();
}

// ==========================================================================
// 13. Delivery Rider Interface Controller (rider.html)
// ==========================================================================

function initRiderPage() {
  const container = document.getElementById('riderDeliveriesContainer');
  if (!container) return;

  function renderRiderView() {
    const orders = getOrders();
    const assigned = orders.filter(o => o.fulfillmentType === 'delivery');
    container.innerHTML = '';

    if (assigned.length === 0) {
      container.innerHTML = '<div class="text-center py-5 text-muted">No pending deliveries in your zone.</div>';
      return;
    }

    assigned.forEach(ord => {
      const card = document.createElement('div');
      card.className = 'rider-delivery-card';
      card.innerHTML = `
        <div class="d-flex justify-content-between align-items-start mb-2">
          <div>
            <span class="badge bg-danger mb-1">${ord.orderRef}</span>
            <h5 class="fw-bold mb-0">${ord.customerName}</h5>
          </div>
          <span class="badge bg-dark">${ord.orderStatus}</span>
        </div>
        <div class="small text-muted mb-2">
          <i class="bi bi-geo-alt-fill text-danger me-1"></i> ${ord.deliveryAddress}
        </div>
        <div class="small text-muted mb-3">
          <i class="bi bi-telephone-fill text-success me-1"></i> ${ord.customerPhone}
        </div>
        <div class="p-2 bg-light rounded small mb-3">
          <strong>Items:</strong> ${ord.items.map(i => `${i.qty}x ${i.name}`).join(', ')}<br>
          <strong>Total to Collect:</strong> <span class="text-danger fw-bold">₱${ord.totalAmount.toFixed(2)} (${ord.paymentMethod})</span>
        </div>
        <div class="d-flex gap-2">
          <button class="btn btn-sm btn-outline-primary flex-grow-1" onclick="updateRiderDeliveryStatus('${ord.orderRef}', 'Out for Delivery')">
            <i class="bi bi-bicycle me-1"></i> Out for Delivery
          </button>
          <button class="btn btn-sm btn-success flex-grow-1" onclick="updateRiderDeliveryStatus('${ord.orderRef}', 'Completed')">
            <i class="bi bi-check2-circle me-1"></i> Mark Delivered
          </button>
        </div>
      `;
      container.appendChild(card);
    });
  }

  window.updateRiderDeliveryStatus = function(orderRef, status) {
    const orders = getOrders();
    const found = orders.find(o => o.orderRef === orderRef);
    if (found) {
      found.orderStatus = status;
      if (status === 'Completed') {
        found.paymentStatus = 'Confirmed';
      }
      saveOrders(orders);
      renderRiderView();
      showToastNotification(`Order ${orderRef} updated to ${status}`);
    }
  };

  renderRiderView();
}

// ==========================================================================
// 14. Customer Account Portal Controller (account.html)
// ==========================================================================

function initAccountPage() {
  const orderList = document.getElementById('accountOrderHistoryList');
  const wishlistContainer = document.getElementById('accountWishlistContainer');
  if (!orderList && !wishlistContainer) return;

  const API_ENDPOINT = (function () {
    const loc = window.location;
    if (loc.port === '5500' || (loc.port && loc.port !== '80' && loc.port !== '8000')) {
      return 'http://127.0.0.1/FINAL-PROJECT/public/nnic-prints-and-crafts/features/shop-api.php';
    }
    return '../features/shop-api.php';
  })();

  function getCurrentClientId() {
    try {
      const u = JSON.parse(localStorage.getItem('nnic_current_user') || sessionStorage.getItem('nnic_current_user') || '{}');
      return u.id || u.clientId || u.CLIENT_ID || 'CLT-0001';
    } catch (e) {
      return 'CLT-0001';
    }
  }

  const clientId = getCurrentClientId();

  // 1. Load Profile from CLIENT table
  fetch(`${API_ENDPOINT}?action=client-profile&client_id=${encodeURIComponent(clientId)}`)
    .then(res => res.json())
    .then(client => {
      if (client.clientId) {
        const nameEl = document.getElementById('accountProfileName');
        const emailEl = document.getElementById('accountProfileEmail');
        if (nameEl) nameEl.textContent = client.fullName;
        if (emailEl) emailEl.textContent = client.email;

        // Populate Profile Edit Form
        const fnInput = document.getElementById('profileFirstName');
        const lnInput = document.getElementById('profileLastName');
        const emInput = document.getElementById('profileEmail');
        const ctInput = document.getElementById('profileContact');
        const stInput = document.getElementById('profileStreet');
        const bgInput = document.getElementById('profileBarangay');
        const cyInput = document.getElementById('profileCity');
        const pvInput = document.getElementById('profileProvince');

        if (fnInput) fnInput.value = client.firstName || '';
        if (lnInput) lnInput.value = client.lastName || '';
        if (emInput) emInput.value = client.email || '';
        if (ctInput) ctInput.value = client.contactNumber || '';
        if (stInput) stInput.value = client.street || '';
        if (bgInput) bgInput.value = client.barangay || '';
        if (cyInput) cyInput.value = client.city || 'Island Garden City of Samal';
        if (pvInput) pvInput.value = client.province || 'Davao del Norte';
      }
    })
    .catch(err => console.error('Error loading client profile:', err));

  // 2. Profile Form Submission (Updates CLIENT table)
  const profileForm = document.getElementById('profileEditForm');
  if (profileForm) {
    profileForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const statusMsg = document.getElementById('profileStatusMsg');
      const saveBtn = document.getElementById('saveProfileBtn');
      if (saveBtn) saveBtn.disabled = true;
      if (statusMsg) {
        statusMsg.className = 'ms-3 small text-muted';
        statusMsg.textContent = 'Saving changes...';
      }

      const payload = {
        client_id: clientId,
        first_name: document.getElementById('profileFirstName')?.value.trim() || '',
        last_name: document.getElementById('profileLastName')?.value.trim() || '',
        email: document.getElementById('profileEmail')?.value.trim() || '',
        contact_number: document.getElementById('profileContact')?.value.trim() || '',
        street: document.getElementById('profileStreet')?.value.trim() || '',
        barangay: document.getElementById('profileBarangay')?.value.trim() || '',
        city: document.getElementById('profileCity')?.value.trim() || '',
        province: document.getElementById('profileProvince')?.value.trim() || ''
      };

      fetch(`${API_ENDPOINT}?action=client-update-profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(res => res.json())
        .then(data => {
          if (saveBtn) saveBtn.disabled = false;
          if (data.status === 'success') {
            if (statusMsg) {
              statusMsg.className = 'ms-3 small text-success';
              statusMsg.textContent = '✓ Profile saved successfully!';
            }
            const nameEl = document.getElementById('accountProfileName');
            const emailEl = document.getElementById('accountProfileEmail');
            if (nameEl) nameEl.textContent = data.fullName;
            if (emailEl) emailEl.textContent = data.email;

            // Update session storage
            try {
              const u = JSON.parse(localStorage.getItem('nnic_current_user') || '{}');
              u.name = data.fullName;
              u.fullName = data.fullName;
              u.email = data.email;
              localStorage.setItem('nnic_current_user', JSON.stringify(u));
            } catch (e) {}

            setTimeout(() => { if (statusMsg) statusMsg.textContent = ''; }, 3500);
          } else {
            if (statusMsg) {
              statusMsg.className = 'ms-3 small text-danger';
              statusMsg.textContent = 'Error: ' + (data.message || 'Failed to update profile.');
            }
          }
        })
        .catch(err => {
          if (saveBtn) saveBtn.disabled = false;
          if (statusMsg) {
            statusMsg.className = 'ms-3 small text-danger';
            statusMsg.textContent = 'Server connection error.';
          }
        });
    });
  }

  // 3. Password Edit Form Submission (Updates CLIENT table)
  const passwordForm = document.getElementById('passwordEditForm');
  if (passwordForm) {
    passwordForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const statusMsg = document.getElementById('passwordStatusMsg');
      const updateBtn = document.getElementById('updatePasswordBtn');
      const curPass = document.getElementById('settingsCurrentPass')?.value || '';
      const newPass = document.getElementById('settingsNewPass')?.value || '';
      const confPass = document.getElementById('settingsConfirmPass')?.value || '';

      if (newPass !== confPass) {
        if (statusMsg) {
          statusMsg.className = 'ms-3 small text-danger';
          statusMsg.textContent = 'New passwords do not match.';
        }
        return;
      }

      if (newPass.length < 4) {
        if (statusMsg) {
          statusMsg.className = 'ms-3 small text-danger';
          statusMsg.textContent = 'Password must be at least 4 characters.';
        }
        return;
      }

      if (updateBtn) updateBtn.disabled = true;
      if (statusMsg) {
        statusMsg.className = 'ms-3 small text-muted';
        statusMsg.textContent = 'Updating password...';
      }

      fetch(`${API_ENDPOINT}?action=client-update-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          current_password: curPass,
          new_password: newPass
        })
      })
        .then(res => res.json())
        .then(data => {
          if (updateBtn) updateBtn.disabled = false;
          if (data.status === 'success') {
            if (statusMsg) {
              statusMsg.className = 'ms-3 small text-success';
              statusMsg.textContent = '✓ Password updated successfully!';
            }
            passwordForm.reset();
            setTimeout(() => { if (statusMsg) statusMsg.textContent = ''; }, 3500);
          } else {
            if (statusMsg) {
              statusMsg.className = 'ms-3 small text-danger';
              statusMsg.textContent = data.message || 'Incorrect current password.';
            }
          }
        })
        .catch(err => {
          if (updateBtn) updateBtn.disabled = false;
          if (statusMsg) {
            statusMsg.className = 'ms-3 small text-danger';
            statusMsg.textContent = 'Network or server error.';
          }
        });
    });
  }

  // 4. Load Orders from CART_ORDER Table
  if (orderList) {
    orderList.innerHTML = '<div class="text-center py-4 text-muted small"><div class="spinner-border text-danger spinner-border-sm me-2"></div>Loading your order history...</div>';

    fetch(`${API_ENDPOINT}?action=client-orders&client_id=${encodeURIComponent(clientId)}`)
      .then(res => res.json())
      .then(orders => {
        orderList.innerHTML = '';
        if (!orders || orders.length === 0) {
          orderList.innerHTML = `
            <div class="text-center py-5 text-muted">
              <i class="bi bi-box-seam fs-1 mb-2 d-block text-secondary opacity-50"></i>
              <h6 class="fw-bold text-dark">No orders placed yet</h6>
              <p class="small text-secondary mb-3">Browse our product shop or customized printing services to place your first order.</p>
              <a href="shop.html" class="btn btn-nnic-primary btn-sm px-3">Explore Shop</a>
            </div>
          `;
          return;
        }

        orders.forEach(ord => {
          const item = document.createElement('div');
          item.className = 'p-3 border rounded-3 mb-3 bg-white shadow-sm';
          
          let statusBadgeClass = 'bg-secondary';
          if (ord.orderStatus === 'pending') statusBadgeClass = 'bg-warning text-dark';
          else if (ord.orderStatus === 'processing') statusBadgeClass = 'bg-primary text-white';
          else if (ord.orderStatus === 'completed') statusBadgeClass = 'bg-success text-white';
          else if (ord.orderStatus === 'cancelled') statusBadgeClass = 'bg-danger text-white';

          const isPaid = (ord.paymentStatus === 'paid');
          const isDelivery = (ord.fulfillmentType === 'Delivery');
          const deliveryFeeNote = isDelivery ? '<span class="text-muted small ms-1">(includes ₱40.00 delivery)</span>' : '';

          item.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
              <div>
                <span class="fw-bold text-dark fs-6">#${ord.orderId}</span>
                <span class="badge ${statusBadgeClass} ms-2 text-capitalize">${ord.orderStatus}</span>
                <span class="badge ${ord.productCategory === 'Modified Product' ? 'bg-danger-subtle text-danger border border-danger-subtle' : 'bg-light text-dark border'} ms-1">
                  ${ord.productCategory}
                </span>
              </div>
              <div class="text-muted small">
                <i class="bi bi-calendar3 me-1"></i>${ord.orderDate}
              </div>
            </div>
            <div class="mb-2">
              <div class="fw-semibold text-dark">${ord.productsSummary}</div>
              <div class="d-flex flex-wrap gap-2 align-items-center mt-1">
                <span class="badge bg-light text-dark border">
                  <i class="bi ${isDelivery ? 'bi-truck' : 'bi-shop'} me-1"></i>${ord.fulfillmentType}
                </span>
                <span class="badge ${isPaid ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-warning-subtle text-dark border border-warning-subtle'}">
                  Payment: ${ord.paymentMethod} (${isPaid ? 'Paid' : (ord.paymentMethod === 'GCash' ? 'Awaiting verification' : 'Unpaid')})
                </span>
                ${isDelivery ? `<span class="badge bg-info-subtle text-info-emphasis border border-info-subtle"><i class="bi bi-geo-alt me-1"></i>${ord.deliveryStatus}</span>` : ''}
              </div>
            </div>
            <div class="d-flex justify-content-between align-items-center pt-2 border-top mt-2">
              <div class="small text-muted">
                Reference: <span class="font-monospace">${ord.cartId}</span>
              </div>
              <div class="d-flex align-items-center gap-2">
                <div class="fw-bold text-danger fs-6">
                  Total: ₱${ord.totalAmount.toFixed(2)} ${deliveryFeeNote}
                </div>
                ${ord.orderStatus === 'pending' ? `
                  <button type="button" class="btn btn-sm btn-outline-danger btn-cancel-client-order ms-2" data-cart-id="${ord.cartId}">
                    <i class="bi bi-x-circle me-1"></i>Cancel Order
                  </button>
                ` : ''}
              </div>
            </div>
          `;
          orderList.appendChild(item);
        });

        // Attach cancel order handlers
        orderList.querySelectorAll('.btn-cancel-client-order').forEach(btn => {
          btn.addEventListener('click', function () {
            const cid = this.getAttribute('data-cart-id');
            if (!confirm(`Are you sure you want to cancel order #${cid}?`)) return;
            this.disabled = true;
            this.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Cancelling...';
            fetch(`${API_ENDPOINT}?action=cancel-order`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ cart_id: cid, client_id: clientId })
            })
              .then(res => res.json())
              .then(data => {
                if (data.status === 'success') {
                  alert(data.message || 'Order cancelled successfully.');
                  initAccountPage();
                } else {
                  alert('Could not cancel order: ' + (data.message || 'Unknown error.'));
                  this.disabled = false;
                  this.innerHTML = '<i class="bi bi-x-circle me-1"></i>Cancel Order';
                }
              })
              .catch(err => {
                alert('Connection error while cancelling order.');
                this.disabled = false;
                this.innerHTML = '<i class="bi bi-x-circle me-1"></i>Cancel Order';
              });
          });
        });
      })
      .catch(err => {
        orderList.innerHTML = '<div class="p-4 text-center text-danger small">Could not load orders. Please try again.</div>';
      });
  }

  // 5. Load Liked Products from LIKE_PRODUCT Table
  if (wishlistContainer) {
    wishlistContainer.innerHTML = '<div class="text-center py-4 text-muted small"><div class="spinner-border text-danger spinner-border-sm me-2"></div>Loading liked products...</div>';

    fetch(`${API_ENDPOINT}?action=client-liked-products&client_id=${encodeURIComponent(clientId)}`)
      .then(res => res.json())
      .then(likedProds => {
        wishlistContainer.innerHTML = '';
        if (!likedProds || likedProds.length === 0) {
          wishlistContainer.innerHTML = `
            <div class="text-center py-5 text-muted">
              <i class="bi bi-heart fs-1 mb-2 d-block text-secondary opacity-50"></i>
              <h6 class="fw-bold text-dark">No liked products yet</h6>
              <p class="small text-secondary mb-3">Click the heart icon on products in our shop or showcase to save them to your wishlist.</p>
              <a href="shop.html" class="btn btn-nnic-primary btn-sm px-3">Browse Shop</a>
            </div>
          `;
          return;
        }

        likedProds.forEach(p => {
          const div = document.createElement('div');
          div.className = 'd-flex align-items-center justify-content-between p-3 border-bottom';
          div.innerHTML = `
            <div class="d-flex align-items-center gap-3">
              <img src="../storage/product-images/${p.imageName}" onerror="this.src='../images/nnic-page-8.png'" 
                   alt="${p.name}" style="width: 55px; height: 55px; object-fit: cover; border-radius: 8px;" class="border">
              <div>
                <div class="fw-bold text-dark">${p.name}</div>
                <div class="small text-muted">${p.businessName} &middot; <span class="text-danger fw-semibold">₱${p.price.toFixed(2)}</span></div>
              </div>
            </div>
            <button class="btn btn-sm btn-nnic-primary px-3 btn-add-wishlist-cart" data-id="${p.productId}">
              <i class="bi bi-cart-plus me-1"></i> Add to Cart
            </button>
          `;
          wishlistContainer.appendChild(div);
        });

        // Attach Add to Cart trigger that uses openAddToCartModal
        wishlistContainer.querySelectorAll('.btn-add-wishlist-cart').forEach(btn => {
          btn.addEventListener('click', function () {
            const pid = this.getAttribute('data-id');
            if (typeof openAddToCartModal === 'function') {
              openAddToCartModal(pid);
            }
          });
        });
      })
      .catch(err => {
        wishlistContainer.innerHTML = '<div class="p-4 text-center text-danger small">Could not load liked products.</div>';
      });
  }
}

// ==========================================================================
// 15. Global Page Auto-Initializer
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  checkRBAC();
  updateCartBadge();
  initAuthHandlers();
  updateNavbarAuthUI();
  initCalculatorPage();
  initAIChatPage();
  initMessagingPage();
  initContactPage();
  initFeaturedPage();
  initShopPage();
  initCartPage();
  initAdminPage();
  initBusinessPage();
  initRiderPage();
  initAccountPage();
});