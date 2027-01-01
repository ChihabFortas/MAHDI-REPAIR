# Mahdi Repair — shared context (all roles)

Status: version **v88** (1 January 2027; the number goes up by one with every merge, so check the bottom bar). Repository `ChihabFortas/MAHDI-REPAIR`, branch `main`, published automatically to GitHub Pages.

## 1. The business
- A phone repair shop in Algeria that also sells **repair parts** (screens, batteries, charging flex…) and **accessories** (chargers, cables…), at the counter, to **wholesale customers** (other repair shops) and through an **online shop**.
- Money: Algerian dinar (**DA**). Languages in the app: English, French, Arabic (right-to-left).
- Before this app the shop used **PME Pro** (Windows accounting software). Its data (products, customers, suppliers, registers and history since June 2024) can be imported with *System → Import from PME Pro*. PME Pro and the app may run side by side for a while; a newer PME backup re-imported updates the same records.

## 2. The app in one picture
- A web app (works on PC, tablet, phone; installable; Android build with Capacitor). No server of its own: pages talk directly to **Firebase** (Authentication + Firestore database). Hosting: **GitHub Pages**.
- `app.html` is the shell: top menu (groups) + ribbon (entries) + status bar (server, user, role, `vNN · build xxxxxxx`). Each page opens in its own frame; the last 5 pages stay open (the counter sale and pages with an open form are kept).
- Everything updates live: a change made on one device appears on every other device within a second.
- Public pages without login: `shop.html` (online shop), `track.html` (customer repair tracking by code / phone).
- The customer tablet (`tablet.html`) faces the customer at reception: shows the ticket, prices, terms, takes the signature (if switched on).

## 3. Roles and permissions (app roles)
| App role | Who | Main pages |
|---|---|---|
| `admin` | owner | everything; only role that changes registers, bonus amounts, access rights, imports, restores backups |
| `manager` | shop manager | everything except admin-only items; can't edit/delete register entries |
| `reception` | front desk | Reception desk, Dashboard, Quick estimate, customers, delivery & receiving notes, daily stock check |
| `sales` | counter / wholesale | Counter sale (POS), sales journal, returns, online orders, customers, invoices |
| `technician` | repair bench | Technician board, History, Diagnosis, Tasks, My attendance, Settings |
| `inventory` | stock keeper | Products (view), parts to order, receiving & delivery notes, daily stock check |
| `tablet` | the customer tablet login | only the customer screen |

Project roles map onto these: **Developer** = works on the code (uses admin to test); **Inventory manager** = `inventory` + manager tasks on stock; **Technician** = `technician`; **Online shop manager** = `sales`/`manager` for orders + `admin` for Shop content. The admin can open more pages to a role in *System → Access rights*.

## 4. Menu (what exists, where)
- **Repairs**: Dashboard · Reception desk · Quick estimate · Technician board · History · Parts to order · Tasks
- **Sales**: Counter dashboard · Counter sale (POS) · Sales journal · Delivery notes · Returns · Online orders · Online shop
- **Clients**: Client database · Wholesale access
- **Purchases**: Receiving notes · Supplier list (Purchase invoices only when *Features → Purchase invoices* is on; off by default)
- **Stock**: Products · Movements · Daily stock check · Stock counts · Storage map · Devices & brands · Shop content · Import products
- **Accounting**: Sales / Proforma / Credit note invoices (only when *Features → Sales invoices* is on) · Registers · Daily closing · Expenses · Losses
- **Reports**: Manager overview · Statistics (sub-pages Overview / Sales by type / Repairs & technicians: click a technician for their most frequent faults, revenue and bonus; filters by repair level and fault type) · CRM dashboard · Analytics (AI) · Data export
- **Team**: People · Attendance today · Timesheets · Shifts & schedule · Leaves · Pay & bonuses · Staff performance · My attendance
- **System**: Settings (look & feel, language, currency, printers, warranty & receipt with warranty by problem, session) · Access rights · Features · Customer messages · Alerts (with Scheduled reports) · Audit log · Import from PME Pro (with Backup & restore)

## 5. Repair flow (tickets)
1. **Reception desk → New ticket**: customer, device (type → brand → model, from the device list), problem, accessories left, urgency, price/estimate, deposit (goes to the deposit register set in Settings), warranty days. The **repair level (L0–L3) is set automatically** from the problems (highest level wins; rules in *Team → Pay & bonuses → Levels by fault*) and the **warranty days fill in from the problems** (*Warranty by problem*; several problems → the longest; days typed by hand are kept). Save is instant even on weak Wi-Fi: the ticket is written on the device and sent in the background (badge “⏳ Sending to the server…”). Prints a receipt with the warranty conditions (each problem's warranty when they differ). Optional signature on the customer tablet.
2. **Quick estimate**: a price quote without a ticket; "Customer agrees → New ticket" opens the reception form pre-filled.
3. Status path: `received` → `diagnose` → `awaiting_approval` (new quote sent to the customer) → `waiting_parts` → `repair` → `ready` → `returned` (only through **Hand over**). `no_repair` = returned without repair (reason: unrepairable, high price, data loss, part unavailable, diagnosis only). Reception can only move statuses forward. The Reception desk list shows the tickets of the period chosen above the statuses (last 7 days by default); the “Other open repairs” button adds open tickets from outside it; search also finds older tickets, and “Search all tickets” loads everything.
4. **Technician board**: the technician's devices (cards), Request parts, New quote, Ticket parts & price, **🩺 Diagnosis**, Mark repaired (keeps the level set at reception), Return without repair. Setting **Ready** anywhere (board, Reception, dashboard) credits the repair to the assigned technician.
5. **Diagnosis** (7 steps, saved on the ticket as `diag`): history · outside + function test before repair · inside · tests by fault type (No power / Liquid / Software / Other) with reference values · sessions (what I did / next step) · result · final check after repair.
6. **Hand over**: scan/enter the code, take the payment (cash goes to a register), print, status `returned`. Warranty returns are new tickets marked as returns.
7. The customer follows the repair on `track.html` (status, price) and can answer quotes.

## 6. Stock
- Two stock lists: **Repair parts** (`parts`: LCD, Battery, Back glass, Charging port, Cables, SIM tray…, quality Original / Third party / Copy / Refurbished) and **Accessories** (`products`).
- Each item: code (barcode = document id) + extra barcodes, name, phone model, brand, type, quality, qty, min qty, location (storage map), buy price, **wholesale**, **repair**, **retail (`normal`)**, **special = (wholesale + repair) / 2**, fixed price, photo, shop data.
- **Search by device** is the default (Products, Counter sale, Online shop): typing "iPhone 11" opens that phone's parts (in and out of stock); a partial name lists devices; a barcode opens the item. Names covering several phones ("LCD SAMSUNG A12/M12/F12") belong to each.
- Every stock change writes a **movement** (in, out, sale, repair use, return, loss, adjust, count). Stock never goes below 0 in the app.
- **Receiving notes** (purchases from suppliers) add stock; **delivery notes** and counter sales remove it; parts used in repairs are deducted when issued/used; **losses** remove broken/stolen items; **daily stock check** and **stock counts** correct quantities.
- **Devices & brands**: the device list (type → brand → model) used everywhere. New models typed at reception wait for review there (approve / edit / reject).

## 7. Sales and customers
- **Price tiers**: each customer has a type: retail (`r`), wholesale (`w`) or repair customer (`p`) → the counter uses the matching price (retail / wholesale / repair).
- Counter sale (POS) · delivery notes (credit allowed) · returns · customer payments · customer account statement (opening balance + sales − payments).
- **Wholesale access**: shops can request a wholesale account on the online shop; approved ones see wholesale prices.
- Invoices: sales / proforma / credit notes (optional feature). Supplier purchases are recorded only as **receiving notes** (also those imported from PME Pro); purchase invoices are hidden unless the admin turns on *Features → Purchase invoices* (old ones are kept).

## 8. Money (registers)
- Registers: **CAISSE JOURNALIÈRE** (day register, default), **COFFRE** (safe, locked to managers/admin), **CCP** (postal account). Cash in / Cash out (with destination register = transfer) / Transfer; daily closing with counted cash and lock.
- Only the **admin** creates, edits or deletes registers and register entries. Every entry shows a role tag (Admin, Manager, Reception…) and its source (ticket deposit, sale, supplier payment, expense…) is a link to the original record.
- Expenses and losses have their own lists; supplier payments and customer payments feed the registers.

## 9. Team
- People (staff files), attendance (kiosk / phone), timesheets, shifts, leaves, staff performance, **bonus per repair level** (set in *Team → Pay & bonuses*, admin only: shop amount per level L0–L3, per-technician overrides and Levels by fault; paid only once the device is handed over to the customer, in the month of the handover; warranty returns earn no bonus), Pay & bonuses (repairs per level × bonus + base salary = total pay).
- **Scheduled reports** (*System → Alerts*): daily every day, weekly (default Thursday) and monthly (last day), all at 21:00 Algeria, on the Alerts channels (email, WhatsApp, Telegram) and as a phone notification to admins. Each covers repairs, technicians (levels, bonus), attendance, sales by type with margin, money and low stock, compared with the previous period. Preview buttons show them from live data.

## 10. Online shop
- `shop.html`: public catalogue built from **Shop content** (`catalog.html`, admin) → published items `shopItems` (no buy/wholesale prices) + details. Search by phone first. Cart, account (Google/Facebook/email), checkout (delivery fee, pickup), order tracking.
- **Online orders** (`orders.html`): statuses `new` → `confirmed` → `waiting` / `processing` → `shipped` → `delivered` (or `cancelled`). Confirmed, shipped and delivered orders count in Statistics as online sales. Stock quantities are pushed to the shop automatically.
- **Telegram shop** (in progress, folder `telegram/`, see `telegram/README.md`): channel `@mahdirepair`, bot `@MahdiRepairBot`, Mini App and admin panel for retail customers, built in 7 phases (**phase 1 done**: setup and sample data; not live for customers yet). Same Firebase project but its own `tg*` collections (`tgProducts`, `tgOrders`…), so the app's products, orders and customers are not touched. Staff log in with their app account; the app role decides what they can do.

## 11. Main data collections (Firestore)
`tickets` (repairs; `diag` = diagnosis, `level` + `levelBy`, `warrantyBy`) · `tracking` (public status per ticket) · `parts`, `products` (stock) · `movements` · `deviceList` · `customers` · `payments` · `deliveries` (sales / delivery notes, id = note number) · `returns` · `receivings` (purchases) · `suppliers` · `supplierPayments` · `purchaseOrders` · `invoices` · `registers` · `cashEntries` · `expenses` · `losses` · `dayClosings` · `shopItems` / `shopDetails` / `shopPublic` / `shopCustomers` · `orders` / `orderTrack` · `users` (role, name, active) · `technicians` · `staffProfiles` · `attendanceLogs` · `staffSchedules` · `leaves` · `tasks` · `settings/*` (access, features, repairs (incl. `warrantyRules`), bonus, repairLevels, shop, catalog, loyalty, alerts, reportsLast, analytics, attendance, repairTime, modelPhotos) · `reportsLog` (reports sent) · `tg*` (Telegram shop only) · `audit` (who did what) · `priceLog`.

## 12. Business rules to remember
- Prices: wholesale = PV1, repair = PV2, special = (wholesale + repair) / 2, retail = wholesale + 600 DA.
- Warranty: default days, **warranty by problem** (e.g. screen 30, charging port 7, battery 7, board 7) and conditions set in Settings → Warranty & receipt; printed on the receipt.
- Version number shown at the bottom counts up by one with every merge (v88 on 1 Jan 2027).
- Firestore security rules live in `firestore.rules` and must be **published in the Firebase console** after changes, otherwise the server does not enforce them.
- Backups: *System → Import from PME Pro → Backup & restore* downloads everything the import replaces and can put it back.

## 13. Glossary (FR / AR)
Ticket = fiche de réparation / وصل الإصلاح · Reception desk = accueil / الاستقبال · Technician board = tableau technicien / لوحة الفني · Receiving note = bon de réception / وصل الاستلام · Delivery note = bon de livraison / وصل التسليم · Register = caisse / الصندوق · Safe = coffre / الخزنة · Daily closing = clôture journalière / الإغلاق اليومي · Wholesale = gros / الجملة · Retail = détail / التجزئة · Stock count = inventaire / الجرد · Quote = devis / عرض السعر.
