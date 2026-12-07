# Administrator UI — NNic Prints & Crafts

This directory contains the front-end interface for the **NNic Prints & Crafts** Administrator and Partner Vendor Portal.

---

## Directory Contents

- `login.html` & `login_bootstrap.html`: Authentication entry point (Login & Account Registration forms).
- `css/style.css`: Portal styles, tab layouts, and responsive utilities.
- `js/`: Core application JavaScript:
  - `script.js`: Unified portal logic, authentication handlers, API client (`apiRequest`, `apiSend`, `apiGet`), and event delegators.
  - `auth.js`: Specialized authentication script for login and registration.
  - `config.js`: Application constants, role definitions, and navigation configuration (`NAV`, `ROUTES`, `MAIN_ONLY`).
  - `helpers.js`: Reusable UI element generators (tables, cards, badges, loaders).
  - `sidebar.js`: Role-based dynamic sidebar navigation builder.
  - `actions.js`: Click action dispatch table.
  - `pages.js`: Screen markup templates.
  - `loaders.js`: Asynchronous data fetching for each view.
- `features/`: Modular UI feature extensions (rider assignments, order modification view, sizing).
- `pages/`:
  - `main-only/`: Pages accessible **strictly** by the Main Administrator (`ADM-001`):
    - `partner-accounts.html`: Approve / decline vendor requests.
    - `delivery-riders.html`: Rider management and registration.
    - `users.html`: Registered storefront customer list and orders.
  - `shared/`: Screens accessible by both Main Admin and approved Partners:
    - `dashboard.html`: Analytics and order progress metrics.
    - `payment-verification.html`: Customer uploaded payment receipts.
    - `pending-orders.html`: Modified orders requiring review.
    - `processing-orders.html`: Active production queue.
    - `completed-orders.html`: Completed order archive.
    - `my-products.html`: Inventory and sizing stock control.
    - `add-product.html`: New product creator.
    - `product-labelling.html`: Product badge manager (e.g. "Hot", "Sale").
    - `remove-products.html`: Archive and disable products.
    - `rider-availability.html`: Rider order dispatching.
    - `messages.html`: Customer service chat desk.
    - `business-profile.html`: Store / vendor profile settings.

---

## Accessing the Portal

Navigate to either of the following in your web browser:
- `http://localhost/FINAL-PROJECT/public/administrator-ui/login.html`
- `http://localhost/FINAL-PROJECT/public/administrator-ui/login_bootstrap.html`

### Roles:
- **Main Admin**: `nnicprintsandcraft@gmail.com`
- **Partner Accounts**: Any vendor approved by the Main Admin (`PTR-xxx`).
