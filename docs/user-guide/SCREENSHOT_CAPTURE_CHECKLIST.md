# One Stop OSS — Screenshot Capture Checklist

The user guide does not contain screenshots yet. **No screenshots have been made up.** This checklist lists the real screens to capture, the state each screen should be in, and where each picture goes in the [Complete User Guide](ONE_STOP_OSS_COMPLETE_USER_GUIDE.md).

## Before you start

1. **Use the test environment, not live business data.** Screenshots must not show real customer names, phone numbers, GSTINs or amounts. The developer can start a test copy loaded with sample data. Its sign-in accounts are `owner@oss.test` (Owner), `staff@oss.test` (Staff) and `viewer@oss.test` (not an admin). The developer has the password.
2. **Hide the test banner** before taking screenshots that will go in the guide, or crop it out. On the test copy, a yellow bar says "Local test environment".
3. **Use dummy data only.** For example, customer "Ravi Traders", phone 98765 43210, and GSTIN left blank unless the screenshot is about GST.
4. **Desktop screenshots:** browser window at about 1366 × 768 or 1920 × 1080, zoom 100%.
5. **Mobile screenshots:** a phone or browser phone view at 375 px wide.
6. **File names:** use the ID shown below, for example `S07-offline-new-filled.png`. Save the files in `docs/user-guide/images/`.
7. **Labels:** add numbered circles (①②③) and arrows matching the numbered steps in the guide section listed.

---

## Getting started (Chapter 2)

| ID | Screen / where to go | State to set up | Annotate | Guide section |
|---|---|---|---|---|
| S01 | Sign-in page `/admin.html` | Empty form | ① Email ② Password ③ Sign in ④ Forgot password? | 2.2, 2.3 |
| S02 | Sign-in page | After a wrong password | The red error message | 2.2 |
| S03 | Sign-in page | Signed in as `viewer@oss.test` | "This account is not authorized for OSS Admin." | 2.2 |
| S04 | Any page, desktop | Signed in as Owner, sidebar expanded | Each menu item; the pending-orders number next to Orders; the user, role and **Sign out** area | 2.5, 2.6 |
| S05 | Any page, desktop | Sidebar collapsed to icons | **Collapse sidebar** button | 2.6 |
| S06 | Dashboard, mobile (375 px) | Menu closed, then a second shot with the menu open | ☰ button; the open menu | 2.7 |

## Dashboard (Chapter 3)

| ID | Screen | State | Annotate | Section |
|---|---|---|---|---|
| S10 | Dashboard | At least 1 pending order, 1 low-stock item, 1 unpaid invoice | ① Awaiting confirmation ② Orders to fulfil ③ Sales ④ Outstanding payments | 3.2 |
| S11 | Dashboard, second row | Some products not counted or needing review | Each product box | 3.3 |
| S12 | Dashboard | Sales period changed to a custom range | Date boxes and **Apply** | 3.4 |
| S13 | Dashboard, lower half | Recent orders and Stock alerts filled in | The two panels | 3.5, 3.6 |

## Products (Chapter 4)

| ID | Screen | State | Annotate | Section |
|---|---|---|---|---|
| S20 | Products, grid view | Default list | Search, filters, sort, grid/table buttons, **Export CSV**, **Import CSV**, **Add product** | 4.1 |
| S21 | Products, table view | Filter set to **Needs review** | Warning badges | 4.1, 4.4 |
| S22 | Add product | Form filled with example data (Workflow A), not yet saved | Each field in Product details | 4.2 |
| S23 | Add product, Price and Availability panels | Filled in | Regular price, Discounted price, GST rate, MOQ, Publication, Stock status, Low-stock alert | 4.7, 4.8, 4.9 |
| S24 | Product editor, Images section | 2–3 images, one marked Main | ★ ‹ › ⟳ ✕ tools; **Upload photo**; **Choose from image library**; link box | 4.5 |
| S25 | Image library pop-up | Opened from the product editor | Filter box; In use / Unused badges | 4.5 |
| S26 | Product editor | Error after entering a discounted price above the regular price | Red field error | 4.7 |
| S27 | Product editor | Existing product that has been ordered | **Archive product**; greyed-out **Delete permanently** with its explanation | 4.9 |
| S28 | Delete confirmation | For a product never ordered | The box where you type the SKU | 4.9 |
| S29 | Images page | Mix of In use and Unused | Status filter; **Delete from Cloudinary** (Owner) | 4.6 |
| S30 | Categories page | With subcategories | **+ New category**, **+ Sub**, ↑ ↓, **Edit**, **Archive** | 4.10 |
| S31 | Archive category pop-up | Category that has products | **Move products to** drop-down | 4.10 |
| S32 | Import CSV | After **Check file**, with New, SKU exists and Error rows | Result badges; update checkbox; **Import** button | 4.11 |

## Inventory (Chapter 5)

| ID | Screen | State | Annotate | Section |
|---|---|---|---|---|
| S40 | Inventory list | Mix of tracked and not-counted products | On hand, Reserved, Available, Alert at; **Adjust** and **Enter initial stock** buttons | 5.1, 5.2 |
| S41 | Adjust pop-up, not counted | **Initial stock count** filled in (50, "Opening stock count") | Fields | 5.3 |
| S42 | Adjust pop-up, tracked | **Stock received (increase)** selected | On hand / Reserved / Available summary; Adjustment options | 5.4 |
| S43 | Product stock page | After reserve, sale and dispatch movements | The four figures; Movement history columns | 5.6 |
| S44 | Adjust pop-up | Error: "Stock cannot be set below N" | Error | 5.7 |

## Customers (Chapter 6)

| ID | Screen | State | Annotate | Section |
|---|---|---|---|---|
| S50 | Customers list | Several customers, one with an outstanding balance | Search box; amber Outstanding badge | 6.2 |
| S51 | Customer page | Customer with orders and invoices | Orders, Total billed, Paid, Outstanding; **WhatsApp**, **Edit details**, **+ New order for customer** | 6.3 |
| S52 | Edit customer pop-up | Open | Note that the phone number cannot be changed | 6.4 |

## Offline invoices (Chapter 7)

| ID | Screen | State | Annotate | Section |
|---|---|---|---|---|
| S60 | Offline Invoices list | 3–4 invoices with different payment and WhatsApp statuses, one cancelled | Columns; search; **New invoice** | 7.1 |
| S61 | New offline invoice | Empty | ① Products ② Customer ③ Note ④ Summary ⑤ **Create Invoice** | 7.3 |
| S62 | New offline invoice | Product search open after typing "bottle" | Search results | 7.4 |
| S63 | New offline invoice | Example from section 7.15: two lines, a custom price on the folding chair, customer "Ravi Traders", Summary showing ₹3,047.00 | Qty, Unit price, GST drop-down, ✕; Summary lines | 7.5–7.10, 7.15 |
| S64 | New offline invoice | Product with no price added | Summary warning "No catalogue price for…" | 7.7 |
| S65 | New offline invoice | **GST details** expanded; GST turned on in Settings; no state chosen | "GST is on: choose the customer's state" warning | 7.9 |
| S66 | New offline invoice | Invalid phone number typed | Red phone hint | 7.8 |
| S67 | Offline invoice page just after creating it | Green "Invoice created and saved" banner | Banner buttons; **Download PDF**; **Print** | 7.10 |
| S68 | Invoice page, right-hand cards | Unpaid invoice | **Share with customer** card; **Payments** card; **Corrections** card | 7.11 |
| S69 | Invoice page after clicking **Send Invoice on WhatsApp** (desktop) | Status "Share opened — delivery not confirmed"; blue help notice | Status badge; help text | 7.11 |
| S70 | Phone share sheet | On a real phone, after tapping **Send Invoice on WhatsApp** | WhatsApp in the share menu | 7.11 |
| S71 | Cancel invoice confirmation | Reason typed in | Reason box | 7.14 |
| S72 | Cancelled offline invoice | After cancelling | CANCELLED stamp; **Create corrected invoice** | 7.14 |
| S73 | Corrected invoice (new) | Issued from S72 | "This invoice replaces cancelled invoice…" note | 7.14 |
| S74 | Invoice PDF | Downloaded PDF for the 7.15 example | Whole page | 7.15, 7.16 |
| S75 | Invoice PDF with GST on | Same-state customer, 18%, prices including GST | Taxable, GST and Tax columns; CGST/SGST breakdown; "Tax Invoice" title | 7.16, 11.2 |

## Orders (Chapter 8)

| ID | Screen | State | Annotate | Section |
|---|---|---|---|---|
| S80 | Website home / catalogue | Default | Search, categories, a product with an MOQ badge, **Add** button | 8.1 |
| S81 | Website product page | Product with MOQ above 1 | Price, MOQ note, WhatsApp button | 8.1 |
| S82 | Website **Your order** page | 2 items, one below its MOQ | Line warning; Order summary; minimum order value message; details form; **Submit order** | 8.2, 8.3 |
| S83 | Website order success page | After submitting | Order number; **Send order on WhatsApp** | 8.2 |
| S84 | Orders list | Mix of statuses and Website/Admin sources | Search; status filter; pending number in the menu | 8.8 |
| S85 | Order detail, pending | One item with **Not set** price | Yellow notice; **Edit items & prices**; **Confirm order**; **Cancel order** | 8.6 |
| S86 | Edit order pop-up | Open | Price boxes; Place of supply | 8.6 |
| S87 | Order detail, confirmed | After confirming | Progress steps; "N reserved" in the Stock column; **Preview & issue invoice** | 8.6 |
| S88 | Invoice preview pop-up | GST on | PREVIEW stamp; Place of supply; **Issue invoice** | 8.6 |
| S89 | Order detail, dispatched | After dispatching | "N dispatched" stock badge; History timeline | 8.6 |
| S90 | New order form | Filled in for a phone customer | Product lines; customer search; **Create order** | 8.5 |
| S91 | Cancel order confirmation | Reason typed in | Reason box | 8.7 |

## Payments (Chapter 9)

| ID | Screen | State | Annotate | Section |
|---|---|---|---|---|
| S100 | Record payment pop-up | Partial amount entered | Amount, Method, Payment date, Reference | 9.3 |
| S101 | Invoice Payments card | One payment and one voided payment | Partially paid badge; Void badge; **Void** button (Owner) | 9.4, 9.5 |
| S102 | Invoices list | Filter **Unpaid** | Payment filter; Offline badge | 9.7 |

## Settings (Chapter 11)

| ID | Screen | State | Annotate | Section |
|---|---|---|---|---|
| S110 | Settings, signed in as Owner | Example values only (no real GSTIN or bank details) | Business, Tax (GST), Orders & invoices panels; **Save settings** | 11.1, 11.2, 11.5 |
| S111 | Settings, signed in as Staff | Read-only | "Only the owner can change settings." | 11.3 |
| S112 | Settings, Admin users and Audit log | Owner | **Add admin by email**; Role; **Remove**; audit entries | 11.4, 11.6 |
| S113 | Settings | Error after choosing **Charge GST** with no GSTIN | Field errors | 11.2 |

## Workflow diagrams (optional)

The guide uses simple text diagrams. If you want designed pictures instead, produce:

| ID | Diagram | Based on |
|---|---|---|
| D01 | Two ways to sell (order vs offline invoice) | Guide section 1.5 |
| D02 | Order status flow | Guide section 8.4 |
| D03 | Stock: reserve, deduct and release | Guide sections 5.5 and 5.8 |
| D04 | Complete sales cycle | Guide workflow F (Chapter 12) |

---

## After capturing

- [ ] Check every image for real personal or financial data before saving it in the project
- [ ] Insert each image in the guide under the matching section, for example `![Sign-in page](images/S01-sign-in.png)`
- [ ] Check that the labels and arrows match the step numbers in the text
