/* Owner edits and deletes of issued invoices, against the Firebase emulators.
   Run: npm run test:integration */

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { clearFirestore, client, createUser, customer, db, startServer } from "./helpers.js";

let server, owner, staff;
const ids = {};
let n = 0;
const rid = () => `edit-test-${Date.now()}-${++n}-abcdefgh`;

before(async () => {
  await clearFirestore();
  server = await startServer();
  const [ownerToken, staffToken] = await Promise.all([
    createUser("it-owner", "it-owner@oss.test"),
    createUser("it-staff", "it-staff@oss.test", "staff")
  ]);
  owner = client(server.base, ownerToken);
  staff = client(server.base, staffToken);

  const make = async (sku, price, stock) => {
    const res = await owner.post("/admin/products", { sku, name: `Item ${sku}`, newCategoryName: "Edit Tests", categoryId: "edit-tests", price });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    const s = await owner.post(`/admin/products/${res.data.id}/stock`, { type: "initial", qty: stock, reason: "Opening count" });
    assert.equal(s.status, 200, JSON.stringify(s.data));
    return res.data.id;
  };
  ids.A = await make("ED_A", 10000, 50);
  ids.B = await make("ED_B", 5000, 20);
});

after(async () => {
  await server?.close();
});

const product = async id => (await db().collection("products").doc(id).get()).data();
const getInv = async id => (await owner.get(`/admin/invoices/${id}`)).data;
const pay = async (id, amount) => {
  const res = await owner.post(`/admin/invoices/${id}/payments`, { amount, method: "upi", reference: `UPI-${amount}` });
  assert.equal(res.status, 200, JSON.stringify(res.data));
};
const edit = (who, id, body) => who.post(`/admin/invoices/${id}/edit`, { confirm: true, requestId: rid(), reason: "Billing mistake at the counter", ...body });
const offline = async (phone, items) => {
  const res = await owner.post("/admin/offline-invoices", { requestId: rid(), customer: { name: "Counter Buyer", phone }, items });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  return res.data;
};

describe("editing an issued invoice", () => {
  test("only the owner can edit or delete", async () => {
    const inv = await offline("9810000001", [{ sku: "ED_A", qty: 2 }]);
    ids.first = inv.id;
    const body = { confirm: true, requestId: rid(), reason: "Staff attempt", expectedVersion: 0, lines: [{ lineNo: 1, qty: 1 }] };
    assert.equal((await staff.post(`/admin/invoices/${inv.id}/edit`, body)).status, 403);
    assert.equal((await staff.post(`/admin/invoices/${inv.id}/edit/preview`, body)).status, 403);
    assert.equal((await staff.del(`/admin/invoices/${inv.id}`, { reason: "Staff attempt" })).status, 403);
    assert.equal((await getInv(inv.id)).totals.grandTotal, 20000, "nothing changed");
  });

  test("an unpaid invoice is rewritten in place and the old version is kept", async () => {
    const preview = await owner.post(`/admin/invoices/${ids.first}/edit/preview`, { lines: [{ lineNo: 1, qty: 1, unitPrice: 9000 }] });
    assert.equal(preview.status, 200, JSON.stringify(preview.data));
    assert.equal(preview.data.reconciliation.correctedTotal, 9000);
    assert.equal(preview.data.creditNote, null, "edits issue no notes");

    const before = await getInv(ids.first);
    const res = await edit(owner, ids.first, { expectedVersion: 0, lines: [{ lineNo: 1, qty: 1, unitPrice: 9000 }], customer: { name: "Counter Buyer Pvt Ltd" } });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    const inv = res.data.invoice;
    assert.equal(inv.invoiceNo, before.invoiceNo, "same number");
    assert.equal(inv.totals.grandTotal, 9000);
    assert.equal(inv.lines[0].qty, 1);
    assert.equal(inv.lines[0].unitPrice, 9000);
    assert.equal(inv.customer.name, "Counter Buyer Pvt Ltd");
    assert.equal(inv.balanceDue, 9000);
    assert.equal(inv.editVersion, 1);
    assert.equal((await db().collection("adjustmentNotes").count().get()).data().count, 0);

    // Previous version saved in full.
    assert.equal(inv.revisions.length, 1);
    assert.deepEqual(inv.revisions[0].before.lines, before.lines);
    assert.equal(inv.revisions[0].before.totals.grandTotal, 20000);
    assert.equal(inv.revisions[0].before.customer.name, "Counter Buyer");

    // Goods were handed over: the removed unit waits as a stock return.
    assert.equal((await product(ids.A)).stockQty, 48);
    assert.deepEqual(inv.stockReturns.map(r => [r.sku, r.qty, r.status]), [["ED_A", 1, "awaiting"]]);
    assert.deepEqual(inv.stockDeducted.map(d => [d.sku, d.qty]), [["ED_A", 1]]);

    const audit = await db().collection("auditLog").where("action", "==", "invoice.edit").get();
    assert.equal(audit.size, 1);
  });

  test("a stale version is refused and a repeated request is not applied twice", async () => {
    const stale = await edit(owner, ids.first, { expectedVersion: 0, lines: [{ lineNo: 1, qty: 3 }] });
    assert.equal(stale.status, 409);
    const requestId = rid();
    const body = { confirm: true, requestId, reason: "Added a product", expectedVersion: 1, add: [{ sku: "ED_B", qty: 2 }] };
    const [a, b] = await Promise.all([owner.post(`/admin/invoices/${ids.first}/edit`, body), owner.post(`/admin/invoices/${ids.first}/edit`, body)]);
    assert.equal(a.status, 200, JSON.stringify(a.data));
    assert.equal(b.status, 200, JSON.stringify(b.data));
    const inv = await getInv(ids.first);
    assert.equal(inv.editVersion, 2);
    assert.equal(inv.totals.grandTotal, 19000);
    assert.equal((await product(ids.B)).stockQty, 18, "added goods deducted once");
  });

  test("a paid invoice edited below what was paid shows a refund due, not a refund", async () => {
    await pay(ids.first, 19000);
    const res = await edit(owner, ids.first, { expectedVersion: 2, lines: [{ lineNo: 2, qty: 1 }] });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    const inv = res.data.invoice;
    assert.equal(inv.totals.grandTotal, 14000);
    assert.equal(inv.amountPaid, 19000, "payments are kept");
    assert.equal(inv.balance.refundDue, 5000);
    assert.equal(inv.balance.refunded, 0);
    assert.equal(inv.balanceDue, 0);
  });

  test("confirmed order: the reservation follows the edited quantity", async () => {
    const order = await owner.post("/admin/orders", { customer: customer("9810000002"), items: [{ sku: "ED_A", qty: 4 }] });
    assert.equal(order.status, 200, JSON.stringify(order.data));
    assert.equal((await owner.post(`/admin/orders/${order.data.id}/status`, { status: "confirmed" })).status, 200);
    const issued = await owner.post(`/admin/orders/${order.data.id}/invoice`, {});
    assert.equal(issued.status, 200, JSON.stringify(issued.data));
    ids.orderId = order.data.id;
    ids.orderInv = issued.data.id;
    assert.equal((await product(ids.A)).reservedQty, 4);

    const res = await edit(owner, ids.orderInv, { expectedVersion: 0, lines: [{ lineNo: 1, qty: 2 }] });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal((await product(ids.A)).reservedQty, 2, "only the difference is released");
    const orderAfter = (await owner.get(`/admin/orders/${ids.orderId}`)).data;
    assert.equal(orderAfter.items[0].qty, 2);
    assert.equal(orderAfter.items[0].reservedQty, 2);
    assert.equal(orderAfter.totals.grandTotal, 20000);
  });

  test("an invoice with credit / debit notes cannot be edited or deleted", async () => {
    const inv = await offline("9810000003", [{ sku: "ED_A", qty: 1 }, { sku: "ED_B", qty: 1 }]);
    await pay(inv.id, 15000);
    const corr = await owner.post(`/admin/invoices/${inv.id}/corrections`, { confirm: true, requestId: rid(), reason: "Return of one product", expectedVersion: 0, lines: [{ lineNo: 2, qty: 0 }] });
    assert.equal(corr.status, 200, JSON.stringify(corr.data));
    const e = await edit(owner, inv.id, { expectedVersion: 0, lines: [{ lineNo: 1, qty: 2 }] });
    assert.equal(e.status, 409);
    assert.match(e.data.error, /credit \/ debit notes/);
    const d = await owner.del(`/admin/invoices/${inv.id}`, { reason: "Trying to delete" });
    assert.equal(d.status, 409);
  });
});

describe("deleting an invoice", () => {
  test("a reason is required", async () => {
    const res = await owner.del(`/admin/invoices/${ids.first}`, {});
    assert.equal(res.status, 400);
    assert.ok(res.data.details.fields.reason);
  });

  test("a paid offline invoice: payments voided, stock put back, copy kept", async () => {
    const inv = await offline("9810000004", [{ sku: "ED_B", qty: 3 }]);
    await pay(inv.id, 10000);
    const stockBefore = (await product(ids.B)).stockQty;
    const custBefore = (await db().collection("customers").doc(inv.customerId).get()).data();

    const res = await owner.del(`/admin/invoices/${inv.id}`, { reason: "Duplicate bill" });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal((await owner.get(`/admin/invoices/${inv.id}`)).status, 404);
    assert.equal((await product(ids.B)).stockQty, stockBefore + 3);

    const payments = await db().collection("payments").where("invoiceId", "==", inv.id).get();
    assert.deepEqual(payments.docs.map(d => d.get("status")), ["void"]);
    const copy = await db().collection("deletedInvoices").doc(inv.id).get();
    assert.ok(copy.exists);
    assert.equal(copy.get("invoice").invoiceNo, inv.invoiceNo);
    assert.equal(copy.get("payments").length, 1);
    assert.equal(copy.get("reason"), "Duplicate bill");

    const custAfter = (await db().collection("customers").doc(inv.customerId).get()).data();
    assert.equal(custAfter.totalBilled, custBefore.totalBilled - 15000);
    assert.equal(custAfter.totalPaid, custBefore.totalPaid - 10000);

    assert.equal((await owner.del(`/admin/invoices/${inv.id}`, { reason: "Again" })).status, 404, "deleted once");
  });

  test("an order invoice: the order is released and can be invoiced again", async () => {
    const res = await owner.del(`/admin/invoices/${ids.orderInv}`, { reason: "Issued by mistake" });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    const order = (await owner.get(`/admin/orders/${ids.orderId}`)).data;
    assert.equal(order.invoiceId, null);
    assert.equal(order.previousInvoice.deleted, true);
    assert.equal((await product(ids.A)).reservedQty, 2, "the order keeps its reservation");
    const again = await owner.post(`/admin/orders/${ids.orderId}/invoice`, {});
    assert.equal(again.status, 200, JSON.stringify(again.data));
  });

  test("a cancelled invoice can still be deleted", async () => {
    const inv = await offline("9810000005", [{ sku: "ED_A", qty: 1 }]);
    assert.equal((await owner.post(`/admin/invoices/${inv.id}/cancel`, { reason: "Wrong customer" })).status, 200);
    const stock = (await product(ids.A)).stockQty;
    const res = await owner.del(`/admin/invoices/${inv.id}`, { reason: "Clean up" });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal((await product(ids.A)).stockQty, stock, "cancellation already put the stock back");
  });
});
