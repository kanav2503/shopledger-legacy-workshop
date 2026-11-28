# AGENTS.md

## Current stack

- Node.js with CommonJS modules.
- Express 4 and body-parser for the HTTP server and JSON request bodies.
- Browser UI uses plain HTML, CSS, and JavaScript.
- Persistent application data is stored in `data/db.json` through `lib/store.js`.
- Runtime dependencies declared in `package.json`: `express` and `body-parser`.

## Module map

- `server.js`: creates the Express app, serves `public/`, mounts API routers, and serves printable invoices.
- `config.js`: port, shop details, tax slabs, inventory defaults, coupons, and admin key.
- `routes/products.js`: product and coupon listing endpoints.
- `routes/orders.js`: order listing, lookup, placement, and cancellation endpoints.
- `routes/customers.js`: customer listing and khata settlement endpoints.
- `routes/reports.js`: dashboard, GST reconciliation, pricing preview, and export endpoints.
- `lib/store.js`: reads and writes `data/db.json` and appends audit entries.
- `lib/orders.js`: order creation, lookup, cancellation, and filtering.
- `lib/inventory.js`: stock lookup, checks, reservation, release, and summary.
- `lib/pricing.js`, `lib/tax.js`, `lib/coupons.js`: totals, GST calculations, and coupon rules.
- `lib/ledger.js`: customer credit balances and settlements.
- `lib/reports.js`: dashboard and GST reconciliation calculations.
- `lib/invoice.js`: invoice figures and printable HTML rendering.
- `lib/dates.js`: date formatting and normalization.
- `public/index.html`, `public/js/app.js`, `public/css/style.css`: browser UI.
- `data/db.json`: local JSON records for products, orders, customers, settlements, and audit log.

## Commands

- `npm start` starts the app with `node server.js` (default port 3000, configurable with `PORT`).
- `npm test` is currently a placeholder that exits with an error; there is no configured test suite.
- `node --test` runs the `node:test` suites (to be added under `test/`); use it instead of `npm test`.

## Change rules

- Write characterization tests before changing behaviour.
- Change only the module the ticket is about.
- Tests must never touch `data/db.json`.
- Add no dependencies.

