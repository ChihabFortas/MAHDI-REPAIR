# Changelog

All changes to Mahdi Repair, newest first. Since v73 the deploy numbers each update merged into `main` automatically (v74, v75…), so the newer entries below have no number in their title.

---

# After v73

## Statistics: each technician's repairs, faults, revenue and bonus (faster page)
- *Statistics → 🔧 Repairs & technicians*: technicians are listed by number of repairs. **Click a technician** to see their most frequent faults (times, share, revenue, bonus), their repairs, revenue and bonus per level, and the repair list with the fault of each one.
- Two new filters: **Repair level** (L0–L3) and **Fault type** (the faults of the period, most frequent first). They apply to every figure of the tab. Print and Excel now give this tab's own tables.
- Who gets a repair and when it counts is the same rule as *Team → Pay & bonuses* (`handedRepair()`): handed over, in the handover period. A repair with no technician earns no bonus. A repair with several faults counts once under each fault.
- **Faster**: only the chosen period is downloaded (repairs, sales, receiving notes, losses, returns) instead of all handed-over tickets since the start, and the technicians tab no longer waits for products, customers and sales. Test: `node tests/stats-tabs.test.cjs`.

## Tickets load by day or month (faster app)
- **Reception desk** no longer downloads every ticket ever made. A row of **date buttons above the statuses**: Today, **Last 7 days** (default), This month, Last month, Choose a day, Choose a month, All tickets. The list and the status numbers follow it: **picked-up tickets by the moment the customer picked them up**, the others by the date received. The list is in that order too, newest first, and a picked-up ticket shows its pickup date and time in the Delivery column. The choice is remembered on the device, except a chosen day or month and “All tickets”.
- **Open repairs from outside the period** are never lost: the orange button **Other open repairs (N)** in the same row counts them and shows them with one tap. The pickup reminder and the delivery estimate still use every open repair.
- **Old tickets are still found**: typing a ticket code, a phone number or the start of a first / last name also looks on the server. Search by model, or by the middle of a name, looks in the loaded tickets; the **Search all tickets** button under the list loads everything. The same works in *Return after repair*.
- The number of repairs of a client and the **loyalty discount** still count all their past tickets (looked up when the phone number or the client is entered).
- Long lists show 100 rows, then **Show more**. “Select all” ticks the rows shown.
- **Notifications** (running on every page for reception, managers and admins) listened to all tickets; now only to the open ones.
- **Technician board** for managers and reception: open repairs, and History one month at a time (this month first; clear the month to load everything). Technicians still get all their own tickets.
- Code: `js/ticketload.js`. Test: `node tests/ticket-period.test.cjs`.

## New tickets save at once on weak Wi-Fi (Reception desk)
- **Save** / **Save & print** no longer wait for the server. The ticket, customer tracking, new customer, deposit and photos are written on the device first and sent in the background, so the form closes and the receipt prints in about a second even on a weak connection. Before, the desk waited for 5 to 10 server answers one after the other (each photo was one more), which took 1–2 minutes on weak Wi-Fi.
- A small badge **⏳ Sending to the server…** (bottom corner) shows while writes are still going out; closing the page while it shows asks first. Anything not yet sent stays on the device and goes out when the connection comes back. A write the server refuses (permissions) is reported with the ticket code.
- Ticket codes were already made on the device (no server counter), so nothing changes for codes, tracking or receipts.
- Test: `node tests/weak-wifi.test.cjs` (the fake database can now answer slowly with `window.__SLOW`).

## Technician bonus is paid at handover
- On *Team → Pay & bonuses*, the Team page, the technician's bonus tab and the scheduled reports, a repair counts for the bonus **only once the device is handed over** to the customer, in the **month of the handover**. A device repaired but still waiting for pickup is counted in the month it is collected. The technician is whoever repaired it (else the assigned technician). Rule: `handedRepair()` in `js/reportlogic.js`.
- The repair list of a technician shows both dates (Repaired, Handed over).

## Pay & bonuses counts every repaired ticket
- A repair now counts for its technician even when the ticket was put to **Ready for pickup** from Reception, the repairs dashboard or the status list, or handed over directly, instead of with the technician board's **Repaired** button. Before, those tickets had no `repairedBy` / `repairedAt`, so *Team → Pay & bonuses* (and the team page, staff file, technician history and scheduled reports) left them out while *Statistics → Repairs & technicians* counted them.
- Such tickets are credited to the **assigned technician**, dated when they became Ready (else the handover). From now on, setting Ready anywhere stamps the assigned technician on the ticket. Returns without repair still earn nothing. Shared rule: `repairOf()` in `js/reportlogic.js`. Tests: `node tests/bonus-levels.test.cjs`, `node tests/status-rules.test.cjs`.

## Telegram shop, phase 1: setup and sample data
- New folder `telegram/` for the Telegram channel, bot `@MahdiRepairBot`, Mini App and admin panel (built in 7 phases; see `telegram/README.md`). Same Firebase project as the app, but its own collections starting with `tg` (`tgProducts`, `tgOrders`…), so the app's products, orders, customers and counters are not touched. Staff use their app login and role.
- Phase 1: TypeScript Cloud Functions codebase `telegram` (region europe-west1, `tgPing` test function), settings and secrets, order numbers `MR-YYMMDD-001` (daily counter in a transaction), helpers (DA format, Algerian phone check, accent-free search, repair estimate), seed script with the Mini App's 6 categories, 12 products, 11 brands and 8 repair issues, plus the admin login. Mini App copied to `telegram/hosting/app/` (unchanged).
- `firebase.json` declares the new codebase and Firebase Hosting (`telegram/hosting`). The website deploy and link check ignore `telegram/`.
- Test: `cd telegram/functions && npm test` (6 pass); seed checked on the Firestore emulator (second run writes nothing).

## Warranty by problem
- **System → Settings → Repairs & tickets → Warranty & receipt**: a **Warranty by problem** list sets the days for each problem (starting list: charging port / charging connector 7, screen / LCD 30, mainboard / board 7, battery 7). A line matches a problem with the same name or whose name contains its words (“Battery” matches “Battery replacement”). Problems not in the list get the **default warranty**. Only the admin can save (`settings/repairs.warrantyRules`).
- **Reception → New ticket**: the Warranty (days) field fills itself from the problems; with several problems the ticket keeps the longest and the form lists each one. Days typed by hand are kept (button “Use warranty by problem” to go back). The ticket stores `warrantyBy` [{problem, days}].
- The **receipt** prints each problem's warranty when they differ, and **Return after repair** shows, per problem, whether it is still under warranty. Test: `node tests/warranty-rules.test.cjs`.

## Scheduled shop reports (daily, weekly, monthly)
- **System → Alerts → Scheduled reports**: daily report every day, weekly report on a chosen day (default Thursday), monthly report on the last day of the month, all at **21:00** (Algeria). Each one covers repairs (received, repaired, handed over, without repair, warranty returns), **technicians** (repairs, levels L0–L3, value, bonus), **team attendance** (days, hours), **sales** by type with gross margin, credit and refunds, online orders, **money** (cash in/out by source, net, expenses, losses, register balances) and low stock, compared with the previous period. Preview buttons show each report from live data.
- Sent on the Alerts channels (email, WhatsApp, Telegram) and as a phone notification to admins. Job: `alerts/report.mjs` + `js/reportlogic.js`, workflow `.github/workflows/shop-reports.yml`; each report is sent once (`settings/reportsLast`, copy in `reportsLog`). Test: `node alerts/report.mjs --sample alerts/report-sample.json --dry`, `node tests/shop-reports.test.cjs`. Warranty returns earn no bonus, as on Pay & bonuses.

## Supplier purchases are receiving notes only
- Everything that comes in from a supplier is a **receiving note** (Purchases → Receiving notes): notes typed in the app, supplier orders received, and purchases imported from PME Pro (`PME-BR-…`, they already went straight to receiving notes).
- **Purchase invoices are hidden**: no menu entry, no purchase tab in Invoices, no “Purchase invoice” column or “＋ Invoice” button on Receiving notes. The supplier's own invoice N° stays on the note.
- Nothing is deleted: old purchase invoices stay in the database. The admin can bring them back with **Admin → Features → Purchase invoices** (off by default).
- Test: `node tests/receiving-only.test.cjs`.

## Monthly technician bonus by repair level (Team → Pay & bonuses)
- **Bonus settings** (admin) are now on *Pay & bonuses*: the bonus per level L0–L3, per-technician amounts, and **Levels by fault** (which fault goes to which level, plus the level used when no fault matches). Statistics → Repairs & technicians shows the amounts and links here.
- **New ticket**: the repair level is no longer chosen by hand. It is set automatically from the problems (the highest level wins) and shown with the fault that set it. Faults from the list appear in the problem suggestions.
- **Pay & bonuses** per month and technician: repairs per level × bonus of the level = bonus, plus the base salary from the staff file (monthly pay) = total pay. Click a technician for the per-level breakdown. Warranty returns earn no bonus (same rule as Statistics).
- Data: `settings/repairLevels` `{faults:[{name,level}], fallback}` (read by staff, written by the admin under the existing `settings` rule); tickets also store `levelBy`. Shared logic in `js/levels.js`. Test: `tests/bonus-levels.test.cjs`.

## Step-by-step diagnosis (technician board → 🩺 Diagnosis)
- `pages/repairs/diagnosis.html?code=…`: header from the reception ticket (never retyped), 7 steps in a tab bar with big Back / Next buttons for tablets: **1 Device & history**, **2 Outside** (+ function test *before* repair, battery health, cycles), **3 Inside**, **4 Tests** (No power, Liquid damage, Software / firmware, Other; the fault type is pre-selected from the problem text), **5 Session** (what I did / result / next step, saved in a log), **6 Result** (repairable / needs parts / new quote / unrepairable), **7 Final check** (each function after the repair next to its “before” result, warning if something that worked now fails).
- **Reference values** (`js/diagref.js`): every measurement shows the expected range and turns green ✓ / red ✗ — battery voltage 3.4–4.45 V, USB charge current, lab-supply current off / on Power, battery health ≥ 80 %, cycles, and a measurement table (VBAT, VCC_MAIN/VSYS, VBUS, PWRKEY, 1.8 V rail, diode-mode VBAT/VBUS→GND where 0.000–0.005 = short). Choosing the current behaviour (0 A, fixed, rises then stays, loop, short) explains what it usually means and where to look.
- Saved on the ticket as `diag` about 1 s after each change (“✓ Saved” / “⚠ Not saved”); the first save moves a Received ticket to Diagnose (history + customer tracking). Reopening resumes on the same step; the last “Next step” shows in yellow on the page and on the board card. `firestore.rules`: technicians may write `diag` on their own tickets — **publish the rules**.
- Labels in English, French and Arabic. Test: `node tests/diagnosis.test.cjs`.

## Backup before importing; device search by default
- **System → Import from PME Pro → 💾 Backup & restore**: *Download a backup now* saves everything the import replaces (products, customers, suppliers, registers and cash history, sales, purchases, payments, expenses, losses, returns, day closings, settings) to `mahdi-repair-backup-YYYYMMDD-HHMM.json` on your computer. *Restore a backup…* + type RESTORE puts the app back exactly as it was. Importing with “delete the test data” asks for confirmation when no backup was downloaded in this session.
- **Search by device is the default** in Stock → Products, the counter sale and the online shop: typing a device's exact name (“iPhone 11”) opens its parts at once, with similar devices one click away (“Also: iPhone 11 Pro, 11 Pro Max”); a partial name lists the devices; a scanned barcode still opens that item. In the online shop the suggestions show the phone first and Enter opens that phone's products.
- Tests: `tests/pme-import.test.cjs` (backup & restore), `tests/device-search.test.cjs` (default device search, online shop).

## Settings back in the menu, device-first product search
- **System → Settings** is back in the menu (for every role): look & feel, language, currency, printers, warranty & receipt, session, reset.
- **Search by device** (Stock → Products and the counter sale): type `iPhone 11`, `A52`, `Redmi Note 12`… and the matching devices are listed; click one to see **all its parts, in stock and out of stock**, grouped by part type. Enter opens the first device. `js/devsearch.js` matches every part to its device(s) from its name, including names that cover several phones (“LCD SAMSUNG A12/M12/F12” → Samsung A12, M12, F12; “REALME C55/OPPO A58” → both); the longest name wins (an iPhone 11 Pro Max part is not listed under iPhone 11). Parts that match no known device keep their own model as the device.
- Parts whose type is not in the standard list (e.g. “Other” from PME Pro) now show in Stock → Products.
- Test: `node tests/device-search.test.cjs`.

## Import from PME Pro (System → Import from PME Pro, admin only)
- **1. Convert the backup on a computer** (the shop data never goes into this repository: `.gbk`, `.fdb` and `pme-import*.json` are git-ignored):
  `gbak -c -user SYSDBA PME_DB.gbk pme.fdb` (Firebird 3), then `python3 scripts/pme-export.py pme.fdb pme-import.json` (`pip install firebird-driver`).
- **Prices**: PV1 = wholesale, PV2 = repair price, special = (PV1 + PV2) / 2 (recalculated; PME had a few wrong PV3), retail = PV1 + 600. The whole app now uses the same rule: **special = (wholesale + repair) / 2** (product form, quick add, Excel import, Manager overview stock value).
- **What is imported**: repair parts and accessories (stock, buy price, prices, extra barcodes), customers, suppliers, the registers (COFFER = locked safe, CCP = postal account, JOURNÉE = default) and the full history: sales with lines, customer payments, purchases, supplier payments, expenses, losses and every register movement. Customer, supplier and register balances come out exactly as in PME Pro (customers get an opening balance when needed).
- **2. Load `pme-import.json`** on the page: counts, totals, a *Check these products* list (PV3 fixed, same name twice, wholesale below cost, negative stock, no buy price), an option to delete the test data first (type DELETE; repair tickets, staff, users and settings are kept), then *Import*. Records keep their PME numbers, so importing a newer backup later updates them instead of duplicating. If the daily Firebase write limit stops it, *Continue the last import* picks up where it stopped.
- Test: `node tests/pme-import.test.cjs` (made-up data).

## Statistics sub-pages: sales by type, repairs & technicians
- **Reports → Statistics** has three sub-pages (tabs): **Overview** (as before), **Sales by type** and **Repairs & technicians**. The month, staff and product filters apply to all of them; a link can open one directly (`statistics.html#sales`, `#rep`).
- **Sales by type**: in-shop retail, wholesale and online side by side, each with total, share, number of sales, average sale, gross profit, best seller and top products, plus a table per period.
- **Repairs & technicians** (managers and admins): per technician, repairs per level L0–L3, total, revenue, parts, bonus, profit and margin; click a technician to list their repairs. **Bonus per repair level** (shop amounts and each technician's own amounts) is set here, by the admin only; Pay & bonuses shows the amounts and links here.
- Test: `node tests/stats-tabs.test.cjs`.

## Popups keep your place, one menu entry per job, registers locked to the admin
- **Popups**: opening any popup remembers where you were in the list; closing it (✕, Escape, Save) puts you back there, even when the list refreshes with new data behind it. Close handlers that move the cursor (e.g. back to the search box) no longer jump to the top. Scrolling by hand afterwards is never undone.
- **Menu**: *My stats* (empty, overlapped Pay & bonuses) and *Live board* (it only redirected to the Dashboard) are gone. *Staff insights* + *Staff reports* are now one entry, **Staff performance** (analytics with the printable report below; old “Reports” links land there). Team menu entries now open their own tab (Attendance today, Timesheets, Shifts & schedule, Leaves) instead of all showing “Today”.
- **Registers (Finance → Treasury)**:
  - *Create default registers* makes **CAISSE JOURNALIÈRE**, **COFFRE** (locked) and **CCP** (new type: Postal account).
  - Only the **admin** creates, edits or deletes registers, and edits/deletes manual entries and transfers. Everyone else records money only with Cash in, Cash out or Transfer.
  - **Cash in / Cash out** works like PME Pro: date (today), payment mode, register, *destination* (or *comes from*), old balance → amount → new balance, remark. Defaults: the selected register, Cash (CCP for the CCP account), and the last destination you used; a cash out of the day register goes to the Safe by default. Choosing a register as destination records a transfer.
  - The history shows a **role tag** (Admin, Manager, Reception, Technician…) instead of the account name, and the **source/reference is clickable**: ticket deposit → the ticket in Reception, sale → delivery note, supplier payment → receiving note, customer payment → the customer, expense → the expense, manual entry/transfer → edit (admin).
  - `firestore.rules`: registers are admin-only; manual entries and transfers can only be changed by the admin — **publish the rules**.
- **Statistics**: one filter only (Month, Type of sale, Type of customer, Staff / account, Product). The From/To/By-month bar is gone; an empty month means this year by month. Print and Excel stay at the top of the page.
- **Speed**: the app keeps only the last 5 pages open (the counter sale and any page with an open form are never closed). Before, every page you visited stayed loaded with its own database connection and live lists, so each change in the shop redrew dozens of hidden pages and the app got slower the longer it was open. Pages opened inside the app also reuse the profile and access rights already read in this tab (checked again in the background), so they show at once instead of waiting for two database reads.
- **Menu entries opening the wrong tab**: a page's tab (e.g. *Timesheets*, *Sales invoices*) is now selected even when the tabs are built after the data arrives; before, on a slow connection, several menu entries showed the same first tab.
- **Version number**: the deploy now counts it: v73 was commit `b16221a`, and every update merged into main adds 1 (v74, v75…). The build is still the commit code.
- Tests: `node tests/scroll-team.test.cjs`, `node tests/registers.test.cjs`.

## Device list: type → brand → model, new devices reviewed before use
- **Built-in list** rebuilt for the Algerian market: phones (Apple, Samsung incl. older J/A models, Xiaomi, Redmi, Poco, Oppo, Realme, Vivo, Huawei, Honor, Infinix, Tecno, Itel, Condor, Iris, Nokia/HMD, Motorola, Google, OnePlus, ZTE…), tablets and laptops. iPads moved from phones to tablets; rare brands removed. Existing model names were kept so the parts catalog still matches.
- **Reception**: each device type shows only its own brands, each brand only its models (built-in + approved).
- **New devices wait for review**: a brand/model typed at reception that is not in the list is saved for review (who typed it, date, ticket) and is **not** suggested until approved. **Devices & brands** shows *New devices to review* with hints (“HP is a brand of Laptop”, “Same as built-in Samsung A52”): Approve, Edit then approve (type, brand, model) or Reject. Devices saved before this change appear there too.
- `firestore.rules`: deviceList now holds `approved` (managers/admins only) and `info` — **publish the rules**.
- Test: `node tests/devices-review.test.cjs`.

## Warranty settings, deposit register, estimate → ticket, purchase invoices
- **Settings → Repairs & tickets → Warranty & receipt** (admin saves): warranty days, the list of what the warranty does **not** cover (opened by another shop, liquid damage, cracked screen…: add, remove, reorder) and a free text for the bottom of the receipt. Both are printed on the reception receipt. The per-user default warranty field is gone (one place).
- **Customer signature on the tablet** is now **off** until switched on there.
- **Deposits register**: choose the cash register that receives deposits, or create a “Deposits” register in one click; count it each evening in Daily closing. Reception shows today's deposits.
- **Repair profit** (Statistics) is shown only to managers and admins, even if Access rights open Statistics to others.
- **Quick estimate → New ticket**: “✓ Customer agrees → New ticket” opens the Reception desk's own *New ticket* form with the model, price, problems and parts of the estimate (the estimate's separate ticket form is gone).
- **Purchase invoices ↔ receiving notes**: the Purchase invoice tab is back for managers/admins. Receiving notes show each note's purchase invoice (📄 FAC-…) or **＋ Invoice**, which opens a new invoice filled from the note; Purchase invoices list the notes still without an invoice and link back to the note.
- Test: `node tests/warranty-links.test.cjs`.

## Quick wins: warranty, pickup reminders, deposit, signature, repair profit
- **Repair warranty**: each ticket has *Warranty (days)* (default 30, set in the reception defaults). It is printed on the receipt and counted from the hand-over. *Return after repair* shows "Under warranty until …" or "Warranty ended on …".
- **Devices not picked up**: Reception shows a ⏰ banner with devices ready for 7+ days (14+ and 30+ counted too). **Remind** opens WhatsApp with a FR/AR message and logs the reminder on the ticket.
- **Deposit at reception**: *Deposit paid now* goes into the default cash register (`cashEntries/DEPOSIT_<code>`), is printed on the receipt, and Hand over asks only for the rest. Taken once per ticket.
- **Customer signature**: *Customer signs the conditions on the tablet* shows the drop-off conditions (FR/AR/EN) and a signature pad on the customer tablet; the signature is kept on the ticket and printed on the receipt.
- **Repair profit** (Statistics): price − parts used (purchase cost) − technician bonus, per technician, per level, and the least profitable repairs.
- Test: `node tests/quick-wins.test.cjs`; the signature is in `tests/customer-tablet.test.cjs`.

## Menu clean-up: one door per job
- Menu groups: Repairs · Sales · Clients · Purchases · Stock · Accounting · Reports · Team · System. Every entry opens a different page.
- **Products** (Stock) = one entry with a *Repair parts | Accessories* switch; **Shop content** = one entry with *Guided builder | Editor*.
- Removed duplicates: Inventory's Receiving notes / Delivery notes / Import tabs (own pages), POS *Customers & debts* (Client database), Wholesale clients moved to **Clients → Wholesale access**. Old links forward to the right page.
- **Reports**: Manager overview (now the home page of managers and admins), Statistics, CRM, Analytics, Export. **Live board** is in Repairs; Marketing (empty) left the menu.
- Personal **Settings** (colours, language) open from your avatar; the admin group is now **System**.
- Clear names: Quick estimate (was New quote), Ticket parts & price (was Parts & quote), Parts to order (was Parts queue).
- Test: `node tests/menu-cleanup.test.cjs`.

## One Team hub for staff
- Menu **Team**: People · Attendance today · Timesheets · Shifts & schedule · Leaves · Pay & bonuses · Staff insights · Staff reports · My attendance.
- **People** (`team.html`) is the only place for staff: logins and staff files together. People without an app login (cleaner, driver) are cards too (**＋ Staff file only**). Each person's *Login & access* tab now also has **Show in ticket lists** (technicians) and **Delete login** (admin) — Admin → Users and Technician list are gone; the technician list is kept in sync from Team.
- **Pay & bonuses** (`techreport.html`, was Bonus report) holds the bonus rates per level and per technician (admin edits; was Admin → Repair bonuses).
- Staff attendance lost its duplicate *Staff files* tab; the clock-in kiosk left the menu (the customer tablet shows the QR). Old links (`admin.html#us`, `#tl`, `#bn`) open the new places.
- Test: `node tests/team-hub.test.cjs` (replaces technician-list).

## Customer tablet at the counter
- New page **Customer tablet** (`pages/repairs/tablet.html`) for a tablet facing the customer, signed in with a staff login whose role is **tablet** (Counter tablet). That login only ever sees this screen (any other page sends it back), never logs out by itself, and cannot read tickets, money or customers.
- **New ticket → Device lock → 📲 Let the customer enter it on the tablet**: the tablet asks the customer (by first name and device model) to draw the pattern or type the PIN / password; it arrives in the ticket form.
- **Hand over**: when the hand-over is completed the tablet asks the customer to rate the repair (1–5 ★ + comment). The review is saved like the one from the tracking page (`feedback/{code}`) and shows in the CRM.
- When idle the tablet shows the clock and the **staff clock-in QR** (replaces the kiosk screen). Customer texts in French, Arabic or English (buttons at the top); ⛶ = full screen; the screen stays on.
- Link: `counterScreens/main` (request from the desk, answer from the tablet). **Publish the new `firestore.rules`** (new role `tablet`, `counterScreens`, clock-in code by the tablet).
- Setup: Admin → Users → Add staff, role **tablet** → on the tablet open the app, sign in with it, add it to the home screen, tap ⛶.
- Test: `node tests/customer-tablet.test.cjs`.

## Repair status: forward only, Returned only through Hand over
- At reception the status menu only moves a ticket forward (Reception → Diagnose → Waiting approval → Waiting parts → Repair → Ready for pickup). **Returned** is never offered: it is set only by **Hand over** (payment and customer). *Return without repair* keeps its own button (reason). Ready / returned / returned-without-repair tickets have a locked menu; a ready ticket shows “Next: Hand over”.
- Managers and admins may move a ticket back to fix a mistake, never to Returned. The bulk “Change status” follows the same rules and lists the tickets it skipped.
- Test: `node tests/status-rules.test.cjs`.

## Product import template
- **Stock → Import products → ⬇ Download the template (Excel)**: `modele-catalogue-produits.xlsx` with French column titles (Code, Désignation, Famille / Modèle, Marque, Quantité, Stock min, Prix achat, Prix gros, Prix réparation, Prix vente, Emplacement, Type pièce, Qualité, Fournisseur, Autre code) that Auto-detect matches, 3 example lines (code `EXEMPLE-…`, never imported) and a *Mode d’emploi* sheet for copying a PME Pro list. Offline it downloads a CSV instead.
- Auto-detect now also fills *Minimum stock*.
- Test: `node tests/import-template.test.cjs` (needs `npm i xlsx@0.18.5`).

## Technician list, screen protector card, ticket defaults kept
- **Admin panel → Technician list**: every name shown in the Technician lists (tickets, quotes, dashboard, technician board) with the staff login behind it, its open tickets, **Login active**, **Show in ticket lists** and the role. Switching off *Show in ticket lists* hides an old name without deleting the login or touching past tickets (`technicians/{uid}.hidden`). Names whose login was deleted are removed automatically.
- New ticket: the screen protector choice is now a large card with an on/off switch (orange and pulsing until chosen, green when on); tap anywhere on it.
- Ticket defaults (⚙ Defaults) are saved on the user's account in their own field (`userPrefs/{uid}.tkDef`), so saving another setting or updating the app no longer resets them. Defaults saved the old way are moved there automatically.
- Tests: `node tests/technician-list.test.cjs`, `node tests/reception.test.cjs`.

## Device lock on repair tickets
- New ticket → **Device lock**: *No lock*, *Pattern*, *PIN (numbers)* or *Password*. A pattern is drawn on 3×3 dots with the mouse, a finger or a pen (dots you jump over are added, like on a phone) and can be redrawn.
- The ticket list and the **technician board** show a 🔒 button on tickets with a lock: it replays the pattern as a small looping animation (dot by dot, with the order 1→4→7…) or shows the PIN / password. Each look is written to the audit log (`ticket.lock.view`).
- Stored on the ticket as `lock: {type, value}` (pattern = dot order 0–8, row by row). It is never printed on the receipt or sent to the public tracking page; technicians only see the lock of tickets assigned to them (database rules).
- Code: `js/lock.js`. Test: `node tests/reception.test.cjs` (draws a pattern with the mouse).

## Reception: several tickets at once, default phone
- **☑ Select** on the reception desk shows a checkbox on every ticket (Shift-click ticks a range, the header box or **Select all** ticks the whole list). Choose an action and press **Set**: change status, assign technician, change urgency, print receipts or labels, delete (manager), or **hand over one after another** (closing the hand over window opens the next ticket; **Stop** ends it).
- **Default phone number** in ⚙ Defaults of the new ticket: when the customer gives no phone, leave it empty and the default is used. Such tickets are marked `noPhone`: no client file, no loyalty, no WhatsApp/SMS button, and they are not listed on the public tracking page under that number.
- Browser test: `node tests/reception.test.cjs` (Playwright; Firebase is replaced by an in-memory fake, no login needed).

## Client database
- **Customers → Client database** (`customers.html`) has three separate lists: 🔧 Repair shop, 📦 Wholesale & counter, 🛒 Online shop. Each client file can be created, edited, moved to another list or deleted (admin), and shows the full history: repairs, account statement (invoices, payments, returns) or online orders.
- **Reception:** typing a first name, last name or phone on a new ticket lists the registered clients (and customers from past tickets). Picking one fills the ticket and links it to the client file. A new phone number creates a repair client file when the ticket is saved.
- **Loyalty discounts:** after 1 / 2 / 3 finished repairs the next repair gets 10% / 15% / 20% off (change the levels with 🎁 Loyalty in the Repair shop list; saved in `settings/loyalty`, admin only). Reception shows the discount and applies it to the price; the ticket keeps the normal price in `loyalty.listPrice`.
- **⤓ Import from tickets** builds the repair client list from existing tickets (one client per phone number) and links the tickets.
- CRM: client counts per list, loyal clients, loyalty discounts given; top customers open their client file.
- No rule change needed: clients stay in `customers` with a new `segment` field (`repair`, `wholesale`, `online`; older clients count as wholesale) and tickets get `customerId`.

---

# v73 and earlier

## v73 – modern design, quick search, faster loading
- **Modern design** (Settings → Interface style → Modern, the default): new design tokens in `css/common.css` for surfaces, corners, shadows and spacing; refreshed Light / Calm / Dark palettes; modern buttons, inputs, tables, badges, dialogs and focus rings; light translucent page headers. iOS glass, Android 16 and PME classic are unchanged.
- **More customizable**: Settings → Mode has two new rows. **Density**: Compact / Comfortable / Spacious (row height, padding, button size). **Corners**: Sharp / Rounded / Soft. Saved with the other settings, so they follow the user to every device.
- **Quick search** (`js/palette.js`): press **Ctrl+K** (or **/**), or click Search in the top bar, then type any page name in EN/FR/AR and press Enter. Works from inside any page. ☆ pins a page to **Favorites**, which appears as the first toolbar tab and at the top of the search. **Recent** shows the last pages opened on this device.
- **Faster**: Firestore keeps a local copy of the data (shared by all open pages), so pages show their lists instantly from the cache and then update live; the deploy also preconnects to the Firebase servers. Shared PCs keep that cache after sign-out, like any browser cache.

## v72 – project layout, configuration, speed
**Layout**: pages (`*.html`) stay in the root (their addresses don't change); `js/` modules, `css/`, `img/`, `data/` CSV templates, `scripts/` build tools, `firestore.rules`/`firebase.json`/`functions/` (Firebase), `alerts/` (daily alerts job), `mobile/` (Capacitor app), `.github/workflows/`.

**Configuration (no editing of code)**: `config.json` holds the Firebase settings and shop details. On every push the *Deploy website* workflow overrides them with GitHub variables (Settings → Secrets and variables → Actions → **Variables**; a **Secret** of the same name also works, Variables win when both exist):
`FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID, FIREBASE_APP_ID` (optional `FIREBASE_STORAGE_BUCKET, FIREBASE_MESSAGING_SENDER_ID`), `SHOP_NAME, SHOP_PHONE, SHOP_ADDRESS, SHOP_LOGO, TRACK_URL` (auto = your Pages address), `ADMIN_EMAILS` (comma separated), `IDLE_MINUTES`, `SITE_URL` (Android app).
`SHOP_NAME` also renames the site in page titles, menus and the manifest. One-time: Settings → Pages → Source = **GitHub Actions**. To build locally: `node scripts/build.mjs`.
Note: the same admin e-mail(s) must still be in `isOwner()` of `firestore.rules`.

**Speed / no more old-layout flash**: all pages and modules now carry ONE version stamp (the commit id on deploy; `scripts/version.txt` locally), pages stay hidden until styles and the account are ready, core modules are preloaded, versioned files and Firebase libraries are served from the service-worker cache, and the deploy minifies JS/CSS.

## v68
- New **Daily stock check** page (Stock menu): ~15 items/day chosen automatically (never-checked, longest ago, high value, previously wrong). Count → Fix stock adjusts the app. Publish firestore.rules (dailyChecks/dailyDays/dailyLogs).
- Admin: login name can now be changed when editing a staff member.
- Tasks: **Templates** (built-in: daily shelf count, weekly stock check, receive supplier order, new employee setup + your own), **Recurring** tasks (daily/weekly/monthly, created automatically when the app is opened), and **auto tasks** (technician requests an out-of-stock part → purchase task for the manager). Publish firestore.rules (taskRules, taskTemplates, auto task create).
- Receiving / delivery notes: Enter in the product box opens a product list window (Insert / Add / Modify / Delete). Delete only hides a product with quantity 0 (hidden:true); history and statistics keep it.
- Login: ⌨ On-screen keyboard button (for devices whose keyboard drops keys).
- Login: fixed password field not accepting keys on desktop (key handler returned false = cancelled typing); on-screen keyboard now shows.

## v67
- Login: password box is now a masked text input (works with every keyboard/language) + 👁 show/hide.
- Technician: page header buttons hidden too.
- Suppliers page now works like Customers: supplier list on the left, receiving notes + payments + returns ledger on the right. Click a receiving note to open it (Modify / Validate); "+ Add payment"; click a payment to edit or delete it.
- Supplier **Statement** is now a page: pick From/To dates, receiving notes list on the left, live preview on the right; browse with ↑ ↓ ← → (or click), Print, Open note.

## v66
- Receiving note: "New supplier" and Delivery note: "New customer" now open the full detailed form (same as the Suppliers / Customers pages).
- Validated receiving/delivery notes open **grayed out and read-only** with a green "Validated" bar; **Modify** unlocks them (orange bar), **Validate** asks for the payment again, then the note is locked again.
- Supplier orders, supplier payments and supplier returns are hidden from the menus and blocked for now (files kept). To bring them back set `SUP_OFF=false` in common.js and re-add the menu entries in app.html / common.js.

## v65 – Technician view + login
- Technician sees only: Tasks (his own, read-only, no New task, no projects/team), Technician board (his devices only; no prices, no New quote, no Parts & quote, no Bonus), My attendance, Settings. Hand over, Reception desk, inventory, quotes are hidden and blocked. `firestore.rules` updated: technicians can only read tasks assigned to them and cannot create/update tasks — **publish the rules**.
- Login: password field forced to Latin keyboard (ltr, lang=en), name field auto-direction, and a 👁 show/hide button.

## v64 – Settings follow the user
- Each user's settings (language, style, palette, mode, custom color, easy view, currency…) are saved to Firestore `userPrefs/{uid}` when they press Save in Settings, and re-applied automatically at the next login on any device. **Publish the updated `firestore.rules`** (new `userPrefs` rule: each user reads/writes only their own).

## v63
- New ticket: choose several problems; each appears as a chip with a ✕ to remove it (saved as "A + B").

## v61 – Device photos on reception tickets
- New ticket / Edit ticket → **Photos of the device**: 📷 Take photo (phone camera), 🎥 Desk camera (live preview, many shots in a row, choose camera), 🖼 Upload. Up to 8 photos per ticket, resized in the browser (≈100–150 KB each) and saved in Firestore under `tickets/{code}/photos`. Tap a thumbnail to view it full size; ✕ removes it.
- The Hand over page shows the photos taken at reception.
- **Publish the updated `firestore.rules`** (new `photos` sub-collection rule: reception/manager/admin add or delete, technicians can view). No Firebase Storage setup needed.

## v60 – phone app fixes
- **Scan QR / barcode in the Android app:** fixed “C.registerPlugin is not a function” (the app shell loads the site from its web address and has no `registerPlugin`; the scanner is now found through `Capacitor.Plugins`). The Hand over page's camera button also uses the native scanner (Code128 + QR) inside the app.
- **Status bar overlap:** the top bar no longer sits under the phone's status bar (safe-area padding + `adjustMarginsForEdgeToEdge:"force"` and StatusBar `overlaysWebView:false` in both `capacitor.config.json` files — **a new APK build is needed for the config part; push to GitHub and the Android workflow builds it**).
- **Phone layout:** page action buttons (New ticket, Hand over, Return after repair…) were hidden on phones; they now show as a scrollable button bar under the top bar. Search fields use the full width.
- **Arabic/French on phone pages:** attendance, hand-over, tasks, bottom bar and the whole menu are now translated; untranslated English text in Arabic mode is shown left-to-right so punctuation no longer jumps.

## v59
- **Languages:** the new-ticket problem list and color list now follow the language (EN/FR/AR) and use the selected language when you pick one.
- **Analytics page** (`analytics.html`, managers/admin; menu: Statistics → Analytics (AI)): written monthly report (sales, receiving, repairs, online shop vs previous month), live **alerts with recommendations** (reception/diagnose/approval/parts/repair/ready-not-collected delays, late promises, unanswered online orders, overloaded technician, sales drop, slower stages, unpaid sales) and improvement ideas — all in the app language. Alert limits are editable on the page (saved to `settings/analytics`, admin only).
- **AI advisor** (chat box on the Analytics page) → Firebase Cloud Function `advisor` in `functions/` (region europe-west1). Only active managers/admins can call it; the Anthropic key stays a server secret and only a compact numeric summary is sent (no customer names/phones). Deploy steps: [docs/SETUP.md](docs/SETUP.md#ai-advisor).

## v58
- **Hand-over certificate** (`certificate.js`): Arabic A4 "شهادة استلام هاتف بعد التصليح", pre-filled with name/phone/device/ticket; National ID, IMEI and repair done are typed on the hand-over page. Auto-ticked when the ticket was opened by search (not scanned) — ID becomes required and the certificate prints after hand-over; reprint button on handed-over tickets. ID/IMEI saved in `handover`.
- **Delivery-time estimator** (`eta.js`): Settings → "Repair time estimation" (minutes per level 0–3, working hours/days, buffer, in-progress %, technician override) saved to `settings/repairTime` (admin only). New ticket auto-fills estimated delivery date + time from queue (reception/diagnose/repair), technicians and level; recalculates when level/technician changes; time shown on the receipt.

## v57 – Barcode & hand over
- Reception receipt now carries a Code128 barcode of the ticket code (same code as the device sticker; the QR still opens tracking).
- New page **Workshop → Hand over (scan)** (`handover.html`): scan the barcode (keyboard scanner, camera on Chrome Android, or type code/phone/name) → device details, movements, payment, **Hand over**. Partial payment or full credit puts the balance on the customer account (a `deliveries` record `REP-<code>` with source `repair`, cash entry in the chosen register). Optional 1–5 star rating is stored on the ticket (`rating`).
- Reception list: "Hand over" button per ticket; header button "Hand over (scan)".
- Publish the updated `firestore.rules` (reception may create delivery records).

## v56 – Detailed files (CRUD)
- `profileform.js` + `schemas.js`: tabbed detailed form (create / update / delete) shared by staff, customers and suppliers.
- **Staff → Staff files** (`staffProfiles`, managers/admins only): identity, contact + emergency, job & contract, pay, skills & equipment, notes; filters, KPIs, payroll total.
- **Customers** and **Suppliers**: full files (legal RC/NIF/NIS/AI, bank, credit limit, price list, terms, lead time, products supplied…). Existing fields (name, phone, type, initial, family, notes) are kept.
- Publish the updated `firestore.rules`.

## v55 – Name login + wholesale clients
- Staff sign in with **name + password** (email still accepted). `usernames/{name}` maps a name to its Auth email; new staff without an email get a hidden internal address. Open **System → Users** once as admin to generate login names for existing staff.
- Online shop: clients log in / register as before; in their account they can **request wholesale access** (`b2b/{uid}`). Guests and unapproved clients see retail prices only.
- New page **Sales → Wholesale clients** (`b2b.html`): approve/block, choose each client's price list (Retail / Wholesale / Repair) + extra discount %, grant access to existing shop accounts, publish price lists (`tierPrices`, built from stock Wholesale/Repair prices; buy prices never published).
- **Publish the updated `firestore.rules`.**

## v54 – Print fix
- New `printkit.js`: receipts, tickets and labels print / export from a clean hidden iframe (fixes blank pages and the html2canvas "color function" error). Reception receipt matches the Arabic template (+ price row); delivery receipt print/PDF/WhatsApp use the same layer.

## v53 – Thermal receipt
- Delivery notes: "🧾 Receipt" button (journal + editor) opens an 80 mm receipt preview (layout of the sample BL receipt) with Print (thermal), Save PDF and Share (WhatsApp). PDF/barcode use html2canvas, jsPDF and JsBarcode from cdnjs (internet required).

## v52 – Modern dropdowns
- Every `<select>` and type-ahead (`<input list>`) is replaced at runtime (common.js) by an animated, searchable popup; native elements stay as source of truth. Opt out with `data-native` on a select.

## v51 – Tasks (Asana-like)
- New `tasks.html` (Board / My tasks / Projects / Team workload), collections `tasks` and `projects`; **deploy the updated `firestore.rules`**.
- Dashboard: the received-tickets list is replaced by a tasks & projects mini dashboard.
- Assignees get an in-app/push notification for new tasks and comments.

## v50
- Removed: Parts needed, Issued parts, Merge, Purchase invoices/credit notes, Receiving-notes entries from Stock menu.
- New: Supplier orders page; Receiving notes now delivery-note style (payment pop-up, link to supplier orders).
- Sales journal filters (date, type, customer, register, seller); Part movements search by part.
- Customers & debts: clicking a delivery note opens the delivery page; Modify sets status "opened"; saving returns to Customers.
- New ticket form: name, phone, device type, brand, device name (searchable lists in devicedb.js), color, problem, accessories, note; status always "received".

## v49 – Native app support
- native.js (push token registration, native QR scan, back button), alerts/push.mjs + .github/workflows/push.yml (phone push), fcmTokens rules. Native shell project lives in mahdi-mobile-app/.

## v48 – Phone app (PWA)
- Fixed blank content area on phones (shell layout). Installable app: manifest.webmanifest, sw.js, icons. Bottom bar on phones: Home / Clock / Alerts / Menu.
- attend.html scanner works on iPhone too (jsQR fallback). notify.js: in-app + phone notifications for technicians (new device), reception/managers (repair ready, quote), sales/managers (online orders), inventory (parts needed).

## v42 – Smart search
- `hit(text,query)` in common.js: every typed word must appear, any order, partial words, accents ignored. Used by all search boxes.
- `listNav(inputId,itemSelector)`: Up/Down highlight, Enter opens/picks, in POS, pickers, customers, orders, parts editor, reception, suppliers.

## v41 – Alerts, minimum stock, staff attendance
- `minQty` on products/parts (pos, inventory, receiving, import); low-stock alerts use it.
- Attendance: `kiosk.html` (rotating QR on a shop screen), `attend.html` (staff scan with own phone: in/out/break), `staffhr.html` (manager/admin: shifts, holidays, leaves, manual entries, analytics, printable reports). Dashboard shows today's staff status.
- Alerts: `alerts.html` (settings + preview), `alerts/run.mjs` + `.github/workflows/daily-alerts.yml` (Telegram, WhatsApp via CallMeBot, email, optional Claude brief). Secrets in GitHub Secrets. Test: `node alerts/run.mjs --sample alerts/sample.json --dry`.
- Publish the updated `firestore.rules` (copy in `firestore.rules.txt`).

## v40
- New role **Sales** with its own counter dashboard (`salesdash.html`): sales KPIs, quick tiles, today sales, online orders, low stock, customer balances. Marketing placeholder page.
- Roles separated: Reception = repair shop only (dashboard, desk, quotes, parts view); Sales = counter, delivery notes, customers, online shop/orders, marketing; Technician = technician board only; Manager/Admin = everything. Menus and Firestore rules follow the roles (publish the new firestore.rules).
- New **Import products** wizard (`import.html`): Excel/CSV, choose column numbers per field, duplicate detection (in file and vs existing), update/skip, quantity set/add, review before saving, skipped-lines CSV.
- Fixed shell width when the ribbon is wide.

## v39
- New full-screen `receiving.html`: receiving-notes journal + big editor (supplier picker with old/new balance, scan/search, purchase & sale price per line with margin, new-product quick create, hold on this device, A4 print, edit/delete with stock + supplier-balance recalculation). Managers/admins only.

## v38
- New full-screen `delivery.html`: Delivery notes journal (period/search/filters, master list + lines panel, totals, CSV export) and a big delivery-note editor (customer picker with balance, product finder/scan, qty/price edit, price lists, payment/credit, hold, A4 print, edit with stock + history recalculation). Menus point to it; old inventory dialog button now opens it.

## v37
- Fixed blank POS in full-screen mode (shell grid row).
- POS redesigned: search-first left panel with category chips, big product tiles; right ticket with +/- qty, big total, payment buttons, quick cash tender + change due, large Complete button. Shortcuts: F1 new, F2 search, F3 complete, F8 hold, F9 customer, F12 repair price.

## v36 – Customer history
`customers.html` (Sales → Customers & debts): search customers by name/phone; click one to see the full ledger by date (invoices, payments, returns) with a running balance starting from zero. Add / edit / remove payments; open any invoice to change items, prices, quantities, discount, paid amount or delete it (stock and cash register follow), and the history recalculates. Rules: `payments` and `deliveries` update/delete now allowed for manager/admin.

## v35 – Order editing
Online orders: ✎ Edit order (change items, quantities, prices, customer/address, delivery fee; add items from the catalog; stock is adjusted automatically if already reserved), ⏸ Waiting for stock, 🗑 Delete (manager/admin), + New order (phone/walk-in). Each change can carry a message that appears on the customer's tracking page with an "Order modified" badge. Re-paste the updated shop block of `firestore.rules`.

## v33 – Shop sign-in
Clear sign-in errors, Google sign-in (Facebook optional via Online orders → Shop settings). Firebase console: Authentication → Sign-in method → enable Email/Password and Google (Facebook needs a Facebook app ID/secret); Authentication → Settings → Authorized domains → add your GitHub Pages domain (e.g. yourname.github.io).

## v31 – Catalog by brand
Stock → Parts catalog now opens on **brands** (Samsung, Apple, Xiaomi, …) → click a brand to see its **phones and tablets** as photo cards → click a model to see its parts (parts whose *compatible devices* list includes that model are shown too). Admin can set a phone photo with the 📷 button (stored in `settings/modelPhotos`); otherwise the photo of a part for that model is used. New search filters: part type, quality, stock (in / low / out), max sale price, plus search by reference, location and compatible device. Brand/model detection uses `data/phone-models.csv`.

## v30 – Online shop
- `shop.html` (+ `shop.js`): public storefront (EN/FR/AR, light/dark): landing page, search with suggestions, filters (category, brand, type, price, in stock), sorting, product pages, cart drawer, checkout as guest or with an account (Firebase email/password), cash on delivery, order tracking by code, customer account with order history and status timeline.
- `orders.html` (Sales → Online orders): staff receive orders (beep + dashboard banner), call/WhatsApp the customer, **Confirmed by phone → Start preparing (stock is deducted) → Add tracking number → Sent → Delivered**; cancel restocks. Admin: shop settings (delivery fee, free-delivery threshold, phone, announcement) and "Sync shop catalog".
- `shopsync.js`: publishes sanitised copies (normal selling price, quantity, photos, description — never buy/wholesale prices) into `shopItems` / `shopDetails`. Items finished in the Catalog builder are published automatically; stock changes update `shopItems.qty` automatically.
- **Deploy**: publish the new `firestore.rules`; in Firebase Auth enable Email/Password and add your GitHub Pages domain to *Authorized domains*; open Online orders → Sync shop catalog.

## v29 – Catalog builder (admin, mobile-friendly)
`catalog.html` (Stock → Catalog builder): goes through parts/accessories one by one; add photos (camera, gallery or screenshot), title, brand, category, product type (OEM / Original / Third party / Copy / Refurbished), colour, short + full description, compatible devices, warranty, tags, publish flag. Saved under `shop{…}` on the part/product document and marked `shop.done`; only unfinished items remain in the queue. Daily goal (default 20, editable with 🎯, stored in `settings/catalog`) shown as a progress ring and as a widget on the admin dashboard. Photos (≤5, 900 px) are stored inside the document, ready to feed a future e-commerce site.

## v25 – Arabic receipts
- Customer receipt: 57 mm wide × 80 mm long, RTL Arabic, logo (`logo.svg`, replace with your own PNG/SVG and set `SHOP.logo`), shop name/phone/address (`firebase-config.js` → `SHOP.address`), QR tracking, footer note.
- Workshop ticket: 45 × 35 mm — Tel, name, device, fault, CODE128 barcode, date.
- In the print dialog choose the matching paper size once (57×80 mm / 45×35 mm), margins none.

## v24 – no in-page tab rows, cache-proof loading
- The tab row inside each page (Catalogue / Receiving notes / Delivery notes / Movements / Import and the equivalents in POS, suppliers, treasury, stock counts, invoices, admin, technician, parts queue) is now always hidden; the toolbar buttons open exactly the same sections.
- All scripts, styles and page frames now load with a version tag (`?v=24`), so after uploading to GitHub the browser can no longer keep showing old files. If you change files later, bump the number.

## v23 – one navigation bar
- The top header with drop-down menus and the tab buttons inside each page are gone. There is now a single PME-style toolbar: the tabs (Workshop, Stock, Purchases, Sales, Finance, System) share one row with your name, role, theme, language and sign out, and the big icon buttons below reach every page and every section (for example Stock: Parts catalog, Receiving notes, Delivery notes, Movements, Import; Sales: Counter sale, Sales journal, Returns, Customers & debts, the three invoice types; System: Settings, Users, Repair bonuses, Customer messages, Audit log, Access rights). The ▾ button hides the buttons row. Phones: ☰ opens the same list.
- Settings: the colour palette swatches show their colours in every interface style (they were hidden by the PME/glass/Android button styles).

## v22 – one PME-style menu everywhere, settings Save, part editor
- The dark side menu is gone. A single top bar now holds the menus (Dashboard, File, Stock, Purchases, Sales, Workshop, Finance), your name and role, theme, language and sign out, with the PME-style toolbar (General / Additional / Workshop tabs) under it and a status bar at the bottom. The "▾" button hides or shows the toolbar. Menus open on hover and close when you click an item or move away (touch screens: tap). Phones: the ☰ button opens the same menus as a list.
- Any page opened directly (for example dashboard.html) is wrapped in this menu automatically, so the menus are always there. POS still goes full screen (Exit POS button).
- Settings: new Save bar. Changes preview instantly but are only stored when you press Save (Discard changes reverts).
- POS: the search box is cleared after you add an item, ready for the next one.
- New admin-only page: Stock > Part details editor. Browse every part and accessory (search, "not reviewed / no image / reviewed" filters, progress bar), fix the name (spelling hints and a Tidy button), reference, brand, type, quality (new "Copy" quality), model, compatible devices, location, notes, and upload or take a photo; Save & next writes it to the database and moves to the next one.

## v21 – top bar and icons
- Fixed the blank buttons in the top bar: the menu and sign-out buttons were drawn in white on a white bar. They now use theme colours and clean line icons (menu, new ticket, light/dark, sign out). The sidebar icons are the same line-icon set instead of emoji, so they look identical on every phone.
- Phone layout: the top bar keeps the title visible, the "New ticket" button becomes a round "+" icon, and the stat cards on the dashboard and CRM pages show two per row.

## v20 – navigation fix
- Fixed the app shell looping/refreshing on GitHub: every page called `setPersistence(...)` when it loaded, which moved the saved login between browser storages and signed the other open pages out, so the shell kept bouncing to the login page and back. That call is removed (the default persistence already keeps you signed in).
- A page now needs a confirmed sign-out (checked again after 1.5 s) before sending you to the login page, and the login page / shell refuse to load inside a frame.
- After uploading to GitHub, hard-refresh once (Ctrl+F5) so the browser drops the old cached scripts.

## v19 – customer relationship (CRM)
- Receipt QR: the QR on the customer receipt (with the line "Scan to track") opens `track.html?code=...`. If `trackUrl` in firebase-config.js is not set, the page's own address is used automatically.
- Tracking page: when a repair is ready / returned, the customer can leave 1-5 stars and a comment (one rating per ticket, stored in `feedback`).
- WhatsApp / SMS: when a device is Ready for pickup (or returned without repair), reception rows and the dashboard detail card show WhatsApp and SMS buttons (and Copy message) that open the customer's chat with a ready-made message and tracking link; the ticket is marked notified. Admin panel > Customer messages: country code (so local numbers like 0555... become international), default customer language and the message templates ({name} {device} {shop} {link} {price} {code}). The dashboard has a "Ready - not notified" card.
- CRM dashboard (`crm.html`, manager and admin): customers served, repeat customers, returns after repair and rate, incomplete repairs by reason, completion rate, quote approval rate, average repair time, on-time delivery, average rating and distribution, review rate, customers notified, new vs repeat customers per month, per-technician repaired/returns/rating, top customers, latest comments.
- Re-publish firestore.rules (adds feedback).

## v18 – new interface (app shell, dashboard, styles, palettes)
- **App shell** (`app.html`, the page everyone lands on after login): dark sidebar with grouped menus filtered by role, top bar (quick New ticket, light/dark switch, language, sign out), and every page opens inside the same window in its own frame that stays alive - switching pages never reloads or loses what you were typing. Pages still work when opened directly. Phones: the sidebar becomes a slide-in menu.
- **POS full screen**: Sales > POS hides the sidebar and top bar (and asks the browser for full screen); only the POS fills the screen, with a small "Exit POS" button.
- **Dashboard** (`dashboard.html`, default for reception, manager, admin): clean stat cards (click one to filter the list), a donut of devices by status, devices by technician, received over 14 days, and the list of current repairs (or a Board view with one column per status). Clicking a device opens a card on top of the page, with status, technician and level you can change, the parts, the quote and the history, without leaving the page. Quick buttons: New ticket, New quote, Return after repair, Request a part.
- **Styles** (Settings > Interface style): Modern, iOS glass (frosted translucent cards, blurred gradient background, springy animations), Android 16 (tonal Material surfaces, pill buttons), PME classic. **Mode**: Light / Calm / Dark. **Color palette**: 8 clickable palettes (default Sky blue, the colour of your store site) plus a custom colour. Settings apply instantly across all open pages.
- **Colour coding**: the same status colours everywhere (grey reception, amber diagnose, purple waiting approval, brown waiting parts, blue repair, green ready, red late).

## v17 – received-with checklist, storage locations, live board, movement & analysis
- Reception (New ticket and New quote): "Received with" checklist - device type (smartphone / tablet / other); for smartphones: no SIM / 1 SIM / 2 SIM and SIM tray present; accessories: phone cover, plastic cover, SIM tray opener; charger present. Stored on the ticket (`device`), printed in short on the receipt, shown on technician cards and the live board.
- Storage locations: parts and accessories get a location code - Shelf S01-S36, Drawer D001-D300, Charging drawer C001-C300 (Inventory > Edit part, and POS > Accessories). "Next free" suggests the first empty number. The code shows as a badge wherever you search or pick a part (inventory, POS, quote pages, parts queue). `locations.html` (Storage map): grids of all shelves and drawers (green = used), "Find a part" highlights where it is, click a cell to see its contents, and print labels (A4 sheets of codes) to number the real shelves and drawers. A part can have several codes (e.g. "D045, S12").
- Live board (`board.html`) is now the default start page for reception, manager and admin: one long column per status; devices move to the next column as their status changes (highlighted), filter by technician, search, only-late; click a device for details, history and a status change.
- Part "Movement" button (Inventory and POS accessories): every purchase, delivery, POS sale, use in repair, return, loss, adjustment, merge, and also "issued to technician" / "taken back" with balance, reference, note and user. "Analysis" button (manager, admin): current and average buy price, last purchase, lowest/highest, last price per supplier, purchase price history with % change, price-change log (buy, wholesale, sale, repair), monthly in/out chart. Price changes are logged from now on (edits, receiving notes, purchase orders); purchase history is read from past receiving notes.
- Re-publish firestore.rules (adds priceLog).

## v16 – returns after repair, return without repair, parts needed
- Reception > "Return after repair": type a name or phone, pick the device, choose Same problem / Another problem and write a note. A new ticket enters the normal flow, tagged as a return (links to the original ticket and remembers which technician repaired it). Tickets show a "Return" badge.
- Return without repair: the technician (Technician board > "Return without repair") or reception (price-change banner > "Customer declined") flags it as Unrepairable or a customer decision (high price, data loss, part unavailable, diagnosis only) with a note. New status "Return without repair"; reception hands it back (asks for an optional diagnosis fee, which is the only revenue counted for it). Requested parts are cancelled; issued parts show in the Parts queue to take back.
- Reports: Bonus report page now shows returns after repair per technician (with return rate) and returned-without-repair by reason; the manager overview shows monthly totals.
- Parts needed: a technician request for an out-of-stock part is flagged automatically; reception can add "Request a part". Inventory staff see a banner and a Parts needed tab (tick items, choose supplier, Create purchase order). Managers see a Parts needed list on the overview. When the purchase order is received the need is marked Received and reception gets a "Requested parts arrived" notification.
- Re-publish firestore.rules (adds partNeeds; inventory staff can read suppliers and create purchase orders).

## v15 – repair levels, technician workflow, bonuses
- Reception sets a repair level (0 Basic, 1 Normal, 2 Difficult, 3 Most difficult) and assigns a technician when receiving a device (ticket form and New quote). Technician accounts are created by the admin (Admin panel > Users); they appear in the assignment list automatically.
- `technician.html` (tablet dashboard): a technician sees only devices assigned to them. Per device: change status, "Request parts", "New quote" (second quote with a note), "Mark repaired". Tabs: My devices, History (all devices received for them), My stats (repaired devices by level and estimated bonus).
- New quote: the ticket moves to "Waiting approval" and reception sees a 🔔 banner (with a beep) with old and new price. Reception marks "customer contacted" and approves (confirming the price, which also updates the customer tracking page) or rejects.
- Parts: requested parts go to the new Inventory staff role (`partsqueue.html`): they issue or decline. Stock is deducted only when the technician marks the device repaired; the technician is then credited with that repair at its level.
- Admin panel > Repair bonuses: amount per level, with optional per-technician overrides. `techreport.html` (manager, admin): month report per technician (devices by level, bonus), Excel and print.
- New role: Inventory (add users with this role in Admin panel). Re-publish firestore.rules (technician reads limited to their own tickets; adds technicians, settings).

## v14 – interface style, stock counts, product merging
- Settings > Interface style > "PME classic": menu bar (File, Stock, Purchases, Sales...), ribbon with General / Additional / Workshop tabs and big icons, status bar, grid tables with a blue selected row, coloured price columns (buy green, wholesale blue, repair purple, sale pink) and PME-style POS buttons and total. Menus follow each person's role. Hidden on phones (the ribbon stays). Switch back to "Modern" any time.
- `stockmgmt.html` (manager, admin): stock counts - create a count (all, accessories or parts; filter by family, brand, location), enter or scan quantities, see differences and value, print them, then validate to adjust the stock (movements are logged and count as inventory gaps in Statistics). Merge products - move stock to the kept item, remember the old barcode as an alias (scans and searches still find it), and re-point open tickets, held sales and open purchase orders. Past documents keep the old code as history.
- Re-publish firestore.rules (adds stockCounts).

## v13 – PME Pro step 4 (part 2): purchase orders and invoices
- Suppliers > Orders: supplier purchase orders (numbered PO-year-0001), print for the supplier, receive goods fully or partly (creates the receiving note, adds stock, updates buy prices), cancel.
- `invoices.html`: proforma, sales invoices, credit-note invoices (reception, manager, admin) and purchase invoices / purchase credit notes (manager, admin). Numbers are sequential per type and year. Create manually or pick a source document (delivery note, sales return, receiving note, supplier return) to copy its lines. Optional VAT rate (prices are tax-inclusive), stamp duty and discount; A4 print; cancel (manager) or delete (admin).
- Invoices are documents only: they never change stock or balances (delivery notes, receiving notes and returns already do that).
- Re-publish firestore.rules (adds counters, purchaseOrders, invoices).

## v12 – mobile, login fix, fixed price
- Mobile: header scrolls sideways, tables become stacked cards on phones, dialogs go full-screen, bigger touch targets.
- Login: the app now waits for Firebase to restore the saved session before deciding, so a refresh stays on the same page (no bounce to the login screen).
- Prices are now wholesale, normal and repair only. The hidden "fixed price" = (normal + repair) / 2 is stored with each product and shown to admins only (Inventory, POS accessories, manager overview stock value). Special price (wholesale + normal) / 2 is unchanged (manager and admin).

## v11 – PME Pro step 4 (part 1): suppliers and returns
- `suppliers.html` (manager, admin): supplier list with balance due, statement per supplier (receiving notes, payments, returns), pay a supplier (cash out of a register), return goods to a supplier (stock out, credit note, optional cash refund).
- Receiving notes (Inventory): supplier name autocompletes from the supplier list; "Paid now" + register records the payment automatically.
- POS > Returns: sales returns / credit notes. Stock goes back, and the amount is credited to the customer account or refunded in cash from the default register. Customer debt and the profit statistics take returns into account.
- Re-publish firestore.rules (adds suppliers, supplierPayments, returns).

## v10 – PME Pro step 3: statistics (`statistics.html`, manager and admin)
- Table by day, month or year over a chosen period: purchases, POS and delivery sales, repair revenue, total sales, expenses, losses, inventory gap, gross profit and net profit with percentages; totals row; export to Excel; print / PDF.
- Gross profit = sales - cost of goods sold (POS lines use the buy price at the time of sale; repair parts use the buy price when the part is marked "Use"). Net profit = gross - expenses - losses - inventory gaps (manual stock adjustments valued at buy price). Repairs count when the ticket is returned.
- Depreciation is not tracked yet. Tickets whose parts were used before this version fall back to the current buy price.

## v9 – PME Pro step 2: treasury (`treasury.html`, manager and admin)
- Registers: several cash registers / bank accounts with a journal (cash in, cash out, running balance), transfers between registers. First visit: click "Create default registers" (Day register is the POS default).
- Automatic entries: POS cash sales and customer payments go into the default cash register; cash expenses go out of the register you pick.
- Expenses: type, sub-type, category, supplier, payment mode, amount excl. tax / VAT / stamp / total, register, "administrators only" flag.
- Losses: pick a product, quantity and cost; stock is reduced automatically (deleting a loss puts it back).
- Daily closing: opening, cash in/out, expected closing, counted cash, gap, observations; lock the day (only admin can unlock); day summary of sales, payments, expenses, losses and purchases.
- Manager overview now shows cash in registers, expenses and losses for the month.
- Re-publish firestore.rules (adds registers, cashEntries, expenses, losses, dayClosings).

## v8 – PME Pro step 1 (shop name: Mahdi Repair)
- Price levels per product: retail, wholesale, repair price, price 3 (blank = falls back to the normal price). POS has a price-level selector and a Repair-price toggle; quotes use the repair price when set.
- Brand on parts and accessories; POS filters by family, brand, location and stock; margin % column for managers.
- POS: held sales (save/resume, shared between computers), cash / card / transfer / on-credit payment, seller on each sale, F1 new sale, F3 complete, F8 hold, F9 customer, F12 repair price.
- Re-publish firestore.rules (adds heldSales). Import files accept optional repair, price3 and brand columns.

## v7 – Mahdi Repair, roles and security (AAA)
Shop name is now "Mahdi Repair" (`SHOP.name` in firebase-config.js).

**First-time setup**
1. In `firebase-config.js` put your email in `ADMINS`, and put the same email in the `isOwner()` list at the top of `firestore.rules`. Publish the rules.
2. Firebase console > Authentication: create that user (email + password).
3. Open the site and sign in: the owner account becomes **admin** automatically.
4. Admin panel > Users > "+ Add staff": create reception, technician and manager accounts. Staff without a role (or disabled) cannot enter.

**Roles and dashboards** (`index.html` is the login and sends each person to theirs)
- Reception: `reception.html` (tickets, new quote, POS, customers, payments; inventory read-only).
- Technician: `technician.html` (repair board, request/use parts, update status).
- Manager: `manager.html` (KPIs, stock alerts, debts, activity) plus all operations and inventory management.
- Admin: `admin.html` (users, roles, enable/disable, password reset, audit log, access table) plus everything else.

**AAA**
- Authentication: Firebase email/password, password reset, automatic sign-out after `IDLE_MINUTES` of inactivity.
- Authorization: enforced by `firestore.rules` on the server (the pages also hide what a role cannot use).
- Accounting: every login, ticket change, sale, payment and user change is written to the audit log; stock movements are logged too.

## v6 – Images, languages, settings
- Part and accessory images: upload, take a photo (phones), or paste a link. Photos are shrunk to ~240 px and stored inside the part record (no Firebase Storage needed). Shown in Inventory, POS and both quote pages.
- Languages: English, French, Arabic (RTL) via the EN/FR/AR switch in every header or Settings. Translations live in the `RAW` list in `ui.js`: add a line `English|French|Arabic` to translate more text.
- `settings.html`: language, theme (Light / Calm / Dark), accent colour, text size, Easy view, currency (symbol, position, decimals). Saved per device. The customer tracking page shows prices in the currency the shop used when the quote was saved.
- New files: `ui.js`, `settings.html`.

## v5 – Demo data and catalogs
- `seed.html` (open while signed in): loads demo parts, accessories, customers, tickets and POS sales; "Remove demo data" deletes only them.
- `data/`: phone-models.csv (320 models), part-types.csv (18 replaceable parts, no main board/ICs), accessories.csv (import in POS › Accessories), parts-sample.csv (import in Inventory › Import), plus all in repair-desk-catalog.xlsx.

## v4 – POS
- Re-publish `firestore.rules` (adds products, customers, payments).
- Accessories live in their own collection (`products`), separate from repair parts. Stock in: Inventory › Receiving note (accessories and parts both appear in the line picker). Stock out: POS or Delivery note.
- POS sales are saved as delivery notes (`deliveries`, source `pos`). Customer debt = delivery-notes total − amounts paid at sale − payments received.

## v3 – Quote-first flow
Dashboard > New quote: type the model, click OK, pick a part card, add compatible inventory items and services, then "Customer approved – submit" to create the ticket (parts stay "quoted"; technician uses them from "Parts & quote" to deduct stock) and print the receipt.

## v2 – Inventory
- Re-publish `firestore.rules` (new collections: parts, movements, receivings, deliveries).
- Put the owner's login email(s) in `ADMINS` in `firebase-config.js`: only they see the special price.
- Import: Inventory > Import (Excel/CSV, template included). Then use "Parts & quote" on any ticket.

## v1 – Repair Desk (first version)
The first setup steps of the original Repair Desk (Firebase project, `firebase-config.js`, GitHub Pages). They were replaced by `config.json` and GitHub variables in v72; the current setup is in [docs/SETUP.md](docs/SETUP.md). The original steps were:
1. Firebase console: create project > add Web app > copy config into `firebase-config.js`.
2. Build > Authentication > enable Email/Password; add your staff users.
3. Build > Firestore Database > create; paste `firestore.rules` in Rules tab and Publish.
4. Edit `SHOP` in `firebase-config.js` (name, phone, and the public URL of `track.html`).
5. Push all files to a GitHub repo > Settings > Pages > deploy from main branch (root).
6. Add your GitHub Pages domain in Firebase > Authentication > Settings > Authorized domains.
Printing: in the print dialog choose the Citizen CT-S300II, margins None, scale 100%; set paper size to match (80x50 / 45x35 mm) in the printer preferences once.
