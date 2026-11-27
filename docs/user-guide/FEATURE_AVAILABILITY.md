# One Stop OSS — Feature Availability

This page lists what One Stop OSS can and cannot do. It is based on a review of the software itself, not on plans or screen designs.

**Review date:** 27 November 2026

## What the labels mean

| Label | Meaning |
|---|---|
| ✅ **Fully implemented** | Works from start to finish: the screen, the business rules and saving the data |
| 🟡 **Partially implemented** | Works, but with limits explained in the notes |
| 🧪 **Mock / demo** | Looks like a feature but does not really work |
| ❌ **Not implemented** | Not in the software |
| ⚙️ **Requires external configuration** | Built, but needs a technical set-up outside OSS before it works |

> **No mock or demo features were found.** Every screen in OSS Admin saves real data and follows real business rules.

---

## Access and users

| Feature | Status | Notes |
|---|---|---|
| Admin sign-in with email and password | ✅ ⚙️ | The sign-in service must be configured on the server. Without it, the page says "Admin unavailable". |
| Forgot password (reset email) | ✅ | The reset email is sent by Firebase |
| Sign out, and a message when a session expires | ✅ | |
| Two roles: Owner and Staff | ✅ | No other roles exist and you cannot customise permissions |
| Add or remove admin users | 🟡 | Owner only. The person's sign-in account must first be created in Firebase Authentication, outside OSS. |
| Owner accounts set on the server ("set by ADMIN_UIDS") | ⚙️ | Can only be changed by a technical administrator |
| Audit log | 🟡 | Owner only. Shows the latest 60 actions. You cannot search or export it. |
| Test-environment banner | ✅ | Warns when you are using test data instead of the live data |

## Dashboard

| Feature | Status | Notes |
|---|---|---|
| Orders awaiting confirmation and orders to fulfil | ✅ | |
| Sales (invoiced value) for a chosen date range | ✅ | Defaults to the current month. Cancelled invoices are not counted. |
| Total outstanding payments | ✅ | |
| Product counts (active, low stock, out of stock, not counted, needs review) | ✅ | |
| Recent orders and stock alerts | ✅ | Shows 6 recent orders and up to 10 low-stock and 10 out-of-stock items |
| Charts or trend graphs | ❌ | |

## Products and catalogue

| Feature | Status | Notes |
|---|---|---|
| Add, edit and view products | ✅ | |
| Automatic product codes (OSS_###) | ✅ | |
| Regular price, discounted price, GST rate, HSN code, unit | ✅ | |
| Per-product minimum order quantity (MOQ) | ✅ | Applied to website orders and staff-created orders |
| Show as Active, Hidden or Archived | ✅ | |
| Manual stock status (In stock, Coming soon, Out of stock) | ✅ | Used until the product's stock is counted |
| Featured on homepage, display order | ✅ | |
| Specifications and description | ✅ | |
| Delete a product permanently | 🟡 | Only if it has never been ordered and has no stock |
| "Needs review" flags with a **Mark checked** button | ✅ | |
| Warning when two people edit the same product at once | ✅ | |
| Product variants (size, colour) | ❌ | Each variant must be added as a separate product |
| Barcode or QR code | ❌ | |
| Cost price or profit margin | ❌ | |
| Bulk price change | 🟡 | Only by exporting to a spreadsheet, editing it and importing it again |

## Product images

| Feature | Status | Notes |
|---|---|---|
| Upload, replace, reorder, set main photo, remove (up to 8 per product) | ✅ ⚙️ | Needs the Cloudinary image service configured on the server |
| Add a photo from a web link | ✅ ⚙️ | Same set-up needed |
| Image library (in use, unused, deleted) | ✅ | |
| Delete unused images permanently | ✅ ⚙️ | Owner only |
| Moving the old photos from the project folder into Cloudinary | ⚙️ | A technical step that has to be run with approval. Old photos keep working until it is done. |

## Categories

| Feature | Status | Notes |
|---|---|---|
| Create, rename and archive categories and subcategories | ✅ | Archiving moves the category's products to another category |
| Reorder categories | 🟡 | Only top-level categories can be reordered |
| Create a category from the product form | ✅ | |

## Spreadsheet import and export

| Feature | Status | Notes |
|---|---|---|
| Export the product catalogue to CSV | ✅ | |
| Import products from CSV, with a check first | ✅ | Up to 1,000 rows. Existing products are updated only if you tick the option. |
| Import stock quantities | ❌ | Stock must be entered in Inventory, so that every change is recorded |
| Import or export customers, orders or invoices | ❌ | |

## Inventory

| Feature | Status | Notes |
|---|---|---|
| Initial stock count, then increase, decrease and correction (a reason is required) | ✅ | |
| On hand, reserved and available stock | ✅ | |
| Low-stock alerts | ✅ | An alert level must be set for each product |
| Full stock movement history, showing who made each change | ✅ | |
| Automatic reserve on confirm, deduct on dispatch, release on cancel | ✅ | |
| Automatic deduction for offline invoices, and restore when cancelled | ✅ | |
| Protection against selling more than you have | ✅ | Only for products whose stock has been counted |
| Products with uncounted stock | 🟡 | Not tracked or limited. Only the manual stock status applies. |
| Several warehouses or locations | ❌ | |
| Batch or expiry tracking | ❌ | |
| Purchase orders and supplier management | ❌ | No supplier records exist. Put the supplier bill number in the adjustment reason instead. |

## Customers

| Feature | Status | Notes |
|---|---|---|
| Customer records created automatically from orders and offline invoices | ✅ | One record per mobile number. Offline invoices without a phone number do not create a record. |
| Search, view history, view billed, paid and outstanding | ✅ | The list loads the 1,000 most recently updated customers |
| Edit customer details | 🟡 | The phone number cannot be changed |
| Add a customer directly (without an order or invoice) | ❌ | |
| Delete or merge customers | ❌ | |
| Customer login on the website | ❌ | |

## Website (customer side)

| Feature | Status | Notes |
|---|---|---|
| Browse, search, filter and sort the catalogue | ✅ | |
| Product pages with related products | ✅ | |
| Order list (cart) and order submission | ✅ | The cart is saved only in the customer's own browser |
| MOQ and minimum order value checks | ✅ | The minimum order value only applies when every item has a price |
| Ordering "Price on request" items | ✅ | Staff set the price before confirming |
| Protection against repeated orders | ✅ | At most 5 orders per phone number per hour, plus a limit per device |
| WhatsApp enquiry and "Send order on WhatsApp" buttons | ✅ | They open WhatsApp with a ready-made message, which the customer sends |
| Online payment | ❌ | |
| Order tracking page for customers | ❌ | |
| Delivery or shipping charges | ❌ | |
| Coupons or promo codes | ❌ | |

## Orders

| Feature | Status | Notes |
|---|---|---|
| Website orders arrive as Pending confirmation | ✅ | |
| Staff create orders, with optional custom prices | ✅ | The minimum order value does not apply |
| Edit items, prices and place of supply | 🟡 | Only while the order is Pending confirmation |
| Confirm, Processing, Dispatched, Completed, Cancelled | ✅ | |
| Cancel after dispatch | ❌ | Not allowed |
| Internal notes and status history | ✅ | |
| Search by order number, phone or name; filter by status | ✅ | Searching by name only looks at the 500 most recent orders |
| Number of pending orders shown in the menu | ✅ | |
| Partial dispatch | ❌ | The whole order is dispatched at once |

## Invoices

| Feature | Status | Notes |
|---|---|---|
| Preview and issue an invoice from a confirmed order | ✅ | |
| Offline (walk-in) invoices without an order | ✅ | |
| Live total shown while building an offline invoice | ✅ | |
| No MOQ on offline invoices | 🟡 | **Needs verification.** This change was found in edits that had not yet been saved to the project history at the time of review. Check that it is live. |
| Sequential numbers per financial year, one series for order and offline invoices | ✅ | e.g. OSS/2026-27/0001 |
| Invoices locked once issued; cancelled with a reason; corrected copy | ✅ | |
| PDF download and printing | ✅ | |
| Standard terms printed on every invoice | ✅ | Built in and cannot be changed in Settings |
| Protection against creating the same invoice twice | ✅ | For offline invoices |
| Credit notes or returns | ❌ | |
| Invoices in other currencies or languages | ❌ | |
| Searching the Invoices page by customer name | ❌ | Exact invoice or order number only. The Offline Invoices page can search by name or phone. |

## GST and tax

| Feature | Status | Notes |
|---|---|---|
| GST off or on (off by default) | ✅ | Turning it on needs a GSTIN and business state that match |
| Prices that include GST, or GST added on top | ✅ | |
| Per-product and per-line GST rates (0–40%) | ✅ | |
| CGST + SGST or IGST chosen from the place of supply | ✅ | |
| Tax breakdown by rate on the invoice | ✅ | |
| Round off to the nearest rupee | ✅ | Can be turned off in Settings |
| Amount in words (Indian numbering) | ✅ | |
| GST returns, e-invoicing or e-way bills | ❌ | |

## Payments

| Feature | Status | Notes |
|---|---|---|
| Record payments by hand (cash, UPI, bank transfer, cheque, card, other) | ✅ | |
| Part payments; unpaid, partially paid and paid status | ✅ | |
| Void a payment, with a reason | ✅ | Owner only |
| Customer totals for billed, paid and outstanding | ✅ | |
| Online payment gateway or bank reconciliation | ❌ | |
| Refunds | ❌ | The standard terms say there are no refunds |
| Payment reminders | ❌ | |

## Sharing and notifications

| Feature | Status | Notes |
|---|---|---|
| Share an invoice on WhatsApp | 🟡 | On phones the PDF is attached through the share menu. On computers the PDF downloads and WhatsApp opens with a message, and you attach the file yourself. You always press send. |
| Secure 7-day download link for invoices | ✅ ⚙️ | Needs a secret key set on the server |
| Share status (ready, share opened, marked as sent) | ✅ | "Marked as sent" is set by you, not detected automatically |
| Automatic WhatsApp sending (WhatsApp Business API) | ❌ | |
| Email or SMS notifications | ❌ | |

## Reports

| Feature | Status | Notes |
|---|---|---|
| Dashboard figures | ✅ | |
| Unpaid and partially paid invoice lists | ✅ | |
| Sales by product, category, staff or payment method | ❌ | |
| Profit reports | ❌ | |
| Downloadable sales or payment reports | ❌ | Only the product catalogue can be exported |

## Settings

| Feature | Status | Notes |
|---|---|---|
| Business details, GST settings, invoice prefix, round off, minimum order value, payment details, notes and terms | ✅ | Owner only. Staff can view them but not change them. |
| Logo upload | ❌ | The logo is fixed in the software |

---

## Things that need checking

| Item | Why |
|---|---|
| No MOQ on offline invoices | Found in changes not yet saved to the project history. Check it is live. |
| Whether the image service, secure invoice links and admin sign-in are set up on the live site | Ask your technical administrator to check the site's health status page |
| The invoice PDF layout | The on-screen invoice was reviewed and is designed to match the PDF. The PDF itself was not generated during this review. |
| The live website address | Not recorded in the project |
