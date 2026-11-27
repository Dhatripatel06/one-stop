# One Stop OSS — Daily Operations Checklist

Print this page or keep it open. Tick each item as you finish it.
For instructions on any step, see the [Complete User Guide](ONE_STOP_OSS_COMPLETE_USER_GUIDE.md).

Date: ____ / ____ / ________     Name: ______________________

---

## Business owner

**Every day**
- [ ] Open **Dashboard**. Note the **Sales** figure for this month: ₹__________
- [ ] Note **Outstanding payments**: ₹__________ across ____ invoices
- [ ] Open **Outstanding payments** and decide which customers to follow up today
- [ ] Check **Awaiting confirmation**. No order should wait more than one working day.
- [ ] Void any payment that staff have reported as recorded by mistake: open the invoice, click **Void**, and give a reason
- [ ] Glance at **Settings → Audit log** for anything unexpected (cancellations, deletions)

**Every week**
- [ ] Review **Needs review** and **Stock not counted** on the Dashboard, and assign someone to reduce them
- [ ] Check **Customers** for high **Outstanding** balances before giving more credit
- [ ] Check **Settings → Admin users**. Remove anyone who no longer needs access.
- [ ] Compare this month's **Sales** with last month: change the **Sales period**, then click **Apply**

**When something changes**
- [ ] New staff member: ask your technical administrator to create their sign-in, then add them under **Settings → Admin users**
- [ ] Business details, GST, bank or UPI details changed: update **Settings**. Changes only apply to new invoices.

---

## Admin / office staff

**Start of day**
- [ ] Sign in and check that the screen does **not** say "Local test environment"
- [ ] Open **Orders → Pending confirmation** (or click **Awaiting confirmation** on the Dashboard)
- [ ] For each pending order:
  - [ ] Check the items, quantities and **Customer notes**
  - [ ] Set prices for any **Not set** items: click **Edit items & prices**, then **Save changes**
  - [ ] Click **Chat with customer** if anything needs confirming
  - [ ] Click **Confirm order**, or **Cancel order** with a reason

**During the day**
- [ ] For confirmed orders: click **Preview & issue invoice**, then **Issue invoice**
- [ ] Share each new invoice on WhatsApp. Once the customer has received it, click **I sent it — mark as sent**
- [ ] When goods leave: open the order and click **Mark dispatched**
- [ ] When an order is fully done: click **Mark completed**
- [ ] Record every payment received, with its **Reference / transaction ID**

**End of day**
- [ ] Open **Invoices** and filter **Unpaid**, then **Partially paid**. Check nothing received today is missing.
- [ ] Open **Orders** and filter **Confirmed** and **Processing**. Anything not yet dispatched should be planned for tomorrow.
- [ ] Add **internal notes** to any order that needs follow-up

---

## Sales staff (counter and phone sales)

**For every sale**
- [ ] Open **Offline Invoices** and click **New invoice**
- [ ] Add each product and check the **Qty**
- [ ] Type a **Unit price** only for an approved special price
- [ ] Use **Find a saved customer** for regular customers
- [ ] Enter the **Customer name**. Ask for a **Mobile number** so you can send the invoice on WhatsApp.
- [ ] If GST is on: open **GST details** and choose the customer's **State**
- [ ] Read the **Summary** total to the customer
- [ ] Click **Create Invoice**
- [ ] Click **Send on WhatsApp**, or **Print** / **Download PDF**
- [ ] Record the payment straight away: **Record payment**, then the amount, method and reference

**End of shift**
- [ ] Open **Offline Invoices** and check today's invoices against the cash and UPI you received
- [ ] Report any wrong invoice to the owner or admin for cancellation and correction
- [ ] Any invoice still showing **WhatsApp opened**: confirm the customer received it, then click **I sent it — mark as sent**

---

## Inventory manager

**Start of day**
- [ ] Dashboard: check **Low stock** ____ and **Out of stock** ____
- [ ] Open **Stock alerts** and list the items to re-order

**When stock arrives**
- [ ] Count the delivery and check it against the supplier bill
- [ ] Go to **Inventory**, click **Adjust**, and choose **Stock received (increase)**
- [ ] Enter the quantity and give the supplier bill number as the **Reason**
- [ ] Check that the movement appears in **Recent stock movements**

**During the day**
- [ ] Record damaged, lost or sample items: **Adjust** → **Stock removed (decrease)**, with a reason
- [ ] Count 5–10 products on the shelf. If a count differs, use **Correct to counted quantity**.
- [ ] Filter **Inventory → Not counted** and use **Enter initial stock** for any product you can count now

**Every week**
- [ ] Check every important product has a **Low-stock alert at** level
- [ ] Check the **Out of stock / coming soon** filter in **Products**, and make sure availability on the website is correct

---

## Quick reference: what changes stock automatically

| Action | Stock effect |
|---|---|
| Website order submitted | None (checked only) |
| Order **confirmed** | Reserved |
| Order **cancelled** before dispatch | Reservation released |
| Order **dispatched** | Deducted |
| **Offline invoice created** | Deducted immediately |
| **Offline invoice cancelled** | Put back |

Only products whose stock has been counted are affected.
