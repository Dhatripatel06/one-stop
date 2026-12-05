"""
Browser tests for paid-invoice corrections (Playwright, Chromium).

Prerequisites (local, emulator data only) — same as e2e.py:
    npm run emulators            # terminal 1
    npm run seed:emulator        # resets + seeds the emulator, creates test users
    ADMIN_UIDS=owner-test-uid npm run dev   # terminal 2
    python tests/browser/corrections_e2e.py [base_url]

Test data (two products, a paid offline invoice and a paid order invoice)
is created through the API, then every correction step is driven through
the admin UI as the owner and as staff. Screenshots go to
tests/browser/screenshots/ (git-ignored).
"""

import json
import os
import re
import sys
import time
import urllib.request
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
OUT = os.path.join(os.path.dirname(__file__), "screenshots")
os.makedirs(OUT, exist_ok=True)
PASSWORD = "Test@12345"
AUTH = os.environ.get("FIREBASE_AUTH_EMULATOR_HOST", "127.0.0.1:9099")
CHROMIUM = os.environ.get("CHROMIUM_PATH")  # optional: a preinstalled browser
# Optional, for sandboxes without access to www.gstatic.com: a folder with the
# same Firebase JS SDK build (firebase-app.js, firebase-auth.js from the npm
# "firebase" package of the version admin/main.js imports). App code is unchanged.
SDK_DIR = os.environ.get("FIREBASE_SDK_DIR")
RUN = str(int(time.time()))[-6:]
results = []


def check(name, fn):
    try:
        fn()
        results.append((name, True, ""))
        print(f"  PASS  {name}")
    except Exception as error:  # noqa: BLE001 - report every failure and continue
        results.append((name, False, str(error).splitlines()[0][:300]))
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
data = {}
for sku, price, stock in [(f"CE{RUN}A", 10000, 30), (f"CE{RUN}B", 5000, 30), (f"CE{RUN}C", 2500, 30)]:
    product = ok(http("POST", "/admin/products", owner_token, {"sku": sku, "name": f"Correction {sku[-1]}", "newCategoryName": f"Correction E2E {RUN}", "price": price, "openingStock": stock}), "create product")
    data[sku[-1]] = product
offline = ok(http("POST", "/admin/offline-invoices", owner_token, {
    "requestId": f"browser-corr-{RUN}-offline-0001",
    "customer": {"name": "Browser Buyer", "phone": "9811111111"},
    "items": [{"sku": data["A"]["sku"], "qty": 3}, {"sku": data["B"]["sku"], "qty": 2}]}), "offline invoice")
ok(http("POST", f"/admin/invoices/{offline['id']}/payments", owner_token, {"amount": offline["totals"]["grandTotal"], "method": "upi", "reference": "E2E-PAY"}), "pay offline")
order = ok(http("POST", "/admin/orders", owner_token, {"customer": {"name": "Order Buyer", "phone": "9822222222"}, "items": [{"sku": data["A"]["sku"], "qty": 2}]}), "order")
ok(http("POST", f"/admin/orders/{order['id']}/status", owner_token, {"status": "confirmed"}), "confirm")
order_inv = ok(http("POST", f"/admin/orders/{order['id']}/invoice", owner_token, {}), "order invoice")
ok(http("POST", f"/admin/invoices/{order_inv['id']}/payments", owner_token, {"amount": order_inv["totals"]["grandTotal"], "method": "cash"}), "pay order")

print(f"Data: offline invoice {offline['invoiceNo']} ({offline['totals']['grandTotal']} paise), order {order['orderNo']}")

with sync_playwright() as p:
    _launch = p.chromium.launch(**({"executable_path": CHROMIUM} if CHROMIUM else {}))

    class _Browser:
        """Adds the local SDK route to every context when FIREBASE_SDK_DIR is set."""
        def new_context(self, **kwargs):
            context = _launch.new_context(**kwargs)
            if SDK_DIR:
                context.route("https://www.gstatic.com/firebasejs/**", lambda route: route.fulfill(
                    path=os.path.join(SDK_DIR, route.request.url.rsplit("/", 1)[-1]), content_type="text/javascript"))
            return context

        def close(self):
            _launch.close()

    browser = _Browser()
    errors = []
    ctx = browser.new_context(viewport={"width": 1366, "height": 900}, accept_downloads=True)
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    print("Owner: correct a paid offline invoice")

    def open_correction():
        admin_login(page, "owner@oss.test")
        page.goto(f"{BASE}/admin.html#/invoices/{offline['id']}")
        expect(page.locator("#corrections-card")).to_contain_text("Original invoice amount")
        expect(page.locator("#correct-btn")).to_be_visible()
        page.click("#correct-btn")
        expect(page.locator("#corr-lines tbody tr")).to_have_count(2)
    check("C1. paid invoice shows 'Make correction'; modal lists invoice products", open_correction)

    def preview_changes():
        modal = page.locator("dialog.modal")
        # Partial quantity cancellation on line 1, cancel product on line 2.
        modal.locator('[data-line="1"] [data-k="qty"]').fill("2")
        modal.locator('[data-cancel-line="2"]').click()
        expect(modal.locator('[data-restore="2"]')).to_be_visible()
        expect(modal.locator("#corr-preview")).to_contain_text("Refund due")
        expect(modal.locator("#corr-preview")).to_contain_text("₹200.00")  # 1×₹100 + 2×₹50
        expect(modal.locator("#corr-preview")).to_contain_text("Corrected total")
        expect(modal.locator("#corr-preview")).to_contain_text("to be returned")
        expect(modal.locator("#corr-save")).to_be_enabled()
        page.screenshot(path=os.path.join(OUT, "corr-01-modal-preview.png"), full_page=False)
    check("C2. live preview: original, adjustment, corrected total, refund due, stock effect", preview_changes)

    def save_requires_reason_and_confirm():
        modal = page.locator("dialog.modal").first
        modal.locator("#corr-save").click()
        expect(modal.locator('.error[data-for="reason"]')).to_contain_text("reason")
        modal.locator('textarea[name="reason"]').fill("Customer returned one bottle and both boxes")
        modal.locator("#corr-save").click()
        confirm = page.locator("dialog.modal").last
        expect(confirm).to_contain_text("Save this correction?")
        expect(confirm).to_contain_text("not marked as refunded")
        confirm.locator("[data-ok]").click()
        expect(page.locator(".toast").last).to_contain_text("CN/")
        expect(page.locator("#history-card")).to_contain_text("Correction 1")
        expect(page.locator("#history-card")).to_contain_text("Customer returned one bottle")
        expect(page.locator("#refunds-card")).to_contain_text("₹200.00 is owed back")
        expect(page.locator("#returns-card")).to_contain_text("Awaiting return")
        page.screenshot(path=os.path.join(OUT, "corr-02-after-correction.png"), full_page=True)
    check("C3. reason + confirmation required; credit note issued; history and refund due shown", save_requires_reason_and_confirm)

    def original_preserved():
        sheet = page.locator(".invoice-sheet")
        expect(sheet).to_contain_text(offline["invoiceNo"])
        expect(sheet.locator(".inv-table tbody tr")).to_have_count(2)  # original lines kept
        expect(sheet).to_contain_text("Credit note CN/")
        expect(sheet).to_contain_text("Net payable")
        status, inv = http("GET", f"/admin/invoices/{offline['id']}", owner_token)
        assert inv["lines"] == offline["lines"], "invoice lines changed"
        assert inv["totals"] == offline["totals"], "invoice totals changed"
        assert inv["refundDue"] == 20000, inv["refundDue"]
        assert inv["balance"]["refunded"] == 0
    check("C4. original invoice preserved; adjustment shown on the invoice", original_preserved)

    def view_note():
        page.locator("#history-card [data-note]").first.click()
        modal = page.locator("dialog.modal").last
        expect(modal).to_contain_text("Credit Note")
        expect(modal).to_contain_text(offline["invoiceNo"])
        with page.expect_download() as download:
            modal.locator("#note-pdf").click()
        assert download.value.suggested_filename.startswith("CN-"), download.value.suggested_filename
        modal.locator("[data-close]").first.click()
    check("C5. credit note opens and downloads as PDF", view_note)

    def partial_refund_flow():
        page.click("#refund-btn")
        modal = page.locator("dialog.modal").last
        modal.locator('input[name="amount"]').fill("150")
        modal.locator('input[name="reason"]').fill("Refund for returned boxes")
        modal.locator("#refund-save").click()
        expect(page.locator("#refunds-card")).to_contain_text("Refund due — not yet paid")
        page.locator("[data-refund-complete]").first.click()
        modal = page.locator("dialog.modal").last
        modal.locator('input[name="reference"]').fill("UPI-REFUND-77")
        modal.locator("#complete-save").click()
        expect(modal.locator("#complete-error")).to_contain_text("Please correct")
        modal.locator('input[name="confirmProcessed"]').check()
        modal.locator("#complete-save").click()
        expect(page.locator("#refunds-card")).to_contain_text("Refunded")
        expect(page.locator("#refunds-card")).to_contain_text("UPI-REFUND-77")
        expect(page.locator("#refunds-card")).to_contain_text("₹50.00 is owed back")
        page.screenshot(path=os.path.join(OUT, "corr-03-refunds.png"), full_page=True)
    check("C6. partial refund stays pending until confirmed as paid (with reference)", partial_refund_flow)

    def stock_return():
        before = ok(http("GET", f"/admin/products/{data['B']['id']}", owner_token), "product")["stockQty"]
        # Both returns come from one correction (same timestamp), so pick B's row by SKU, not by position.
        page.locator("#returns-card li").filter(has_text=data["B"]["sku"]).locator('[data-outcome="restocked"]').click()
        confirm = page.locator("dialog.modal").last
        expect(confirm).to_contain_text("Restock")
        confirm.locator("[data-ok]").click()
        expect(page.locator("#returns-card")).to_contain_text("Returned — restocked")
        after = ok(http("GET", f"/admin/products/{data['B']['id']}", owner_token), "product")["stockQty"]
        assert after == before + 2, (before, after)
    check("C7. returned goods restocked only on confirmed receipt", stock_return)

    print("Owner: correct a paid order invoice from the order page")

    def order_add_product():
        page.goto(f"{BASE}/admin.html#/orders/{order['id']}")
        page.click("#correct-invoice")
        modal = page.locator("dialog.modal").last
        modal.locator("#corr-picker").fill(data["C"]["sku"])
        modal.locator(f'[data-pick="{data["C"]["sku"]}"]').click()
        modal.locator('[data-add="0"] [data-k="qty"]').fill("4")
        expect(modal.locator("#corr-preview")).to_contain_text("Additional amount payable")
        expect(modal.locator("#corr-preview")).to_contain_text("₹100.00")
        expect(modal.locator("#corr-preview")).to_contain_text("more reserved")
        modal.locator('textarea[name="reason"]').fill("Customer added four caps")
        modal.locator("#corr-save").click()
        page.locator("dialog.modal").last.locator("[data-ok]").click()
        expect(page.locator(".toast").last).to_contain_text("DN/")
        expect(page.get_by_text("Added by correction")).to_be_visible()
        expect(page.get_by_text("Corrected total")).to_be_visible()
        page.screenshot(path=os.path.join(OUT, "corr-04-order.png"), full_page=True)
    check("C8. add product on a paid order invoice: debit note, additional payable, reserved stock", order_add_product)

    def collect_additional():
        page.goto(f"{BASE}/admin.html#/invoices/{order_inv['id']}")
        expect(page.locator("#pay-btn")).to_have_text(re.compile("Collect additional payment"))
        page.click("#pay-btn")
        modal = page.locator("dialog.modal").last
        expect(modal.locator('input[name="amount"]')).to_have_value("100")
        modal.locator("#pay-save").click()
        expect(page.get_by_text("Fully paid.")).to_be_visible()
    check("C9. additional payment collected for the corrected amount", collect_additional)

    def concurrent_edit_refused():
        # Open the modal, then another correction lands first: saving must be refused.
        page.goto(f"{BASE}/admin.html#/invoices/{order_inv['id']}")
        page.click("#correct-btn")
        modal = page.locator("dialog.modal").last
        modal.locator('[data-line="1"] [data-k="qty"]').fill("1")
        expect(modal.locator("#corr-save")).to_be_enabled()
        ok(http("POST", f"/admin/invoices/{order_inv['id']}/corrections", owner_token, {
            "confirm": True, "requestId": f"browser-corr-{RUN}-concurrent-01", "expectedVersion": 1,
            "reason": "Concurrent change from another device", "lines": [{"lineNo": 1, "unitPrice": 9500}]}), "concurrent")
        modal.locator('textarea[name="reason"]').fill("Stale edit attempt")
        modal.locator("#corr-save").click()
        page.locator("dialog.modal").last.locator("[data-ok]").click()
        expect(modal.locator("#corr-error")).to_contain_text("corrected by someone else")
        modal.locator("[data-close]").first.click()
        status, inv = http("GET", f"/admin/invoices/{order_inv['id']}", owner_token)
        assert len(inv["corrections"]) == 2, len(inv["corrections"])
    check("C10. a stale correction is refused instead of overwriting a newer one", concurrent_edit_refused)

    ctx.close()

    print("Staff permissions")
    sctx = browser.new_context(viewport={"width": 1366, "height": 900})
    spage = sctx.new_page()
    spage.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

    def staff_view():
        admin_login(spage, "staff@oss.test")
        spage.goto(f"{BASE}/admin.html#/invoices/{offline['id']}")
        expect(spage.locator("#corrections-card")).to_contain_text("Only the owner can correct")
        expect(spage.locator("#correct-btn")).to_have_count(0)
        expect(spage.locator("#refund-btn")).to_have_count(0)
        expect(spage.locator("[data-refund-complete]")).to_have_count(0)
        expect(spage.locator("#history-card")).to_contain_text("Correction 1")
        # Staff can still receive the remaining return (inventory task).
        expect(spage.locator('[data-outcome="damaged"]')).to_have_count(1)
    check("C11. staff see history but cannot correct or refund", staff_view)
    sctx.close()

    print("Mobile layout")
    mctx = browser.new_context(viewport={"width": 390, "height": 844})
    mpage = mctx.new_page()

    def mobile():
        admin_login(mpage, "owner@oss.test")
        mpage.goto(f"{BASE}/admin.html#/invoices/{offline['id']}")
        expect(mpage.locator("#corrections-card")).to_be_visible()
        mpage.screenshot(path=os.path.join(OUT, "corr-05-mobile.png"), full_page=True)
        scroll = mpage.evaluate("document.documentElement.scrollWidth")
        assert scroll <= 390, f"horizontal overflow {scroll}px"
    check("C12. invoice page with corrections has no horizontal overflow at 390px", mobile)
    mctx.close()
    browser.close()

failed = [r for r in results if not r[1]]
if errors:
    print("\nJavaScript errors:", *errors, sep="\n  ")
print(f"\n{len(results) - len(failed)}/{len(results)} correction browser checks passed.")
sys.exit(1 if failed or errors else 0)
