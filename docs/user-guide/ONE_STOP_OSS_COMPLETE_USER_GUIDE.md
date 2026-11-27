# One Stop OSS — Complete User Guide

**Application:** OSS Admin and the OSS customer website
**Business:** ONE STOP SOLUTION (OSS) — *Every Problem, One Solution*
**Who this is for:** business owners, administrators, sales staff, inventory managers and anyone else who uses OSS day to day. You do not need any technical knowledge.

> **How to read this guide**
> - Chapters 1–3 explain what OSS is and how to find your way around.
> - Chapters 4–11 explain each part of the software in detail.
> - Chapter 12 walks through complete real-life tasks from start to finish.
> - Chapters 13–15 cover problems, common questions and daily checklists.
>
> Words in **bold** are the exact names of buttons, menus and fields you will see on screen.
>
> All prices, quantities and customer names in the examples are **made up for illustration**. Product names are taken from the OSS catalogue, but the prices shown are not real catalogue prices.

Related documents in this folder:
- [QUICK_START_GUIDE.md](QUICK_START_GUIDE.md) — a short guide for your first day.
- [DAILY_OPERATIONS_CHECKLIST.md](DAILY_OPERATIONS_CHECKLIST.md) — printable daily checklists.
- [FEATURE_AVAILABILITY.md](FEATURE_AVAILABILITY.md) — what the software can and cannot do.
- [SCREENSHOT_CAPTURE_CHECKLIST.md](SCREENSHOT_CAPTURE_CHECKLIST.md) — screenshots still to be added to this guide.

---

## Contents

1. [Introduction](#chapter-1--introduction)
2. [Getting Started](#chapter-2--getting-started)
3. [Dashboard](#chapter-3--dashboard)
4. [Product Management](#chapter-4--product-management)
5. [Inventory Management](#chapter-5--inventory-management)
6. [Customer Management](#chapter-6--customer-management)
7. [Offline Invoice Creation](#chapter-7--offline-invoice-creation)
8. [Online Ordering and Sales](#chapter-8--online-ordering-and-sales)
9. [Payments and Transactions](#chapter-9--payments-and-transactions)
10. [Reports and Analytics](#chapter-10--reports-and-analytics)
11. [Settings and Administration](#chapter-11--settings-and-administration)
12. [Complete Business Workflows](#chapter-12--complete-business-workflows)
13. [Common Problems and Solutions](#chapter-13--common-problems-and-solutions)
14. [Frequently Asked Questions](#chapter-14--frequently-asked-questions)
15. [Daily Operations Checklist](#chapter-15--daily-operations-checklist)
- [Glossary](#glossary)

---

## Chapter 1 – Introduction

### 1.1 What is One Stop OSS?

One Stop OSS is the software ONE STOP SOLUTION uses to run its wholesale business. It has two parts:

| Part | Who uses it | What it is for |
|---|---|---|
| **Customer website** (the public catalogue) | Your customers | Browse products, build an order list, submit an order, contact you on WhatsApp. |
| **OSS Admin** (the private admin panel) | You and your staff | Manage products, stock, orders, invoices, payments, customers and business settings. |

Everything is stored in one central place. When you change a product in OSS Admin, the website shows the change within about 10 seconds.

### 1.2 What problems does it solve?

| Without OSS | With OSS |
|---|---|
| Product lists kept in notebooks or spreadsheets | One catalogue shared by the website and the admin panel |
| Orders arrive as scattered WhatsApp messages | Website orders arrive in one **Orders** list with an order number |
| Stock counted by memory | Stock is counted, reserved for orders and reduced automatically |
| Invoices typed by hand, numbering mistakes | Invoices are calculated automatically and numbered in sequence |
| No clear view of who owes money | Every invoice shows paid amount and balance due; the dashboard shows the total outstanding |
| No record of who changed what | Every important action is recorded in an audit log |

### 1.3 Who should use it?

- **Business owner** — sees the full picture, controls settings, adds staff, can undo payments.
- **Admin / office staff** — handles orders, invoices and customers.
- **Sales staff** — bills walk-in and phone customers with **Offline Invoices**, records payments.
- **Inventory manager** — records stock received, corrects counts, watches low-stock alerts.

In the software there are only **two access levels**: **Owner** and **Staff**. See [Chapter 11](#113-user-roles-owner-and-staff) for exactly what each can do.

### 1.4 How does it help the business?

- Customers can order at any time from the website, even when the shop is closed.
- Prices, discounts and GST are calculated by the system, so totals are consistent.
- Stock is protected: the system will not let you sell more than you have (for products whose stock is counted).
- Invoices are ready as a PDF to download, print or send on WhatsApp.
- The dashboard shows what needs attention today.

### 1.5 Overview of the complete business workflow

There are **two ways to make a sale** in OSS. It is important to understand the difference.

```
 ONLINE / ORDER-BASED SALE                     OFFLINE / WALK-IN SALE
 (website order, or an order you create)       (customer at the counter or on the phone)

 Customer submits order on website             Staff opens Offline Invoices → New invoice
   or staff creates order in Orders                         │
              │                                             ▼
              ▼                                 Add products, customer, prices
   Order: "Pending confirmation"                            │
              │  (staff checks prices, stock)               ▼
              ▼                                 Click "Create Invoice"
   Confirm order → stock is RESERVED              → invoice number assigned
              │                                   → stock is REDUCED immediately
              ▼                                             │
   Preview & issue invoice → invoice number                 │
              │                                             │
              ▼                                             │
   Mark dispatched → stock is REDUCED                       │
              │                                             │
              ▼                                             ▼
   Mark completed                               Send PDF on WhatsApp / print
              │                                             │
              └──────────────► Record payment(s) ◄──────────┘
                                     │
                                     ▼
                         Invoice shows Paid / Partially paid / Unpaid
```

| | Order-based sale | Offline invoice |
|---|---|---|
| Starts from | A website order or **Orders → + New order** | **Offline Invoices → New invoice** |
| Has an order number (ORD-…) | Yes | No |
| Customer phone number | Required | Optional |
| Minimum quantity per product (MOQ) | Enforced | Not enforced *(see note in [7.6](#76-quantities-and-minimum-order-quantity))* |
| Minimum order value (₹500 by default) | Website orders only | Not applied |
| When stock is reduced | When the order is **dispatched** | As soon as the invoice is **created** |
| Invoice number series | Shared — both types use the same series | Shared |

---

## Chapter 2 – Getting Started

### 2.1 How to access the software

| What | Where |
|---|---|
| Customer website | The main website address, opening `index.html` |
| OSS Admin | The same website address followed by **`/admin.html`** |

> **Needs business-owner input:** write your live website address here so staff can bookmark it: `______________________`. Admin address: `______________________/admin.html`

You need:
- A computer, tablet or phone with an internet connection and a modern web browser (Chrome, Edge, Safari or Firefox).
- An OSS Admin account (an email and password) given to you by the owner. See [11.4](#114-adding-and-removing-admin-users).

### 2.2 Signing in

1. Open the admin address in your browser.
   *You see the OSS logo, the title **OSS Admin** and a sign-in form.*
2. Type your **Email**.
3. Type your **Password**.
4. Click **Sign in**.
   *The button shows a loading spinner, then **Checking access…** appears briefly.*
5. If your account is allowed, the dashboard opens.

**If something goes wrong**, a red message appears under the button:

| Message | Meaning | What to do |
|---|---|---|
| Incorrect email or password. | The email or password is wrong. | Check for typing mistakes and Caps Lock. Use **Forgot password?** if needed. |
| Enter your email and password. | One of the boxes is empty. | Fill in both boxes. |
| This account is disabled. | Your sign-in has been switched off. | Contact the owner. |
| Too many attempts. Please wait and try again. | Too many wrong passwords in a short time. | Wait a few minutes, then try again. |
| Network error. Check your internet connection. | The device is offline. | Reconnect to the internet. |
| This account is not authorized for OSS Admin. | Your email/password is correct, but you have not been given admin access. | Ask the owner to add you (see [11.4](#114-adding-and-removing-admin-users)). |

### 2.3 Forgot password

1. On the sign-in page, type your email in the **Email** box.
2. Click **Forgot password?**
3. A message says *"If this email has an account, a reset link has been sent."*
4. Open your email, click the reset link and choose a new password.
5. Return to OSS Admin and sign in with the new password.

> If you click **Forgot password?** without typing an email first, you will be asked to enter it.

### 2.4 Signing out

1. Look at the bottom of the left sidebar.
2. Click **Sign out**.
   *You return to the sign-in page.*

> **Tip:** Always sign out on shared or public computers.

If you are inactive for a long time, you may see *"Your session has expired. Please sign in again."* Simply sign in again — nothing you already saved is lost. Anything you had typed but **not yet saved** on the open screen may need to be re-entered.

### 2.5 The main screen layout

```
┌──────────────────────┬───────────────────────────────────────────────┐
│ [Logo] One Stop      │                                               │
│        Solution      │                                               │
│        Operations    │                                               │
│                      │        MAIN AREA                              │
│  Dashboard           │        (the page you selected appears here)   │
│  Orders        (3) ◄─┼── number of orders awaiting confirmation       │
│  Invoices            │                                               │
│  Offline Invoices    │                                               │
│  Products            │                                               │
│  Inventory           │                                               │
│  Categories          │                                               │
│  Images              │                                               │
│  Customers           │                                               │
│  Settings            │                                               │
│                      │                                               │
│ ──────────────────── │                                               │
│ (you@email) Owner    │                                               │
│ View public catalogue│                                               │
│ Sign out             │                                               │
│ Collapse sidebar     │                                               │
└──────────────────────┴───────────────────────────────────────────────┘
```

### 2.6 Understanding the menu

| Menu item | What it is for | Chapter |
|---|---|---|
| **Dashboard** | Today's summary: orders to review, sales, money owed, stock alerts | [3](#chapter-3--dashboard) |
| **Orders** | Website orders and orders you create; confirm, dispatch, invoice | [8](#chapter-8--online-ordering-and-sales) |
| **Invoices** | Every invoice (from orders and offline); payments; sharing | [9](#chapter-9--payments-and-transactions) |
| **Offline Invoices** | Bill walk-in and phone customers directly, without an order | [7](#chapter-7--offline-invoice-creation) |
| **Products** | Add and edit products, prices, photos; import/export a spreadsheet | [4](#chapter-4--product-management) |
| **Inventory** | Stock counts, stock adjustments and stock history | [5](#chapter-5--inventory-management) |
| **Categories** | Product categories and subcategories shown on the website | [4.10](#410-managing-categories) |
| **Images** | Library of all product photos; cleanup of unused photos | [4.6](#46-the-images-page-photo-library) |
| **Customers** | Customer records, their orders, invoices and outstanding balance | [6](#chapter-6--customer-management) |
| **Settings** | Business details, GST, invoice options, admin users, audit log | [11](#chapter-11--settings-and-administration) |

**Bottom of the sidebar:**
- Your email and role (**Owner** or **Staff**).
- The name of the data source (for example *Firebase: …*). If you ever see **Emulator data**, or a yellow banner saying *"Local test environment"*, you are in a **test copy**, not the live business data.
- **View public catalogue** — opens the customer website in a new tab.
- **Sign out**.
- **Collapse sidebar** (desktop only) — shrinks the menu to icons to give more room. Click again to expand. The system remembers your choice on that device.

The small number next to **Orders** shows how many orders are **awaiting confirmation** (it shows "99+" if there are 100 or more).

### 2.7 Using OSS on desktop, tablet and mobile

**Desktop / laptop:** the menu is always visible on the left.

**Phone and small tablets:**
1. A bar appears at the top of the screen with a **menu button (☰)**, the logo and *OSS Admin*.
2. Tap **☰** to open the menu.
3. Tap a menu item. The menu closes automatically.
4. To close the menu without choosing, tap the darkened area beside it.

On phones, tables (such as the order list) turn into stacked cards so they are easy to read.

> **Phone advantage:** when sharing an invoice on WhatsApp from a phone, the PDF can be attached directly through your phone's share menu. On a computer, the PDF downloads and you attach it yourself. See [7.11](#711-downloading-printing-and-sharing-the-invoice).

### 2.8 Common screen elements

| Element | What it does |
|---|---|
| **Green / red pop-up messages** (bottom of screen) | Confirm that something worked (green) or explain a problem (red). They disappear after a few seconds. |
| **Red message box inside a form** | Explains why something could not be saved. The form keeps everything you typed — fix the problem and try again. |
| **Confirmation box** | Appears before important actions (cancel, delete, issue). Read it, then confirm or go back. Some ask you to type a reason. |
| **Badges** (small coloured labels) | Show a status, for example *Paid* (green), *Partially paid* (amber), *Unpaid* (red). |
| **← Back links** (top left of a page) | Return to the previous list, e.g. **← Orders**. |
| **Load more** | Shows the next batch of rows in long lists. |
| **Something went wrong** box with **Try again** | The page could not load. Check your internet and click **Try again**. |

---

## Chapter 3 – Dashboard

The dashboard is the first page after signing in. It shows live figures calculated from saved orders, invoices and products. Most boxes can be **clicked** to open the matching list.

### 3.1 Top buttons

| Button | Opens |
|---|---|
| **+ New order** | A blank order form (see [8.5](#85-creating-an-order-yourself-for-a-phone-or-whatsapp-customer)) |
| **+ Add product** | A blank product form (see [4.2](#42-adding-a-new-product)) |

### 3.2 Main figures (top row)

| Box | What it shows | How to use it |
|---|---|---|
| **Awaiting confirmation** | Number of orders with status *Pending confirmation*. Highlighted when above zero. Hint: *New orders to review*. | Check this first every morning. Click to open those orders. |
| **Orders to fulfil** | Orders that are *Confirmed* or *Processing*. | These are orders you have accepted and need to pack and dispatch. |
| **Sales (date – date)** | Total value of **invoices issued** in the chosen period, and how many. Cancelled invoices are not counted. | Your billed sales for the period. Includes both order invoices and offline invoices. |
| **Outstanding payments** | Total balance still owed on active invoices that are *Unpaid* or *Partially paid*, and how many invoices. Highlighted when above zero. | Money customers still owe you. Click to see unpaid invoices. |

> **Important:** "Sales" means **invoiced** value, not money received. Money received is recorded separately as payments ([Chapter 9](#chapter-9--payments-and-transactions)).

### 3.3 Product figures (second row)

| Box | What it shows |
|---|---|
| **Active products** | Products currently shown on the website. |
| **Low stock** | Active products whose available stock has fallen to or below their low-stock alert level. Only counted for products whose stock is tracked and that have an alert level set. |
| **Out of stock** | Active products with no available stock (or marked out of stock). |
| **Stock not counted** | Active products where no initial stock count has been entered yet. Hint: *Record initial stock to track*. |
| **Needs review** | Products flagged for checking (for example, imported without a price) or with a missing photo. The hint shows how many have **no price** and how many have **no photo**. |

### 3.4 Sales period

By default the **Sales** figure covers the **1st of the current month up to today** (Indian time).

To change it:
1. In the **Sales period** bar, choose a start date in the first date box.
2. Choose an end date in the second date box.
3. Click **Apply**.
   *The Sales figure updates for the period you chose.*

### 3.5 Recent orders

Shows the 6 most recently created orders with order number, customer, status, total (or *Price pending*) and date. Click a row to open that order. **View all** opens the full **Orders** list.

### 3.6 Stock alerts

Lists up to 10 out-of-stock and 10 low-stock products, with a red **Out** badge or an amber **"N left"** badge. Click a product to open its stock page. If you have not entered any stock counts yet, this box says *"Stock tracking starts once you record initial stock counts in Inventory."*

### 3.7 How to interpret the dashboard

| You see | It means | Do this |
|---|---|---|
| Awaiting confirmation is above 0 | Customers are waiting for a reply | Open each order, check prices and stock, confirm or cancel |
| Outstanding payments is high | Customers owe money | Open the unpaid invoices and follow up |
| Many products under Needs review / no price | The catalogue is incomplete | Add prices so customers see real prices instead of "Price on request" |
| Stock not counted is high | Stock is not being tracked for those products | Enter initial stock counts in Inventory |
| Low stock items listed | You may run out soon | Re-order from your supplier, then record the stock when it arrives |

---

## Chapter 4 – Product Management

Open **Products** in the menu.

### 4.1 The product list

At the top: **Export CSV**, **Import CSV** and **Add product**.

**Searching and filtering:**

| Control | Options |
|---|---|
| Search box | Search by name, SKU (product code) or category |
| Category | All categories, or one category |
| Status | All statuses / **Active** / **Hidden** / **Archived** |
| Filter | All products / **Needs review** / **Photo missing** / **No price** / **Stock not counted** / **Out of stock / coming soon** |
| Sort | **SKU** / **Name** / **Price** / **Available stock** / **Recently updated** |
| Layout buttons | **Grid view** (picture tiles) or **Table view** (rows). Your choice is remembered on that device. |

Each product shows its photo, SKU, name, category, price (or *On request*), stock (or *Not counted*, with reserved units if any), availability badge and warning badges such as **No photo**, **Photo file missing** or **Review: price**.

The list shows 25 products per page. Use **Previous** and **Next** at the bottom.

Click any product to open it for editing.

### 4.2 Adding a new product

1. Click **Products** → **Add product** (or **+ Add product** on the dashboard).
2. Fill in **Product details**:

| Field | Required? | What to enter |
|---|---|---|
| **Product name** | Yes | Up to 160 characters, e.g. *1000ML STEEL WATER BOTTLE* |
| **SKU / product code** | No | Leave blank and the system creates the next code automatically (OSS_041, OSS_042 …). If you type one, use only letters, numbers, `_` and `-`. It must be unique. It is converted to capital letters. |
| **Unit** | No | e.g. *pcs*, *set*, *box*. Default is *pcs*. |
| **Category** | Yes | Choose one, or choose **+ Create new category…** and type the new name in **New category name**. |
| **Subcategory** | No | Appears only if the chosen category has subcategories. |
| **Description** | No | Up to 4,000 characters. Shown on the website. |
| **Specifications** | No | One per line in the format `Label: value`, e.g. `Capacity: 1 litre`. Up to 30 lines. Enter only verified details. |

3. Fill in **Price** (see [4.7](#47-product-pricing)).
4. Fill in **Availability** (see [4.9](#49-activating-hiding-archiving-and-deleting-products)).
5. Optionally add photos (see [4.5](#45-uploading-product-images)).
6. Click **Create product**.
   *A green message says "Product OSS_0XX created…", and the product's edit page opens.*

> A new product starts with **stock not counted**. To track its stock, go to **Inventory** and enter the initial stock (see [Chapter 5](#chapter-5--inventory-management)).

### 4.3 Editing product details

1. Open **Products** and click the product.
2. Change any fields.
3. Click **Save changes**.
   *A green message says "Saved… The website shows the change within about 10 seconds."*

Notes:
- If you click **Save changes** without changing anything, you see *"No changes to save."*
- Only the fields you changed are saved, so you will not accidentally overwrite another person's changes to other fields.
- If someone else changed the same product after you opened it, you see: *"This product was changed by someone else after you opened it…"* with a **Reload latest (discards your edits)** button. Click it, then make your change again.
- **Past orders and invoices never change** when you edit a product. They keep the name, price and tax that applied at the time.

Buttons at the top of an existing product:
- **View on site ↗** — opens the product's page on the customer website.
- **Stock & history** — opens the product's inventory page.

### 4.4 "Needs review" flags

Products imported from the old catalogue may show a yellow **Needs review** box listing items to check (for example price or stock). After you have checked or fixed an item, click **Mark checked** next to it. Entering the initial stock count clears the stock flag automatically.

### 4.5 Uploading product images

Photos are stored in an online image service (Cloudinary). A product can have **up to 8 images**. The **first image is the main photo** shown on the website.

> **Requires external configuration:** if the image service is not set up, you see the red message *"Image uploads are not configured on the server…"* and the upload buttons are greyed out. Existing photos still display. Contact your technical administrator.

**Upload a photo from your device:**
1. Open the product and scroll to **Images**.
2. Click **Upload photo**.
3. Choose a **JPEG, PNG or WebP** image.
   *The status line shows "Preparing photo…", "Uploading…", then "Verifying upload…". Large photos are reduced automatically.*
4. When it says *"Uploaded. Save the product to keep it."*, click **Save changes** (or **Create product**).

> **Important:** the photo is only linked to the product after you **save the product**.

**Choose a photo already uploaded:**
1. Click **Choose from image library**.
2. Use the filter box to search, then click a photo.
3. Save the product.

**Add a photo from a web link:**
1. Paste an address starting with `https://` into **Or add from a link**.
2. Click **Preview**. Check that the photo shows the right product and that you are allowed to use it.
3. Click **Copy to Cloudinary & add**. *The image is copied, so the product no longer depends on the other website.*
4. Save the product.

**Arrange photos** (buttons on each photo tile):

| Button | Action |
|---|---|
| ★ | Make this the main image |
| ‹ / › | Move left / right |
| ⟳ | Replace with a new photo |
| ✕ | Remove from this product (the photo is kept in the library as *Unused*) |

Then click **Save changes**.

A photo tile with a **Local file** badge is an old photo that has not yet been moved to the image service. It still works.

### 4.6 The Images page (photo library)

Open **Images** in the menu to see every uploaded photo, its size, date, status and which products use it.

| Status | Meaning |
|---|---|
| **In use** | Linked to at least one product |
| **Unused** | Not linked to any product (for example, removed from a product) |
| **Deleted** | Permanently removed from the image service |

Use the drop-down to show only one status. Only the **Owner** sees **Delete from Cloudinary**, and only on **Unused** photos. Deleting is permanent; old orders that showed the photo will show a placeholder. Photos in use cannot be deleted.

### 4.7 Product pricing

| Field | What it means |
|---|---|
| **Regular price** | The normal selling price per unit, in rupees (e.g. `249` or `249.50`). **Leave empty** to show *"Price on request"* on the website. |
| **Discounted price** | Optional sale price. Must be **lower** than the regular price. The customer pays this price; the website shows the regular price crossed out. |
| **GST rate** | 0%, 0.25%, 3%, 5%, 12%, 18%, 28% or 40%. Choose **Use default (Settings)** to use the business default rate. Only used when GST is switched on in Settings. |
| **HSN code** | 4 to 8 digits. Printed on invoices next to the product. |
| **Minimum order qty** | See [4.8](#48-minimum-order-quantity-moq). |

Rules the system checks:
- *"Discounted price must be lower than the regular price."*
- *"Set the regular price before a discounted price."*
- Amounts must be numbers with at most 2 decimal places, e.g. *249* or *249.50*.

> Whether prices include GST or have GST added on top is set once for the whole business in **Settings → Catalogue prices are** (see [11.2](#112-tax-gst-settings)).

### 4.8 Minimum Order Quantity (MOQ)

There are **two different minimums** in OSS. Do not confuse them.

| | Per-product minimum quantity (MOQ) | Minimum order value |
|---|---|---|
| Where set | Each product → **Minimum order qty** | **Settings → Minimum order value** |
| Default | 1 | ₹500 |
| Example | "Customer must buy at least 12 pcs of this bottle" | "The whole order must be at least ₹500" |
| Website orders | Enforced | Enforced (only when every item has a price) |
| Orders created by staff | Enforced | **Not** applied |
| Offline invoices | **Not** enforced *(see note in [7.6](#76-quantities-and-minimum-order-quantity))* | **Not** applied |

On the website, a product with MOQ above 1 shows **"MOQ 12 pcs"**, adding it to the order list starts at 12, and lowering the quantity below 12 removes it or shows *"Minimum order for this product is 12 pcs."*

### 4.9 Activating, hiding, archiving and deleting products

In the **Availability** section:

| Field | Options and meaning |
|---|---|
| **Publication** | **Active — shown on website** · **Hidden from website** · **Archived** (only for existing products) |
| **Stock status** (before stock is counted) | **In stock** · **Coming soon** · **Out of stock** — you set this by hand |
| **When out of stock, show** (after stock is counted) | **Out of stock** or **Coming soon** — what to display when stock reaches zero |
| **Low-stock alert at** | When available stock falls to this number or below, the product shows *Low Stock* and appears in dashboard alerts |
| **Feature on the homepage** | Tick to highlight the product on the website homepage |
| **Display order** | Lower numbers appear first. Leave empty for default order. |

**Which products can be sold?** A product can be added to an order or offline invoice only if it is **Active** and its availability is **In Stock** or **Low Stock**. *Coming soon*, *Out of stock*, *Hidden* and *Archived* products cannot be sold.

**Archive a product** (keeps history, hides it):
1. Open the product → click **Archive product**.
2. Confirm. *The product is hidden from the website; its order and stock history is kept.*

**Restore an archived product:**
1. Open it → click **Restore product**.
2. *It comes back as **Hidden**.* Change **Publication** to **Active** and save to show it on the website again.

**Delete a product permanently:**
1. Open the product → click **Delete permanently**.
2. Type the product's SKU exactly to confirm, then click **Delete**.

Deletion is blocked when:
- The product appears in any order: *"This product appears in existing orders. Archive it instead…"* (the button is greyed out).
- The product still has stock recorded: *"…Archive it, or adjust stock to zero first."*

> Use **Archive** in almost all cases. **Delete** is only for products created by mistake.

### 4.10 Managing categories

Open **Categories** in the menu. The order here is the order on the website.

| Action | Steps |
|---|---|
| **Create a category** | Click **+ New category** → enter **Name** (and optional **Description**) → **Save**. |
| **Create a subcategory** | Click **+ Sub** on the parent category row → enter name → **Save**. |
| **Rename** | Click **Edit** → change name/description → **Save**. |
| **Reorder** | Click **↑** or **↓** on a top-level category. |
| **Archive** | Click **Archive**. If products use it, choose **Move products to** another category of the same level, then click **Archive**. Products are never deleted. |
| **Restore** | Click **Restore** on an archived category. |

Rules:
- Two categories cannot have the same name: *"A category with this name already exists."*
- A category with active subcategories cannot be archived until those are archived or moved.
- The website shows only categories that are **not archived** and have at least one **active** product.

You can also create a new category while adding a product (**+ Create new category…**).

### 4.11 Product catalogue management with spreadsheets (CSV)

**Export the catalogue:**
1. **Products** → **Export CSV**.
   *A file named like `oss-products-2026-11-27.csv` downloads. Open it in Excel or Google Sheets.*

**Import products from a spreadsheet:**
1. **Products** → **Import CSV**.
2. Click the file box and choose a `.csv` file.
3. Click **Check file**.
   *A table shows each row as **New**, **SKU exists** or **Error**, with details.*
4. If any row has an error, fix the file and check it again. You cannot import while errors remain.
5. To also update existing products from the file, tick **Update the N existing product(s) with values from this file**. If you do not tick it, existing products are **skipped**.
6. Click **Import**.
   *A results table shows **Created**, **Updated**, **Skipped** or **Failed** for each row.*

File rules:
- Required columns: `sku`, `name`, `category`.
- Optional columns: `subcategory, description, price, salePrice, gstRate, hsn, minQty, unit, status, manualStatus, lowStockThreshold, featured, images, specs`.
- Prices in rupees. Separate multiple images with `|` and specifications with `;`.
- Up to 1,000 products per file. The same SKU must not appear twice.
- A new category name is created automatically; a subcategory must already exist.
- **Stock quantities are not imported.** Use Inventory.

> **Tip:** export first, edit that file, then import it. It already has the correct columns.

---

## Chapter 5 – Inventory Management

Open **Inventory** in the menu.

### 5.1 Understanding the stock numbers

| Term | Meaning |
|---|---|
| **On hand** | Units physically in your store. |
| **Reserved** | Units set aside for **confirmed orders** that have not been dispatched yet. |
| **Available** | On hand minus reserved. This is what you can still sell. It never goes below zero. |
| **Alert at** | The low-stock alert level. |
| **Not counted** | No initial stock count entered. The system does **not** track or limit stock for this product; it uses the manual stock status (In stock / Coming soon / Out of stock) instead. |

**Example:** On hand 50, Reserved 10 → Available 40.

### 5.2 The inventory list

- Search by name or SKU.
- Filter: **All products** / **Tracked** / **Not counted** / **Low stock** / **Out of stock**.
- Each row has a button: **Enter initial stock** (not counted yet) or **Adjust** (already counted).
- Below the list, **Recent stock movements** shows the last 30 stock changes for all products.

Click a product name to open its own page with four figures (**On hand**, **Reserved for orders**, **Available**, **Low-stock alert at**), the full **Movement history**, and buttons **Edit product** and **Adjust stock** / **Enter initial stock**.

### 5.3 Adding stock for the first time (initial stock count)

1. **Inventory** → find the product → click **Enter initial stock**.
   *A box opens saying stock has not been counted for this product.*
2. **Adjustment** is set to **Initial stock count**.
3. **Quantity**: enter the number you physically counted, e.g. `50`.
4. **Reason**: e.g. `Opening stock count 27 Nov` (at least 3 characters).
5. **Low-stock alert at** (optional): e.g. `10`.
6. Click **Save adjustment**.
   *"Stock updated." The product now shows On hand 50, Available 50. From now on, the system tracks and protects this product's stock.*

> The initial count can only be entered **once** per product. After that, use increase, decrease or correction.

### 5.4 Updating stock

1. **Inventory** → click **Adjust** on the product.
   *The box shows current On hand, Reserved and Available.*
2. Choose the **Adjustment**:

| Option | Use it when | Quantity means |
|---|---|---|
| **Stock received (increase)** | New stock arrives from a supplier, or goods come back | Units to **add** |
| **Stock removed (decrease)** | Damaged, lost, used as samples | Units to **remove** |
| **Correct to counted quantity** | After a physical stock count shows a different number | The **actual counted total** |

3. Enter **Quantity** and **Reason** (required).
4. Optionally change **Low-stock alert at**.
5. Click **Save adjustment**.

Every adjustment is recorded with the date, before/after numbers, reason and the email of the person who made it.

### 5.5 Automatic stock changes

You do not need to adjust stock for sales. The system does it:

| Event | What happens to stock | Shown in history as |
|---|---|---|
| Customer submits a website order | **Nothing** — the system only checks enough is available | — |
| Staff **confirms** an order | Units are **reserved** (Available goes down, On hand stays the same) | *Reserved for order* |
| Staff **cancels** a confirmed order (before dispatch) | Reservation is **released** | *Reservation released* |
| Staff marks an order **dispatched** | Reserved units are **deducted** from On hand | *Dispatched (deducted)* |
| Staff **creates an offline invoice** | Units are **deducted** from On hand immediately | *Offline sale (deducted)* |
| Staff **cancels an offline invoice** | Exactly those units are **put back** | *Offline sale cancelled (restored)* |

Products whose stock is **not counted** are never deducted or reserved.

### 5.6 Stock tracking (movement history)

Each row in the movement history shows:

| Column | Meaning |
|---|---|
| When | Date and time |
| Product | SKU and name (on the main Inventory page) |
| Type | Initial stock entry, Stock increase, Stock decrease, Manual correction, Reserved for order, Reservation released, Dispatched (deducted), Offline sale (deducted), Offline sale cancelled (restored) |
| Change | Units added (+) or removed (−) |
| Stock | On hand before → after |
| Reserved | Reserved before → after |
| Reason | Your reason, or the order / invoice that caused it (with a link) |
| By | Email of the person |

### 5.7 What happens when stock is insufficient

| Situation | What you see |
|---|---|
| Customer orders more than available on the website | The order is refused with *"Not enough stock for: OSS_009 (requested 20, available 12)."* The customer's order page shows *"Only 12 available right now."* |
| Staff confirms an order but stock has run out since | *"Not enough stock for: …"* — the order stays pending |
| Offline invoice for more than available | *"Not enough stock for: …"* (preview) or *"Not enough stock for OSS_009: 12 available."* |
| Decrease/correction would go below reserved units | *"10 unit(s) are reserved for confirmed orders. Stock cannot be set below 10."* |
| Decrease would go below zero | *"Stock cannot go below zero."* |
| Increase/decrease before initial count | *"Record the initial stock count for this product first."* |
| Trying to enter initial count twice | *"Initial stock is already recorded. Use increase, decrease or correction."* |

> **Reserved stock is protected.** An offline counter sale cannot use units reserved for confirmed orders.

### 5.8 Practical inventory example

*Product: 1000ML STEEL WATER BOTTLE (OSS_009). Low-stock alert at 10.*

| Step | Action | On hand | Reserved | Available | Status |
|---|---|---|---|---|---|
| 1 | Initial stock count: 50 | 50 | 0 | 50 | In Stock |
| 2 | Website order for 12 submitted | 50 | 0 | 50 | In Stock |
| 3 | Staff confirms that order | 50 | 12 | 38 | In Stock |
| 4 | Offline invoice for 30 at the counter | 20 | 12 | 8 | **Low Stock** (8 ≤ 10) |
| 5 | Order from step 3 marked dispatched | 8 | 0 | 8 | Low Stock |
| 6 | 40 received from supplier (increase) | 48 | 0 | 48 | In Stock |
| 7 | Physical count finds 46 (correction to 46) | 46 | 0 | 46 | In Stock |

---

## Chapter 6 – Customer Management

Open **Customers** in the menu.

### 6.1 How customer records are created

There is **no "Add customer" button**. A customer record is created **automatically**, identified by the **mobile number**, when:

- A customer submits an order on the website.
- Staff create an order in **Orders → + New order**.
- Staff create an **offline invoice** that includes a mobile number.

There is only **one record per phone number**, which prevents duplicates. An offline invoice **without** a phone number does not create or update any customer record.

| Source | If the customer already exists |
|---|---|
| Website order | Only **empty** details are filled in; existing details are not overwritten |
| Order created by staff / offline invoice | The details you enter **replace** the saved details |

### 6.2 Finding customer records

1. Open **Customers**.
2. Type in the search box: name, business name, email, GSTIN, or at least 3 digits of the phone number.
   *The list filters as you type.*

The list shows: **Customer** (name and business), **Phone**, **Orders**, **Billed**, **Outstanding** (amber when money is owed) and **Last order**. Click a row to open the customer.

### 6.3 Understanding customer information

The customer page shows:

| Figure | Meaning |
|---|---|
| **Orders** | Number of orders (website and staff-created). Offline invoices are not counted here. |
| **Total billed** | Total of all active invoices for this customer (cancelled invoices are subtracted). |
| **Paid** | Total payments recorded. |
| **Outstanding** | Total billed minus paid. |

Below that: lists of the customer's **Orders** and **Invoices**, and a **Details** panel (phone, email, GSTIN, state, billing and shipping address, customer since).

Buttons at the top:
- **WhatsApp** — opens a WhatsApp chat with the customer.
- **Edit details** — see below.
- **+ New order for customer** — opens a new order form already filled with this customer's details.

### 6.4 Editing customer details

1. Open the customer → click **Edit details**.
2. Change **Name**, **Business name**, **Email**, **GSTIN**, **State**, **Billing address** or **Shipping address**.
3. Click **Save**.

Rules:
- The **phone number cannot be changed** — it identifies the customer.
- If you enter a GSTIN and a State, they must match: *"State does not match the GSTIN."*
- **Past orders and invoices keep the details they were created with.** Editing a customer only affects future documents.

### 6.5 Customer-related workflows

- **Repeat customer on the phone:** open the customer → **+ New order for customer**.
- **Walk-in regular customer:** in **Offline Invoices → New invoice**, use **Find a saved customer** to fill in their details.
- **Chasing payment:** open the customer, look at **Outstanding** and the **Invoices** list, then use **WhatsApp** to contact them.

---

## Chapter 7 – Offline Invoice Creation

Use **Offline Invoices** to bill a customer **directly** — a walk-in customer at the counter or someone ordering by phone — without creating a website order first.

### 7.1 The offline invoice list

Open **Offline Invoices**. The list shows **Invoice** number (with a red **Cancelled** badge if cancelled), **Customer**, **Total**, **Balance**, **Payment** status, **WhatsApp** status (*Not shared*, *WhatsApp opened*, *Marked sent*) and **Date**.

Search by invoice number (e.g. `OSS/2026-27/0012`), customer name, business or phone, then click **Search**. Click **Clear** to show all again.

### 7.2 Overview of the steps

```
New invoice → Add products & quantities → (optional) adjust prices / GST
           → Enter customer → (optional) GST details → (optional) note
           → Check the Summary → Create Invoice
           → Invoice page: Download PDF / Print / Send on WhatsApp
           → Record payment
```

### 7.3 Starting a new invoice

1. Open **Offline Invoices**.
2. Click **New invoice**.
   *The **New offline invoice** form opens with four sections: **Products**, **Customer**, **Note on invoice**, and on the right **Summary** with the **Create Invoice** button.*

### 7.4 Adding products

1. In **Products**, click the **Add product** search box.
2. Type part of the product name or SKU, e.g. `bottle`.
   *Up to 12 matching **active** products appear, each showing price and availability.*
3. Click a product to add it.
   *A line appears showing the product name, SKU, available stock (or "stock not counted") and catalogue price.*
4. Repeat for more products. Adding the same product again increases its quantity.
5. To remove a line, click **✕** at the end of it.

Up to 60 different products can be on one invoice.

### 7.5 Entering quantities

Type the quantity in the **Qty** box on each line. It must be a whole number of 1 or more.

### 7.6 Quantities and minimum order quantity

For offline invoices, **the per-product minimum order quantity is not applied**. New lines start at quantity 1 and you can sell any positive quantity. The minimum order value (₹500) is also not applied.

> **Needs verification:** this "no MOQ for offline invoices" behaviour was found in changes that were **not yet saved to the main project history** at the time of writing. Ask your technical administrator to confirm it is live. If it is not live yet, offline invoices will still enforce each product's minimum quantity and show *"OSS_0XX has a minimum order of N pcs."*

### 7.7 Editing prices

Each line has a **Unit price (₹)** box.
- **Leave it empty** to use the catalogue price (shown in grey as a hint).
- **Type a price** to override it for **this invoice only**. The catalogue price does not change.
- If your price is **lower** than the regular catalogue price, the difference is shown as a **Discount** on the invoice.
- If a product has **no catalogue price**, you **must** type a price. The Summary warns: *"No catalogue price for OSS_0XX. Enter a unit price for it to continue."*

Each line also has a **GST** drop-down. **Default** uses the product's GST rate (or the business default). Choose a specific rate only if this sale needs a different one. GST rates matter only when GST is switched on in Settings.

### 7.8 Entering the customer

| Field | Required? | Notes |
|---|---|---|
| **Find a saved customer** | No | Type 2+ letters of a name, business or phone and pick from the list to fill all fields. |
| **Customer name** | Yes | At least 2 characters. |
| **Mobile number** | No | Needed to send the invoice on WhatsApp. 10 digits for India (e.g. `98765 43210`), or the full number with country code. The hint below shows *"WhatsApp number: +91…"* when valid, or a warning when not. |
| **Email** | No | |
| **Business name** | No | |
| **Billing address** | No | |
| **Shipping address** | No | Leave empty if the same as billing. |

> If you enter a mobile number, the customer's saved record is created or **updated with these details**.

### 7.9 GST and state of supply

Open **GST details** (click the heading to expand):
- **Customer GSTIN** — optional; 15 characters.
- **State (place of supply)** — the customer's state.

**When GST is OFF in Settings (the default):** no GST is charged and the state is optional.

**When GST is ON in Settings:**
- You **must** choose the state. Until you do, the Summary shows: *"GST is on: choose the customer's state under 'GST details'."*
- If the customer's state is the **same** as your business state → GST is split into **CGST + SGST** (half each).
- If it is a **different** state → the full GST is charged as **IGST**.
- If you enter a GSTIN without a state, the state is taken from the first two digits of the GSTIN. If both are entered they must match.

See [11.2](#112-tax-gst-settings) for worked GST examples.

### 7.10 Notes, totals and creating the invoice

**Note on invoice:** optional text up to 1,000 characters, printed on the invoice under **Notes** (after any standard invoice notes from Settings).

**Summary panel** (updates automatically as you type, using the server's figures):

| Line | Meaning |
|---|---|
| **Items** | Number of products · total units |
| **Subtotal** | Value at regular prices, before discounts |
| **Discount** | Total reduction from your typed prices |
| **GST** | Tax amount (only when GST is on) |
| **Round off** | Adjustment to the nearest rupee (if switched on in Settings) |
| **Invoice total** | The final amount |

**Create the invoice:**
1. Check the Summary total.
2. Click **Create Invoice**.
   *The button shows a spinner. A green message says "Invoice OSS/2026-27/00XX created."*
3. The invoice page opens with a green banner: *"Invoice created and saved. Download the PDF or send it to the customer on WhatsApp. Nothing has been sent yet."* with **Send on WhatsApp** and **New invoice** buttons.

What happens when you click **Create Invoice**:
- The next invoice number is assigned.
- The invoice is saved permanently and cannot be edited.
- Stock is reduced for products whose stock is counted.
- If a phone number was given, the customer record is created/updated and the invoice total is added to their **Total billed**.
- The invoice starts as **Unpaid**.

> **Double-clicking is safe.** If you click **Create Invoice** twice, or retry after a network error, the system returns the same invoice instead of making a second one.

### 7.11 Downloading, printing and sharing the invoice

On the invoice page:

| Button | What happens |
|---|---|
| **Download PDF** | The invoice PDF downloads, named like `OSS-2026-27-0012.pdf`. |
| **Print** | Opens your browser's print window. |
| **Send Invoice on WhatsApp** (offline) / **Share Invoice on WhatsApp** (order invoices) | See below. |
| **Include a secure download link (expires in 7 days)** | Adds a link to the message that lets the customer open the PDF without signing in. |
| **Download PDF & open chat** (phones only) | Downloads the PDF and opens WhatsApp, instead of using the share menu. |
| **Copy secure link** | Copies the 7-day link so you can paste it anywhere. |
| **I sent it — mark as sent** | Records that you have confirmed the customer received it. |

**On a phone:**
1. Tap **Send Invoice on WhatsApp**.
2. Your phone's share menu opens with the PDF attached.
3. Choose **WhatsApp**, then the customer, then send.

**On a computer:**
1. Click **Send Invoice on WhatsApp**.
2. The PDF downloads **and** WhatsApp opens with a ready-written message to the customer's number.
3. In WhatsApp, click 📎 → **Document** and attach the downloaded PDF (or rely on the secure link if you ticked it).
4. Press send in WhatsApp.

> **Important:** OSS cannot send WhatsApp messages by itself. **Nothing is sent until you press send in WhatsApp.**

**Share status** shown on the invoice:

| Status | Meaning |
|---|---|
| **Invoice ready to share** | Nothing done yet |
| **Share opened — delivery not confirmed** | You opened WhatsApp or the share menu. The system cannot know whether you actually sent it. |
| **Marked as sent** | You clicked **I sent it — mark as sent** after checking |

If the invoice has no valid mobile number, a warning says WhatsApp will open without a recipient and you must choose the contact yourself.

> **Requires external configuration:** the secure link needs a server setting. If it is missing you see *"Secure links are not configured on the server… Share the PDF instead."*

### 7.12 Understanding invoice numbering

- Format: **PREFIX / FINANCIAL YEAR / NUMBER**, for example **OSS/2026-27/0001**.
- The prefix (default **OSS**) is set in **Settings → Invoice number prefix**.
- The financial year runs **1 April to 31 March** (Indian time).
- Numbers start again at 0001 each financial year.
- **Offline invoices and order invoices share one series.** If invoice 0011 came from an order, the next offline invoice is 0012.
- The number is assigned only at the moment the invoice is created or issued. Previews show *"(assigned when issued)"*.
- Cancelled invoices keep their number and stay on record, so the series has no unexplained gaps.

### 7.13 Understanding stock deduction for offline invoices

- Stock is reduced **immediately** when the invoice is created, because the goods are handed over at once.
- Only products whose stock is **counted** are reduced.
- Units reserved for confirmed orders cannot be used.
- Cancelling the offline invoice puts **exactly the same units back**.

### 7.14 Correcting an offline invoice

Invoices cannot be edited. To fix a mistake:

1. Open the invoice.
2. If any payments are recorded, they must be voided first (only the **Owner** can void payments — see [9.5](#95-voiding-a-payment-owner-only)).
3. In **Corrections**, click **Cancel invoice**.
4. Type a **Reason for cancellation** (at least 3 characters) and confirm.
   *The invoice is marked **CANCELLED**, its balance becomes zero, and its stock is put back.*
5. Click **Create corrected invoice**.
   *A new invoice form opens, already filled with the old customer and products.*
6. Make your corrections and click **Create Invoice**.
   *The new invoice gets a new number and shows "This invoice replaces cancelled invoice OSS/2026-27/00XX."*

### 7.15 Worked example (GST off)

*Example prices only.* A walk-in customer, **Ravi Traders**, buys:

| Product | Qty | Catalogue price | Price typed | Line result |
|---|---|---|---|---|
| 1000ML STEEL WATER BOTTLE (OSS_009) | 3 | ₹249.00 | (empty) | 3 × ₹249 = ₹747.00 |
| PORTABLE FOLDING CHAIR (OSS_023) | 2 | ₹1,250.00 | ₹1,150.00 | 2 × ₹1,250 = ₹2,500, discount ₹200, amount ₹2,300.00 |

**Summary:** Items *2 · 5 units* · Subtotal **₹3,247.00** · Discount **−₹200.00** · Invoice total **₹3,047.00**

**The printed invoice shows:**

```
 INVOICE                                       Invoice No.  OSS/2026-27/0012
                                               Invoice date 27-11-2026
 Bill to: Ravi Traders                         Ship to: Same as billing address
 ─────────────────────────────────────────────────────────────────────────
 #  Particulars                    Rate        Qnt     Discount    Amount
 1  1000ML STEEL WATER BOTTLE      ₹249.00     3 pcs   —           ₹747.00
    OSS_009
 2  PORTABLE FOLDING CHAIR         ₹1,250.00   2 pcs   -₹200.00    ₹2,300.00
    OSS_023
 ─────────────────────────────────────────────────────────────────────────
 Amount in words: Rupees Three Thousand Forty Seven Only
                                               Subtotal      ₹3,247.00
                                               Discount      -₹200.00
                                               Grand total   ₹3,047.00
                                               Amount paid   ₹0.00
                                               Balance due   ₹3,047.00
 Terms & Conditions — NO RETURN | NO REFUND | NO EXCHANGE
 Thank you for doing business with us.
```

**Stock effect:** if the folding chair's stock was counted at 20, it becomes 18. If the water bottle's stock is not counted, it does not change.

### 7.16 What is printed on every invoice

- Your business name, tagline, logo, address, phone, email, Instagram and GSTIN (from Settings).
- Title **"Tax Invoice"** if GST is on and a GSTIN is set; otherwise **"Invoice"**.
- Invoice number, date (DD-MM-YYYY) and, for order invoices, the order number.
- **Bill to** and **Ship to** (shows *"Same as billing address"* when there is no separate shipping address) and place of supply.
- Product lines; with GST on, the columns are **Taxable**, **GST** and **Tax**, plus a GST breakdown table by rate.
- Amount in words, totals, amount paid, balance due.
- Payment details, notes and additional terms from Settings.
- Standard **Terms & Conditions**: *NO RETURN | NO REFUND | NO EXCHANGE. Goods once sold will not be taken back or exchanged. Deposit amounts are non-refundable in case of order cancellation.*
- *"Thank you for doing business with us."*

> The standard terms are fixed in the software and cannot be changed from Settings. Additional terms can be added in **Settings → Terms & conditions**.

### 7.17 Common offline invoice errors

| Message | Cause | Fix |
|---|---|---|
| Add at least one product. | No product lines | Add a product |
| Enter the customer's name. | Name is empty | Type the name |
| Not a valid mobile number… / Check the mobile number. | Phone number format is wrong | Use 10 digits for India, or full international number, or leave empty |
| No catalogue price for OSS_0XX. Enter a unit price… | Product has no price | Type a unit price on that line |
| GST is on: choose the customer's state… | GST is on and no state selected | Open **GST details** and choose the state |
| OSS_0XX is out of stock. / is coming soon. | Product availability does not allow sale | Update stock in Inventory, or the product's stock status |
| OSS_0XX is not currently offered. | Product is hidden or archived | Set the product to **Active** |
| Not enough stock for OSS_0XX: N available. | Quantity is more than available | Reduce quantity or add stock |
| Quantity for OSS_0XX must be a whole number of at least 1. | Quantity is 0, empty or has decimals | Enter a whole number |
| Price for OSS_0XX is not a valid amount. | Price has letters or more than 2 decimals | Enter e.g. `249` or `249.50` |
| State does not match the GSTIN. | GSTIN's first two digits differ from the chosen state | Correct the GSTIN or the state |

---

## Chapter 8 – Online Ordering and Sales

### 8.1 How customers view products (the website)

On the customer website, customers can:
- Browse all **active** products by category, search, filter by availability and sort.
- See each product's photo, name, price (or *Price on request*), discounted price, MOQ and availability (*In Stock*, *Low Stock*, *Coming Soon*, *Out of Stock*).
- Open a product page for the description, specifications and related products.
- Ask about any product on WhatsApp with a ready-written message.

Customers **never** see exact stock counts, internal notes or other customers' information.

### 8.2 How customers place an order

1. The customer clicks **Add** on a product.
   *It is added to their order list at the product's minimum quantity.*
2. They change quantities with the **−** / **+** buttons or by typing.
3. They open the order page (**Your order**).
4. They review the products. Problems are shown on each line, e.g. *"Minimum order is 12 pcs."* or *"Out of stock — please remove it."*
5. The **Order summary** shows the estimated total, any *Price on request* items, and *"Add ₹X more to reach the minimum order value"* if below ₹500.
6. They fill in **Your details**: name and mobile number (required); business name, email, GSTIN, state, billing address, delivery address and order notes (optional).
7. They click **Submit order**.
   *"Thank you — your order is saved", with **Status: Pending confirmation** and an order number like **ORD-2026-00042**.*
8. They can click **Send order on WhatsApp** to send you the order details.

Customers can also skip the form and click **Just send an enquiry on WhatsApp**.

> **Nothing is charged online.** There is no online payment on the website. The customer's order list is saved only in their own browser until they submit it.

**Limits that protect against misuse:**
- A maximum of 5 orders per phone number per hour (*"Too many orders from this number in the last hour. Please contact us on WhatsApp."*).
- A limit on how many orders one device can submit in 10 minutes.

### 8.3 MOQ and minimum order value rules for online orders

| Rule | Applies to website orders? | Applies to staff-created orders? |
|---|---|---|
| Per-product minimum quantity (MOQ) | Yes — checked on the website and again by the system | Yes |
| Minimum order value (Settings, default ₹500) | Yes, but **only when every item has a price**. Calculated on the value before GST. | No |
| Product must be Active and In Stock / Low Stock | Yes | Yes |
| Enough available stock (for counted products) | Yes — checked, but not reserved | Yes |

If an order contains any **Price on request** items, the minimum order value is not checked; the staff member sets the prices later.

### 8.4 Order statuses

```
Pending confirmation ──► Confirmed ──► Processing ──► Dispatched ──► Completed
        │                    │  └──────────────────────►│
        │                    │                (Processing is optional)
        ▼                    ▼               ▼
     Cancelled           Cancelled       Cancelled
```

| Status | Meaning | Stock effect |
|---|---|---|
| **Pending confirmation** | New order. Acts as a **quotation**, not a sale. Can be edited. | None |
| **Confirmed** | You accepted the order. Prices are locked. | Stock **reserved** |
| **Processing** | Optional: you are packing it. | None |
| **Dispatched** | Goods sent. **Cannot be cancelled after this.** | Stock **deducted** |
| **Completed** | Finished. | None |
| **Cancelled** | Order cancelled with a reason. | Reservation **released** |

### 8.5 Creating an order yourself (for a phone or WhatsApp customer)

Use this when you want the full order process (confirm → dispatch) rather than an immediate offline invoice.

1. **Orders** → **+ New order** (or from a customer page, **+ New order for customer**).
2. In **Products**, search and add products. Quantities start at each product's minimum.
3. Optionally type a **Unit price (₹)** to override the catalogue price for this order, and a **GST** rate.
4. In **Customer**, use **Find existing customer** or type details. **Name** and **Mobile number** are required.
5. Choose the customer's **State** (used as the place of supply for GST).
6. Optionally add **Order notes**.
7. Click **Create order**.
   *"Order ORD-… created." The order opens with status **Pending confirmation**.*

Staff-created orders are not subject to the minimum order value.

### 8.6 Order processing — admin responsibilities

**Step 1 — Review the order**
1. Open **Orders** (or click **Awaiting confirmation** on the dashboard).
2. Click the order.
3. Check the items, quantities, customer details and **Customer notes**.
4. If any item shows **Not set** for price, a yellow notice says *"Some items have no price…"*.

**Step 2 — Edit if needed (pending orders only)**
1. Click **Edit items & prices**.
2. Change quantities, add/remove products, type prices, change GST rates, or set **Place of supply**.
3. Click **Save changes**.

> Only **Pending confirmation** orders can be edited. The customer's phone number cannot be changed. To change a confirmed order, cancel it and create a new one.

**Step 3 — Confirm**
1. Click **Confirm order**.
2. Read *"Reserves stock for tracked products. Prices are locked."* and confirm.
   *Status becomes **Confirmed**. The Stock column shows "N reserved".*

You cannot confirm until every item has a price (*"Set a price for every item before confirming the order."*).

**Step 4 — Issue the invoice** (any time after confirming)
1. In the **Invoice** section, click **Preview & issue invoice**.
2. Check or choose the **Place of supply** (required when GST is on). The preview, marked *"PREVIEW — not valid until issued"*, updates.
3. Click **Issue invoice** and confirm.
   *An invoice number is assigned and the invoice page opens. Share and record payments as described in [7.11](#711-downloading-printing-and-sharing-the-invoice) and [Chapter 9](#chapter-9--payments-and-transactions).*

**Step 5 — Process and dispatch**
1. Optionally click **Start processing**.
2. When goods leave, click **Mark dispatched** and confirm. *Reserved stock is deducted.*

**Step 6 — Complete**
1. Click **Mark completed** when the order is finished.

**Other tools on the order page:**
- **Internal notes (not shown to customer)** — type and click **Save notes**. Can be saved at any status.
- **Chat with customer** — opens WhatsApp to the customer with a message mentioning the order number.
- **History** — every status change with date, person and note.
- A progress bar shows where the order is in the process.

### 8.7 Cancelling an order

1. Open the order → click **Cancel order**.
2. Type a **Reason for cancelling** (required) and confirm.
   *Status becomes **Cancelled**; any reserved stock is released.*

Rules:
- A **dispatched** or **completed** order cannot be cancelled.
- If the order has an **active invoice**, you must cancel the invoice first: *"Invoice OSS/… is active for this order. Cancel the invoice first."*

### 8.8 Finding orders

In **Orders**:
- Search by order number (e.g. `ORD-2026-00042`), customer phone (10 digits), or customer/business name, then click **Search**.
- Filter by status with the drop-down.
- Each row shows whether the order came from the **Website** or **Admin**, the item count, total (or *Price pending*), status, invoice number and date.

### 8.9 Payment handling for orders

The website does not take payments. After issuing the invoice, record payments received (cash, UPI, bank transfer, etc.) on the invoice page. See [Chapter 9](#chapter-9--payments-and-transactions).

---

## Chapter 9 – Payments and Transactions

Payments are recorded **manually** in OSS against an **invoice**. OSS does not connect to any bank, UPI app or card machine, and it does not collect money online.

### 9.1 Payment methods available

**Cash**, **UPI**, **Bank transfer**, **Cheque**, **Card**, **Other**. The method is only a label for your records.

### 9.2 Payment status

| Status | Badge colour | Meaning |
|---|---|---|
| **Unpaid** | Red | No payment recorded |
| **Partially paid** | Amber | Some payment recorded; balance remains |
| **Paid** | Green | Full amount recorded; the invoice says *"Fully paid."* |

### 9.3 Recording a payment

1. Open the invoice (from **Invoices**, **Offline Invoices**, an order, or a customer page).
2. In the **Payments** card, click **Record payment**.
3. Fill in:

| Field | Notes |
|---|---|
| **Amount** | Pre-filled with the full balance due. Change it for a part payment. Cannot be more than the balance due. |
| **Method** | Cash, UPI, Bank transfer, Cheque, Card or Other (default UPI) |
| **Payment date** | Defaults to today |
| **Reference / transaction ID** | e.g. UPI reference or cheque number (optional) |
| **Note** | Optional |

4. Click **Record payment**.
   *"Payment recorded." Paid and Balance due update, the payment status badge changes, and the customer's Paid / Outstanding figures update.*

**Example (part payments):** Invoice total ₹3,047.00.
- 27 Nov: ₹2,000 by UPI → Paid ₹2,000, Balance ₹1,047, **Partially paid**.
- 30 Nov: ₹1,047 cash → Paid ₹3,047, Balance ₹0, **Paid**.

### 9.4 Transaction records

Each invoice lists its payments in order with amount, method, date, reference, note and the email of the person who recorded it. Voided payments are shown crossed out with a red **Void** badge.

To see all unpaid or part-paid invoices: **Invoices** → drop-down **Unpaid** or **Partially paid**, or click **Outstanding payments** on the dashboard.

### 9.5 Voiding a payment (Owner only)

Use this if a payment was recorded by mistake (wrong amount, wrong invoice, or a cheque bounced).

1. Open the invoice.
2. Next to the payment, click **Void** (only visible to the **Owner**).
3. Type a **Reason** (at least 3 characters) and click **Void payment**.
   *The payment stays in the history marked **Void**; the balance due increases again.*

### 9.6 Refunds

**OSS has no refund feature.** The standard invoice terms state *NO RETURN | NO REFUND | NO EXCHANGE*. If the business does give money back in a special case, it must be handled outside OSS. To correct an invoice, see [7.14](#714-correcting-an-offline-invoice) (offline) or [12-G](#g-handling-returns-cancellations-or-corrections) (order invoices).

### 9.7 The Invoices list

Open **Invoices** to see **all** invoices — from orders and offline.

- Search by **exact** invoice number (e.g. `OSS/2026-27/0001`) or order number (e.g. `ORD-2026-00042`), then click **Search**. (To search offline invoices by customer name or phone, use the **Offline Invoices** page.)
- Filter: **All invoices** / **Unpaid** / **Partially paid** / **Paid**.
- Columns: Invoice (with **Cancelled** badge if applicable), Customer, Order (or an **Offline** badge), Total, Balance, Payment, Date.

---

## Chapter 10 – Reports and Analytics

### 10.1 What is available

OSS does **not** have a separate Reports section, charts, or downloadable sales reports. The information available is:

| Where | What you can learn |
|---|---|
| **Dashboard** | Orders awaiting confirmation, orders to fulfil, invoiced sales for any date range, total outstanding, product and stock alerts, recent orders |
| **Invoices** list (filtered by Unpaid / Partially paid / Paid) | Which invoices are paid or owed |
| **Customers** list and customer pages | Orders, total billed, paid and outstanding per customer |
| **Inventory** | Current stock levels and full stock movement history |
| **Products → Export CSV** | A spreadsheet of the whole catalogue (prices, stock, status) |
| **Settings → Audit log** (Owner only) | The latest activity: who did what and when |

### 10.2 What each number means

| Number | Calculated from | Includes | Excludes |
|---|---|---|---|
| Sales | Invoices issued in the period | Order invoices and offline invoices | Cancelled invoices, pending orders |
| Outstanding payments | Active invoices that are unpaid or partly paid | Remaining balance only | Cancelled invoices |
| Customer **Total billed** | Customer's invoices | Active invoices | Cancelled invoices (subtracted) |
| Customer **Outstanding** | Total billed − Paid | | |
| **Available** stock | On hand − Reserved | | |

### 10.3 Using the figures for decisions

- **Monthly sales:** set the dashboard **Sales period** to the 1st–last day of a month and click **Apply**. Repeat for previous months to compare.
- **Credit control:** sort out customers with high **Outstanding** in the Customers list before giving more credit.
- **Re-ordering:** check **Low stock** and **Out of stock** daily; set **Low-stock alert at** for every important product so alerts work.
- **Catalogue quality:** reduce **Needs review** and **Stock not counted** to zero so customers see real prices and stock is protected.
- **Deeper analysis:** export the product CSV and analyse it in a spreadsheet.

> **Not available (needs development):** profit/margin reports, sales by product or category, sales by staff member, payment-method summaries, and downloadable sales/payment reports.

---

## Chapter 11 – Settings and Administration

Open **Settings**. Staff can **view** settings but only the **Owner** can change them (staff see *"Only the owner can change settings."* and *"Read-only for staff accounts."*).

> Changes apply to **new invoices only**. Invoices already issued keep the details they were issued with.

### 11.1 Business details

| Field | Notes |
|---|---|
| **Business name** | Required. Printed on invoices and shown on the website. |
| **Tagline** | e.g. *Every Problem, One Solution* |
| **Phone (shown)** | Displayed on invoices and the website |
| **WhatsApp number** | Receives website order and enquiry messages |
| **Email** | Printed on invoices |
| **Instagram handle** | Printed on invoices |
| **Business address** | Printed on invoices. Leave blank until verified. |

### 11.2 Tax (GST) settings

| Field | Notes |
|---|---|
| **GST on invoices** | **Not charged** (default) or **Charge GST**. Enable only if the business is GST-registered. Confirm rates with your accountant. |
| **GSTIN** | Required to charge GST. 15 characters. |
| **Business state** | Required to charge GST. Must match the first two digits of the GSTIN. |
| **Default GST rate** | Used when a product has no GST rate of its own. "Not set" means 0%. |
| **Catalogue prices are** | **Inclusive of GST** (default) or **Exclusive of GST (GST added)** |

If you try to switch GST on without these details you see: *"GSTIN is required before GST can be charged."*, *"Business state is required for GST."* or *"State must match the first two digits of the GSTIN."*

**How GST is calculated — worked examples** (example prices, 18% GST):

*Example A — prices inclusive of GST, customer in the same state:*
2 × ₹1,180 = ₹2,360. Taxable value = ₹2,360 × 100 ÷ 118 = **₹2,000.00**. GST = **₹360.00** → CGST ₹180.00 + SGST ₹180.00. **Invoice total ₹2,360.00** (the customer pays the catalogue price).

*Example B — prices exclusive of GST, customer in another state:*
2 × ₹1,000 = ₹2,000 taxable. GST 18% = **₹360.00** as IGST. **Invoice total ₹2,360.00** (GST added on top).

*Example C — rounding (exclusive, same state, rounding on):*
3 × ₹249 = ₹747.00. GST = ₹134.46 → CGST ₹67.23 + SGST ₹67.23. Total ₹881.46 → **Round off −₹0.46** → **Invoice total ₹881.00**.

How the system decides:
- Each line uses the GST rate chosen on that line, otherwise the product's rate, otherwise the default rate.
- **Same state** as your business → CGST + SGST. **Different state** → IGST.
- The invoice is titled **"Tax Invoice"** only when GST is on and a GSTIN is set.
- With GST off, no tax lines appear and the title is **"Invoice"**.

### 11.3 User roles (Owner and Staff)

| Task | Staff | Owner |
|---|:---:|:---:|
| View dashboard, orders, invoices, products, inventory, categories, images, customers | ✅ | ✅ |
| Create/edit/confirm/dispatch/cancel orders | ✅ | ✅ |
| Issue invoices and offline invoices | ✅ | ✅ |
| Cancel invoices (when no payments are recorded) | ✅ | ✅ |
| Record payments | ✅ | ✅ |
| **Void payments** | ❌ | ✅ |
| Add, edit, archive, delete products; import/export CSV | ✅ | ✅ |
| Adjust stock | ✅ | ✅ |
| Manage categories | ✅ | ✅ |
| Upload images | ✅ | ✅ |
| **Delete unused images permanently** | ❌ | ✅ |
| Edit customers | ✅ | ✅ |
| View settings | ✅ (read-only) | ✅ |
| **Change settings** | ❌ | ✅ |
| **Add/remove admin users** | ❌ | ✅ |
| **View audit log** | ❌ | ✅ |

If staff try an owner-only action, they see *"Only the owner can perform this action."*

> **Note:** staff can cancel invoices and delete products. Make sure everyone with staff access is trusted.

### 11.4 Adding and removing admin users

**Before you start:** the person must already have a sign-in account (email and password) in the business's Firebase Authentication. This is created **outside OSS** by your technical administrator.

> **Needs business-owner input:** who creates new sign-in accounts for staff: `______________________`.

**Add an admin (Owner only):**
1. **Settings** → scroll to **Admin users**.
2. Type the person's email in **Add admin by email**.
3. Choose **Role**: **Staff — orders, products, inventory** or **Owner — everything incl. settings**.
4. Click **Add admin**.
   *"Admin added." They can now sign in.*

If the email has no sign-in account, you see *"No Firebase account uses this email. Create the user in Firebase Authentication first."*

**Remove an admin:**
1. Click **Remove** next to the person and confirm.
   *They can no longer use OSS Admin.*

You cannot remove yourself. Owners marked **"set by ADMIN_UIDS"** are configured on the server and can only be changed by your technical administrator.

### 11.5 Orders & invoices settings

| Field | Notes |
|---|---|
| **Minimum order value** | Applied to website orders when all items are priced. Default ₹500. Enter 0 to switch off. |
| **Invoice number prefix** | Capital letters, numbers and `-`, up to 10 characters. e.g. OSS → OSS/2026-27/0001. |
| **Round invoice totals to the nearest rupee** | Tick to round totals (on by default). |
| **Payment details (UPI / bank)** | Printed on invoices under *Payment details*. |
| **Invoice notes** | Printed on every invoice under *Notes*. |
| **Terms & conditions** | Printed under *Additional terms* (in addition to the fixed standard terms). |

Click **Save settings**. *"Settings saved."*

### 11.6 Audit log (Owner only)

Shows the latest 60 actions with the action name, the item (product SKU, order number or invoice number), date/time and the person's email. Examples of actions recorded: product created/updated/deleted, order created/confirmed/dispatched/cancelled, invoice issued/cancelled, payment recorded/voided, settings updated, admin added/removed, customer updated.

### 11.7 Things that cannot be changed from Settings

The following need your technical administrator:
- Creating sign-in accounts for new staff.
- Image upload service (Cloudinary) set-up.
- Secure invoice link set-up.
- Bootstrap owner accounts ("set by ADMIN_UIDS").
- The standard invoice terms (*NO RETURN | NO REFUND | NO EXCHANGE*).

---

## Chapter 12 – Complete Business Workflows

### A. Adding a new product and making it available for sale

*Example: adding "Steel Lunch Box 3-Tier" at ₹399, MOQ 6.*

1. **Products** → **Add product**.
2. **Product name:** `STEEL LUNCH BOX 3 TIER`. Leave **SKU** blank (auto-generated).
3. **Unit:** `pcs`. **Category:** *Home & Kitchen*.
4. **Description** and **Specifications** if verified.
5. **Regular price:** `399`. **GST rate:** as advised by your accountant. **HSN code** if known. **Minimum order qty:** `6`.
6. **Publication:** *Active — shown on website*. **Stock status:** *In stock*. **Low-stock alert at:** `10`.
7. **Upload photo** → choose the photo → wait for *"Uploaded…"*.
8. Click **Create product**. *Note the SKU shown, e.g. OSS_041.*
9. Click **Stock & history** → **Enter initial stock** → Quantity `60`, Reason `Opening stock` → **Save adjustment**.
10. Click **View on site ↗** to check the product appears correctly (allow about 10 seconds).

**Result:** the product is on the website, can be ordered in multiples of at least 6, and its stock is protected.

### B. Receiving stock and updating inventory

*Example: 40 units of OSS_009 arrive from the supplier.*

1. Count the delivery and check it against the supplier's bill.
2. **Inventory** → search `OSS_009` → click **Adjust**.
3. **Adjustment:** *Stock received (increase)*. **Quantity:** `40`. **Reason:** `Supplier bill #1234`.
4. Click **Save adjustment**.
5. Check the **Recent stock movements** list shows *Stock increase, +40*.

> OSS has no supplier or purchase records. Keep supplier bills separately and put the bill number in the **Reason** so you can trace it later.

**If the stock was never counted:** use **Enter initial stock** with the total you now have.

### C. Creating an offline invoice for an existing customer

1. **Offline Invoices** → **New invoice**.
2. In **Products**, add each product and enter the quantities.
3. Type a **Unit price** only if you are giving a special price.
4. In **Find a saved customer**, type the customer's name or phone and click their name. *All their details fill in.*
5. If GST is on, check **GST details → State (place of supply)**.
6. Add a **Note on invoice** if needed.
7. Check the **Summary** total with the customer.
8. Click **Create Invoice**.
9. Click **Send on WhatsApp** in the green banner (or **Download PDF** / **Print**).
10. When the customer pays, click **Record payment**, enter amount and method, and save.
11. After confirming in WhatsApp that the customer received it, click **I sent it — mark as sent**.

### D. Processing an online customer order

1. Dashboard → click **Awaiting confirmation** (or **Orders** → filter *Pending confirmation*).
2. Open the order. Read the items and **Customer notes**.
3. Click **Chat with customer** to confirm details, prices and delivery if needed.
4. If anything is missing a price or needs changing, click **Edit items & prices**, update, and **Save changes**.
5. Click **Confirm order** → confirm. *Stock is reserved.*
6. Click **Preview & issue invoice** → check **Place of supply** → **Issue invoice** → confirm.
7. On the invoice page, click **Share Invoice on WhatsApp** and send it.
8. Pack the goods. Optionally click **Start processing**.
9. When the goods leave, return to the order (link on the invoice page) and click **Mark dispatched**. *Stock is deducted.*
10. Record payments as they arrive (see E).
11. When everything is done, click **Mark completed**.

### E. Recording and verifying payments

1. When money arrives, confirm it in your bank/UPI app or count the cash.
2. Find the invoice: **Invoices** → filter **Unpaid** or **Partially paid**, or search by invoice number; or open the customer.
3. Click **Record payment**. Enter **Amount**, **Method**, **Payment date** and the **Reference / transaction ID**.
4. Click **Record payment**.
5. **Verify:** the invoice badge shows *Paid* or *Partially paid* and **Balance due** is correct. The customer's **Outstanding** has reduced.
6. At the end of the day, compare the payments recorded against your cash and bank receipts.
7. If a payment was entered wrongly, ask the **Owner** to **Void** it with a reason, then record it correctly.

### F. Managing a complete sales cycle

```
1. Catalogue ready       Products have prices, photos, stock counted (A, B)
2. Customer orders       Website order arrives  — or —  walk-in customer
3. Review                Check order, prices, stock (D 1–4)
4. Confirm               Stock reserved (D 5)
5. Invoice               Invoice issued & shared on WhatsApp (D 6–7)  |  Offline invoice created & shared (C)
6. Deliver               Mark dispatched → stock deducted (D 9)       |  Goods handed over (stock already deducted)
7. Get paid              Record payment(s) (E)
8. Close                 Mark completed (D 11)                        |  Invoice shows Paid
9. Review                Dashboard: sales, outstanding, stock alerts
10. Re-stock             Receive stock (B)
```

### G. Handling returns, cancellations or corrections

**What is supported:**

| Situation | What to do in OSS |
|---|---|
| Customer cancels a **pending** order | Open order → **Cancel order** with a reason |
| Customer cancels a **confirmed / processing** order with no invoice | **Cancel order** → reservation released |
| Customer cancels an order **that has an invoice** | 1) Owner voids any payments. 2) Open invoice → **Cancel invoice** with reason. 3) Open order → **Cancel order**. |
| Wrong items/prices on a **pending** order | **Edit items & prices** |
| Wrong items/prices on a **confirmed** order (no invoice) | **Cancel order**, then create a new order |
| Wrong details on an **order invoice** | 1) Void payments (Owner). 2) **Cancel invoice** with reason. 3) On the order, **Preview & issue invoice** again (the new invoice records that it replaces the old one). |
| Wrong details on an **offline invoice** | See [7.14](#714-correcting-an-offline-invoice): cancel → **Create corrected invoice** |
| Payment recorded wrongly | Owner → **Void** the payment |

> **Order invoices** are fixed to the order's items and prices. To change items or prices on an invoiced order, you would need to cancel the invoice **and** the order and create a new order. The order's items cannot be edited after confirmation.

**What is NOT supported:**
- **Dispatched orders cannot be cancelled.**
- There is no **returns** or **refund** process, and no credit notes. The standard terms are *NO RETURN | NO REFUND | NO EXCHANGE*.
- If goods do physically come back in an exceptional case, record them in **Inventory → Adjust → Stock received (increase)** with a clear reason, and handle any money outside OSS.

> **Needs business-owner input:** your policy for exceptional returns or goodwill refunds, and who may approve them: `______________________`.

---

## Chapter 13 – Common Problems and Solutions

### Signing in

| Problem | Why it might happen | What to check | Solution | Contact an administrator when |
|---|---|---|---|---|
| "Incorrect email or password." | Typing error, Caps Lock, old password | Email spelling; Caps Lock | Retype carefully, or use **Forgot password?** | The reset email does not arrive |
| "This account is not authorized for OSS Admin." | Your account exists but has not been added as an admin, or was removed | Are you using your work email? | Ask the Owner to add you in **Settings → Admin users** | The Owner has added you but it still fails |
| "Admin unavailable" page with **Try again** | Admin sign-in is not configured on the server, or the server is unreachable | Your internet; try again in a minute | Click **Try again** | It persists — the message text explains what is missing |
| "Your session has expired. Please sign in again." | You were signed in too long or your access changed | — | Sign in again | It keeps happening every few minutes |
| You see "Local test environment" or "Emulator data" | You are on a test copy, not the live system | The address you opened | Open the live admin address | You are unsure which address is live |

### Products and images

| Problem | Why | What to check | Solution | Contact an administrator when |
|---|---|---|---|---|
| Change not showing on the website | The website refreshes about every 10 seconds; product may be Hidden | **Publication** is *Active*; you clicked **Save changes** | Wait 10–30 seconds and refresh the website | Still not showing after a few minutes |
| "SKU … is already used by another product." | SKUs must be unique | Search Products for that SKU | Use a different SKU or leave it blank to auto-generate | — |
| "Discounted price must be lower than the regular price." | Sale price ≥ regular price | Both price boxes | Lower the discounted price or clear it | — |
| Upload buttons greyed out / "Image uploads are not configured…" | Image service not set up | — | Existing photos still work | Always — this needs technical set-up |
| Uploaded photo disappeared | The product was not saved after upload | — | Upload again and click **Save changes** | — |
| "This product was changed by someone else…" | Two people edited the same product | — | Click **Reload latest**, redo your change, save | — |
| Cannot delete a product | It is in orders, or has stock | — | Use **Archive product** instead | — |
| Category not shown on website | It is archived or has no active products | Category status; products' Publication | Restore it / activate products | — |

### Stock

| Problem | Why | What to check | Solution |
|---|---|---|---|
| "Record the initial stock count for this product first." | Stock has never been counted | Inventory shows *Not counted* | Use **Enter initial stock** |
| "Stock cannot be set below N (reserved for orders)." | Confirmed orders have reserved those units | Reserved figure | Dispatch or cancel those orders first, or set a number ≥ reserved |
| Product shows Low Stock but there seems to be plenty | Low-stock alert level is set high | **Low-stock alert at** | Lower the alert level |
| Low-stock alert never appears | No alert level set, or stock not counted | Inventory "Alert at" column | Set **Low-stock alert at** and record initial stock |
| Stock didn't change after a website order | Stock is only **reserved** on confirm and **deducted** on dispatch | Order status | Confirm and dispatch the order |
| Stock figure doesn't match the shelf | Unrecorded damage, loss or miscount | Movement history | Use **Correct to counted quantity** with a reason |

### Orders

| Problem | Why | Solution |
|---|---|---|
| "Set a price for every item before confirming the order." | Some items are *Price on request* | **Edit items & prices** and type the prices |
| "Not enough stock for: …" on confirm | Stock was sold or adjusted since the order arrived | Add stock, or edit the order quantities (if still pending), or cancel |
| "Only orders awaiting confirmation can be edited." | Order is already confirmed | Cancel and create a new order |
| "The customer's phone number cannot be changed on an existing order." | Phone identifies the customer | Create a new order for the correct number |
| "Invoice … is active for this order. Cancel the invoice first." | You tried to cancel an invoiced order | Cancel the invoice first (void payments first if any) |
| No **Cancel order** button | Order is dispatched or completed | Dispatched orders cannot be cancelled |
| "OSS_0XX has a minimum order of N pcs." | Quantity below product MOQ | Increase the quantity, or change the product's MOQ |
| Customer says the website rejected their order for minimum value | Order total under the minimum order value | Customer adds products, or you create the order yourself (no minimum applies) |
| Customer says "Too many orders from this number in the last hour" | Protection against misuse (5 per hour per phone) | Ask them to wait, or create the order for them |

### Invoices and payments

| Problem | Why | Solution | Contact an administrator when |
|---|---|---|---|
| "Confirm the order before issuing an invoice…" | Order is still pending | Confirm the order first | — |
| "Select the place of supply (customer state) to calculate GST." | GST is on and no state chosen | Choose **Place of supply** | — |
| "Payments are recorded against this invoice. Void those payments before cancelling it." | Invoice has payments | Ask the Owner to void the payments | — |
| "Amount is more than the balance due." | Payment exceeds what is owed | Enter the balance or less | — |
| "Payments can only be recorded on an active invoice." | Invoice is cancelled | Record against the replacement invoice | — |
| No **Void** button next to a payment | Only Owners can void | Ask the Owner | — |
| "Secure links are not configured on the server… Share the PDF instead." | Secure link setting missing | Untick the link option and attach the PDF | To enable links |
| WhatsApp opens without a contact | No valid phone on the invoice | Pick the contact in WhatsApp | — |
| Customer says they did not receive the invoice | WhatsApp messages are sent manually — it may not have been sent | Check WhatsApp; resend; then **I sent it — mark as sent** | — |
| "A database index is still being created…" | First-time set-up of lists | Wait a few minutes and try again | If it lasts more than an hour |

### Settings

| Problem | Why | Solution |
|---|---|---|
| Cannot type in Settings | You are signed in as Staff | Ask the Owner |
| "GSTIN is required before GST can be charged." | GST switched on without GSTIN | Enter the GSTIN |
| "State must match the first two digits of the GSTIN." | Wrong business state | Choose the state matching the GSTIN |
| "No Firebase account uses this email…" when adding an admin | Person has no sign-in account yet | Technical administrator must create their account first |

### General

| Problem | Solution |
|---|---|
| A page shows "Something went wrong" | Check your internet, then click **Try again** or refresh the page |
| "Something went wrong on the server. Please try again." | Try again in a minute. If it repeats, note what you were doing and the time, and contact your technical administrator |

---

## Chapter 14 – Frequently Asked Questions

**1. What is the difference between an order and an offline invoice?**
An order goes through confirm → dispatch → complete and reduces stock when dispatched. An offline invoice is an immediate sale: it is created directly, reduces stock at once, and has no order number.

**2. When should I use Offline Invoices instead of creating an order?**
Use Offline Invoices when the customer takes the goods immediately (walk-in or counter sale) or when you just need a quick bill. Use **Orders** when goods are packed and dispatched later and you want stock reserved in the meantime.

**3. Does a website order reduce stock straight away?**
No. Submitting only checks availability. Stock is reserved when you **confirm** and deducted when you **dispatch**.

**4. Can I change an invoice after creating it?**
No. Invoices are permanent. Cancel it with a reason and create a new one. The new invoice notes which invoice it replaces.

**5. Why does the invoice number skip from 0011 to 0013 on the Offline Invoices page?**
Order invoices and offline invoices share one number series. Invoice 0012 was probably issued from an order — you will find it on the **Invoices** page.

**6. When does invoice numbering restart?**
On 1 April, at the start of each financial year (e.g. OSS/2027-28/0001).

**7. Is GST charged automatically?**
Only if the Owner switches on **Charge GST** in Settings and enters the GSTIN and business state. By default, GST is not charged.

**8. How does OSS decide CGST + SGST or IGST?**
It compares the customer's state (place of supply) with your business state. Same state: CGST + SGST. Different state: IGST.

**9. What does "Price on request" mean?**
The product has no regular price set. Customers can still order it; you must enter a price before confirming the order or creating an invoice.

**10. What is MOQ and does it apply everywhere?**
MOQ is the minimum quantity per product. It applies to website orders and staff-created orders, but not to offline invoices (see [7.6](#76-quantities-and-minimum-order-quantity)).

**11. What is the ₹500 minimum?**
The minimum **order value** for website orders, set in Settings. It applies only when every item in the order has a price, and does not apply to orders you create or offline invoices.

**12. Can customers pay online?**
No. OSS does not take online payments. You record payments manually after receiving them.

**13. Can customers track their order online?**
No. Customers receive an order number when they submit. Updates are given by you, for example on WhatsApp.

**14. Does OSS send WhatsApp messages, SMS or emails automatically?**
No. OSS prepares the WhatsApp message and PDF; you press send in WhatsApp yourself. No SMS or emails are sent to customers.

**15. How do I add a new customer?**
There is no separate form. Create an order, or an offline invoice with a mobile number, and the customer record is created automatically.

**16. Can I change a customer's phone number?**
No. The phone number identifies the customer. Past orders and invoices keep the original details.

**17. A walk-in customer doesn't want to give a phone number. Can I still bill them?**
Yes. On offline invoices the mobile number is optional. No customer record is saved, and you cannot send the invoice to them on WhatsApp automatically.

**18. What happens to stock when I cancel an offline invoice?**
Exactly the units that invoice deducted are put back, and the movement history shows *Offline sale cancelled (restored)*.

**19. Why can't I sell a product that I know is on the shelf?**
Its availability must be *In Stock* or *Low Stock* and it must be *Active*. Check Inventory — the recorded stock may be zero or less than you need, or the product's stock status may be *Coming soon* / *Out of stock*.

**20. What is the difference between Hidden and Archived?**
Both hide the product from the website. **Hidden** is for temporary hiding. **Archived** is for products you no longer sell; restoring an archived product brings it back as Hidden.

**21. Can I delete a product?**
Only if it has never been in an order and has no stock recorded. Otherwise archive it.

**22. Who can void a payment?**
Only the Owner.

**23. Can staff change GST or business details?**
No. Only the Owner can change Settings.

**24. I edited a product's price. Will old invoices change?**
No. Orders and invoices keep the price, name and tax that applied when they were created.

**25. How do I know who changed something?**
The Owner can check **Settings → Audit log**. Stock changes also show who made them in the Inventory history.

**26. What if two people click Create Invoice at the same time for the last item in stock?**
The system processes them one after the other. The second will be refused with a "Not enough stock" message, so you cannot oversell counted stock.

**27. Can I use OSS on my phone?**
Yes. Tap **☰** to open the menu. On phones, you can attach the invoice PDF directly to WhatsApp through the share menu.

---

## Chapter 15 – Daily Operations Checklist

A printable version is in [DAILY_OPERATIONS_CHECKLIST.md](DAILY_OPERATIONS_CHECKLIST.md).

### Business owner
- [ ] Dashboard: review **Sales** for the month and **Outstanding payments**.
- [ ] Follow up customers with large outstanding balances.
- [ ] Void any payments recorded by mistake (staff will report these).
- [ ] Glance at **Settings → Audit log** for anything unexpected.
- [ ] Review **Needs review** and **Stock not counted** figures; assign work to reduce them.
- [ ] Weekly: confirm who has admin access in **Settings → Admin users**.

### Admin / office staff
- [ ] Morning: open **Awaiting confirmation** orders; review, price, confirm or cancel each.
- [ ] Issue invoices for confirmed orders and share them on WhatsApp.
- [ ] Mark orders **dispatched** when goods leave; **completed** when finished.
- [ ] Mark invoices **sent** once the customer has received them.
- [ ] Record all payments received with reference numbers.
- [ ] End of day: **Invoices → Unpaid / Partially paid** — check nothing is missing.

### Sales staff
- [ ] Create **offline invoices** for every walk-in or phone sale.
- [ ] Use **Find a saved customer** for regulars; take mobile numbers where possible.
- [ ] Check the **Summary** total with the customer before **Create Invoice**.
- [ ] Send the invoice on WhatsApp or print it.
- [ ] Record payment immediately with method and reference.
- [ ] Report any mistake on an invoice to the owner/admin straight away for cancellation and correction.

### Inventory manager
- [ ] Dashboard: check **Low stock** and **Out of stock**; plan re-orders.
- [ ] Record all deliveries with **Stock received (increase)** and the supplier bill number as the reason.
- [ ] Record damaged or lost items with **Stock removed (decrease)**.
- [ ] Count a few products each day and use **Correct to counted quantity** where needed.
- [ ] Enter **initial stock** for any product showing *Not counted*.
- [ ] Make sure every product has a sensible **Low-stock alert at** level.

---

## Glossary

| Term | Meaning |
|---|---|
| **Active** | Product shown on the website and available to sell (if in stock) |
| **Archived** | Product or category no longer used; hidden but history kept |
| **Audit log** | Record of who did what and when (Owner only) |
| **Available stock** | On hand minus reserved |
| **CGST / SGST** | Central and State GST, charged together (half each) when the customer is in the same state as the business |
| **CSV** | A simple spreadsheet file that Excel and Google Sheets can open |
| **Discounted price** | Lower sale price for a product |
| **Financial year (FY)** | 1 April to 31 March; used in invoice numbers, e.g. 2026-27 |
| **GST** | Goods and Services Tax |
| **GSTIN** | 15-character GST registration number |
| **Hidden** | Product not shown on the website, kept for later |
| **HSN code** | Product classification code for GST |
| **IGST** | Integrated GST, charged when the customer is in a different state |
| **Invoice** | The bill given to the customer; permanent once issued |
| **MOQ** | Minimum order quantity for one product |
| **Minimum order value** | Smallest total allowed for a website order (₹500 by default) |
| **Offline invoice** | An invoice created directly for a walk-in or phone customer, without an order |
| **On hand** | Units physically in stock |
| **Order** | A customer's request for goods; becomes a sale when confirmed and invoiced |
| **Owner** | Admin with full access, including settings and voiding payments |
| **Place of supply** | The customer's state, used to decide CGST+SGST or IGST |
| **Price on request** | Product without a set price |
| **Quotation** | A pending order — not yet a sale |
| **Reserved** | Units held for confirmed orders that have not been dispatched |
| **Round off** | Small adjustment to make the total a whole rupee |
| **SKU** | Product code, e.g. OSS_009 |
| **Staff** | Admin with day-to-day access but no settings, admin-user or void-payment rights |
| **Taxable value** | Amount on which GST is calculated |
| **Void** | Cancel a recorded payment while keeping it in history |
