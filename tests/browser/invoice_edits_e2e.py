"""
Browser tests for owner "Edit invoice" and "Delete invoice" (Playwright, Chromium).

Prerequisites (local, emulator data only) — same as corrections_e2e.py:
    npm run emulators
    npm run seed:emulator
    ADMIN_UIDS=owner-test-uid npm run dev
    python tests/browser/invoice_edits_e2e.py [base_url]

Screenshots go to tests/browser/screenshots/ (git-ignored).
"""

import json
import os
import sys
import time
import urllib.request
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
OUT = os.path.join(os.path.dirname(__file__), "screenshots")
os.makedirs(OUT, exist_ok=True)
PASSWORD = "Test@12345"
AUTH = os.environ.get("FIREBASE_AUTH_EMULATOR_HOST", "127.0.0.1:9099")
CHROMIUM = os.environ.get("CHROMIUM_PATH")
RUN = str(int(time.time()))[-6:]
results = []


def check(name, fn):
    try:
        fn()
        results.append((name, True))
        print(f"  PASS  {name}")
    except Exception as error:  # noqa: BLE001 - report every failure and continue
        results.append((name, False))
        print(f"  FAIL  {name}: {str(error).splitlines()[0][:300]}")


def http(method, path, token=None, body=None):
    req = urllib.request.Request(f"{BASE}/api{path}", method=method, data=json.dumps(body).encode() if body is not None else None)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req) as res:
            return res.status, json.load(res)
    except urllib.error.HTTPError as error:
        return error.code, json.load(error)


def token_for(email):
    req = urllib.request.Request(
        f"http://{AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key",
        data=json.dumps({"email": email, "password": PASSWORD, "returnSecureToken": True}).encode(),
        headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req) as res:
        return json.load(res)["idToken"]


def ok(status_data, label):
    status, data = status_data
    assert status == 200, f"{label}: {status} {data}"
    return data


def admin_login(page, email):
    page.goto(f"{BASE}/admin.html", wait_until="networkidle")
    page.fill("#login-email", email)
    page.fill("#login-password", PASSWORD)
    page.click("#login-btn")
    page.wait_for_selector("#sidebar", state="attached")


# ------------------------------------------------------------------ data
owner_token = token_for("owner@oss.test")
prod = {}
for key, price in [("A", 10000), ("B", 5000)]:
    prod[key] = ok(http("POST", "/admin/products", owner_token, {"sku": f"EE{RUN}{key}", "name": f"Edit {key}", "newCategoryName": f"Edit E2E {RUN}", "price": price, "openingStock": 30}), "product")


def offline_invoice(n, phone):
    inv = ok(http("POST", "/admin/offline-invoices", owner_token, {
        "requestId": f"browser-edit-{RUN}-offline-{n:04d}", "customer": {"name": "Edit Buyer", "phone": phone},
        "items": [{"sku": prod["A"]["sku"], "qty": 2}, {"sku": prod["B"]["sku"], "qty": 1}]}), "offline invoice")
    ok(http("POST", f"/admin/invoices/{inv['id']}/payments", owner_token, {"amount": 10000, "method": "upi", "reference": "E2E"}), "part payment")
    return inv


to_edit = offline_invoice(1, "9833333331")
to_delete = offline_invoice(2, "9833333332")
print(f"Data: {to_edit['invoiceNo']} (edit), {to_delete['invoiceNo']} (delete)")

with sync_playwright() as p:
    browser = p.chromium.launch(**({"executable_path": CHROMIUM} if CHROMIUM else {}))
    errors = []
    ctx = browser.new_context(viewport={"width": 1366, "height": 900})
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    admin_login(page, "owner@oss.test")

    print("Owner: edit an issued, part-paid invoice")

    def edit_flow():
        page.goto(f"{BASE}/admin.html#/invoices/{to_edit['id']}")
        page.click("#edit-inv-btn")
        modal = page.locator("dialog.modal").last
        expect(modal).to_contain_text(f"Edit invoice {to_edit['invoiceNo']}")
        expect(modal).to_contain_text("changes this invoice")
        modal.locator('[data-line="1"] [data-k="qty"]').fill("1")
        expect(modal.locator("#corr-preview")).to_contain_text("New invoice total")
        expect(modal.locator("#corr-preview")).to_contain_text("₹150.00")
        modal.locator('textarea[name="reason"]').fill("Customer took one bottle, not two")
        modal.locator("#corr-save").click()
        confirm = page.locator("dialog.modal").last
        expect(confirm).to_contain_text("Save changes to invoice")
        page.screenshot(path=os.path.join(OUT, "edit-01-confirm.png"))
        confirm.locator("[data-ok]").click()
        expect(page.locator("#edit-history-card")).to_contain_text("Edit 1")
        expect(page.locator("#edit-history-card")).to_contain_text("Customer took one bottle")
        expect(page.locator(".page-head")).to_contain_text("Edited")
        inv = ok(http("GET", f"/admin/invoices/{to_edit['id']}", owner_token), "invoice")
        assert inv["invoiceNo"] == to_edit["invoiceNo"]
        assert inv["totals"]["grandTotal"] == 15000, inv["totals"]
        assert inv["balanceDue"] == 5000, inv["balanceDue"]
        assert inv["amountPaid"] == 10000
        page.screenshot(path=os.path.join(OUT, "edit-02-after.png"), full_page=True)
    check("E1. owner edits quantity; same number, new total, balance and edit history", edit_flow)

    print("Owner: delete an issued, part-paid invoice")

    def delete_flow():
        page.goto(f"{BASE}/admin.html#/invoices/{to_delete['id']}")
        page.click("#del-inv-btn")
        confirm = page.locator("dialog.modal").last
        expect(confirm).to_contain_text("marked void")
        confirm.locator("[data-ok]").click()
        expect(confirm.locator("#confirm-error")).to_contain_text("reason")
        confirm.locator("#confirm-input").fill("Duplicate bill")
        confirm.locator("[data-ok]").click()
        page.wait_for_url("**#/invoices", timeout=10000)
        status, _ = http("GET", f"/admin/invoices/{to_delete['id']}", owner_token)
        assert status == 404, status
        stock = ok(http("GET", f"/admin/products/{prod['B']['id']}", owner_token), "product")["stockQty"]
        assert stock == 29, f"B stock {stock}: only the edited invoice's unit should still be out"
    check("E2. owner deletes an invoice with a reason; it is gone and its stock is back", delete_flow)
    ctx.close()

    print("Staff permissions")
    sctx = browser.new_context(viewport={"width": 1366, "height": 900})
    spage = sctx.new_page()
    spage.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

    def staff_view():
        admin_login(spage, "staff@oss.test")
        spage.goto(f"{BASE}/admin.html#/invoices/{to_edit['id']}")
        expect(spage.locator("#edit-history-card")).to_contain_text("Edit 1")
        expect(spage.locator("#edit-inv-btn")).to_have_count(0)
        expect(spage.locator("#del-inv-btn")).to_have_count(0)
    check("E3. staff see the edit history but have no Edit or Delete", staff_view)
    sctx.close()
    browser.close()

failed = [r for r in results if not r[1]]
if errors:
    print("\nJavaScript errors:", *errors, sep="\n  ")
print(f"\n{len(results) - len(failed)}/{len(results)} invoice edit/delete browser checks passed.")
sys.exit(1 if failed or errors else 0)
