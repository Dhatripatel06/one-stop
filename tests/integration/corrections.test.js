/* Post-payment invoice corrections, refunds and stock returns against the
   Firebase emulators. Run: npm run test:integration */

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { clearFirestore, client, createUser, customer, db, startServer } from "./helpers.js";

let server, owner, staff, anon;
const ids = {};
let n = 0;
const rid = () => `corr-test-${Date.now()}-${++n}-abcdefgh`;

before(async () => {
  await clearFirestore();
  server = await startServer();
  const [ownerToken, staffToken] = await Promise.all([
    createUser("it-owner", "it-owner@oss.test"),
    createUser("it-staff", "it-staff@oss.test", "staff")
  ]);
  owner = client(server.base, ownerToken);
  staff = client(server.base, staffToken);
  anon = client(server.base);

  const make = async (sku, price, stock) => {
    const res = await owner.post("/admin/products", { sku, name: `Item ${sku}`, newCategoryName: "Correction Tests", categoryId: "correction-tests", price });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    if (stock !== undefined) {
      const s = await owner.post(`/admin/products/${res.data.id}/stock`, { type: "initial", qty: stock, reason: "Opening count" });
      assert.equal(s.status, 200, JSON.stringify(s.data));
    }
    return res.data.id;
  };
  ids.A = await make("CR_A", 10000, 50);
  ids.B = await make("CR_B", 5000, 20);
  ids.C = await make("CR_C", 2000);
});

after(async () => {
  await server?.close();
});

const product = async id => (await db().collection("products").doc(id).get()).data();
const getInv = async id => (await owner.get(`/admin/invoices/${id}`)).data;
const pay = async (id, amount, who = owner) => {
  const res = await who.post(`/admin/invoices/${id}/payments`, { amount, method: "upi", reference: `UPI-${amount}` });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  return res.data;
};
const correct = (who, id, body) => who.post(`/admin/invoices/${id}/corrections`, { confirm: true, requestId: rid(), reason: "Customer changed the order", ...body });

async function paidOrderInvoice(phone, items, { dispatch = false } = {}) {
  const order = await owner.post("/admin/orders", { customer: customer(phone), items });
  assert.equal(order.status, 200, JSON.stringify(order.data));
  assert.equal((await owner.post(`/admin/orders/${order.data.id}/status`, { status: "confirmed" })).status, 200);
  if (dispatch) assert.equal((await owner.post(`/admin/orders/${order.data.id}/status`, { status: "dispatched" })).status, 200);
  const inv = await owner.post(`/admin/orders/${order.data.id}/invoice`, {});
  assert.equal(inv.status, 200, JSON.stringify(inv.data));
  await pay(inv.data.id, inv.data.totals.grandTotal);
  return { orderId: order.data.id, invoice: await getInv(inv.data.id) };
}

describe("corrections: access and preconditions", () => {
  test("offline invoice is issued and paid in full", async () => {
    const res = await owner.post("/admin/offline-invoices", {
      requestId: rid(), customer: { name: "Counter Buyer", phone: "9800000001" },
      items: [{ sku: "CR_A", qty: 2 }, { sku: "CR_B", qty: 3 }]
    });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.totals.grandTotal, 35000);
    ids.off = res.data.id;
    ids.offOriginal = res.data;
    assert.equal((await product(ids.A)).stockQty, 48);
    assert.equal((await product(ids.B)).stockQty, 17);
  });

  test("unpaid invoices cannot be corrected (cancel and re-issue instead)", async () => {
    const res = await correct(owner, ids.off, { expectedVersion: 0, lines: [{ lineNo: 2, qty: 0 }] });
    assert.equal(res.status, 409);
    assert.match(res.data.error, /No payment is recorded/);
    await pay(ids.off, 35000, staff);
  });

  test("only the owner can correct or refund; staff and anonymous users are refused", async () => {
    const body = { confirm: true, requestId: rid(), reason: "Attempt by staff", expectedVersion: 0, lines: [{ lineNo: 2, qty: 0 }] };
    assert.equal((await anon.post(`/admin/invoices/${ids.off}/corrections`, body)).status, 401);
    assert.equal((await staff.post(`/admin/invoices/${ids.off}/corrections`, body)).status, 403);
    assert.equal((await staff.post(`/admin/invoices/${ids.off}/corrections/preview`, body)).status, 403);
    assert.equal((await staff.post(`/admin/invoices/${ids.off}/refunds`, { amount: 100, reason: "x y z", requestId: rid() })).status, 403);
    const inv = await getInv(ids.off);
    assert.equal(inv.corrections.length, 0, "nothing was written");
  });

  test("a reason and explicit confirmation are required", async () => {
    const noReason = await owner.post(`/admin/invoices/${ids.off}/corrections`, { confirm: true, requestId: rid(), expectedVersion: 0, lines: [{ lineNo: 2, qty: 0 }] });
    assert.equal(noReason.status, 400);
    assert.ok(noReason.data.details.fields.reason);
    const noConfirm = await owner.post(`/admin/invoices/${ids.off}/corrections`, { reason: "Valid reason", requestId: rid(), expectedVersion: 0, lines: [{ lineNo: 2, qty: 0 }] });
    assert.equal(noConfirm.status, 400);
    assert.ok(noConfirm.data.details.fields.confirm);
  });

  test("GSTIN and place of supply cannot be changed by a correction", async () => {
    const res = await correct(owner, ids.off, { expectedVersion: 0, customer: { gstin: "24AAACB1234C1Z5" } });
    assert.equal(res.status, 400);
    assert.ok(res.data.details.fields["customer.gstin"]);
  });
});

describe("cancelling a product on a paid offline invoice", () => {
  test("preview shows the reconciliation without writing anything", async () => {
    const res = await owner.post(`/admin/invoices/${ids.off}/corrections/preview`, { lines: [{ lineNo: 2, qty: 0 }] });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.reconciliation.originalTotal, 35000);
    assert.equal(res.data.reconciliation.creditNoteTotal, 15000);
    assert.equal(res.data.reconciliation.correctedTotal, 20000);
    assert.equal(res.data.reconciliation.amountPaid, 35000);
    assert.equal(res.data.reconciliation.refundDue, 15000);
    assert.equal(res.data.reconciliation.additionalPayable, 0);
    assert.deepEqual(res.data.stock.map(s => [s.sku, s.action, s.qty]), [["CR_B", "await_return", 3]]);
    assert.equal((await db().collection("adjustmentNotes").count().get()).data().count, 0);
  });

  test("the correction issues a credit note and preserves the original invoice", async () => {
    const requestId = rid();
    const body = { confirm: true, requestId, reason: "Customer returned the lunch boxes", expectedVersion: 0, lines: [{ lineNo: 2, qty: 0 }] };
    const res = await owner.post(`/admin/invoices/${ids.off}/corrections`, body);
    assert.equal(res.status, 200, JSON.stringify(res.data));
    const { invoice, correction } = res.data;

    // Original invoice: lines, totals, GST snapshot and payments untouched.
    assert.deepEqual(invoice.lines, ids.offOriginal.lines);
    assert.deepEqual(invoice.totals, ids.offOriginal.totals);
    assert.deepEqual(invoice.taxSnapshot, ids.offOriginal.taxSnapshot);
    assert.equal(invoice.invoiceNo, ids.offOriginal.invoiceNo);
    assert.equal(invoice.status, "issued");
    assert.equal(invoice.amountPaid, 35000);
    assert.equal(invoice.payments.length, 1);

    // Linked credit note with its own number.
    assert.match(correction.creditNote.noteNo, /^CN\/\d{4}-\d{2}\/0001$/);
    assert.equal(correction.creditNote.amount, 15000);
    assert.equal(correction.debitNote, null);
    assert.equal(invoice.adjustmentNotes.length, 1);
    const note = invoice.adjustmentNotes[0];
    assert.equal(note.invoiceId, ids.off);
    assert.equal(note.invoiceNo, invoice.invoiceNo);
    assert.equal(note.documentTitle, "Credit Note");
    assert.equal(note.signedTotal, -15000);
    assert.equal(note.lines[0].sku, "CR_B");

    // Reconciliation: owed back, but not refunded.
    assert.equal(invoice.netTotal, 20000);
    assert.equal(invoice.balanceDue, 0);
    assert.equal(invoice.refundDue, 15000);
    assert.equal(invoice.balance.refunded, 0);
    assert.equal(invoice.correctionVersion, 1);

    // History: who, when, why, before and after.
    assert.equal(correction.createdBy.email, "it-owner@oss.test");
    assert.equal(correction.reason, "Customer returned the lunch boxes");
    assert.equal(correction.before.lines.find(l => l.sku === "CR_B").qty, 3);
    assert.equal(correction.after.lines.find(l => l.sku === "CR_B").qty, 0);
    assert.ok(correction.createdAt);

    // Goods were handed over: no automatic restock, a return is awaited.
    assert.equal((await product(ids.B)).stockQty, 17);
    assert.equal(invoice.stockReturns.length, 1);
    assert.equal(invoice.stockReturns[0].status, "awaiting");
    assert.equal(invoice.stockReturns[0].qty, 3);
    ids.offReturn = invoice.stockReturns[0].id;

    const audit = await db().collection("auditLog").where("action", "==", "invoice.correct").get();
    assert.equal(audit.size, 1);
    assert.equal(audit.docs[0].get("details").creditNote, correction.creditNote.noteNo);

    // Repeating the same submit returns the same correction; nothing is duplicated.
    const again = await owner.post(`/admin/invoices/${ids.off}/corrections`, body);
    assert.equal(again.status, 200);
    assert.equal(again.data.correction.id, correction.id);
    assert.equal((await db().collection("adjustmentNotes").count().get()).data().count, 1);
    assert.equal((await db().collection("stockReturns").count().get()).data().count, 1);
  });

  test("a correction based on a stale version is refused", async () => {
    const res = await correct(owner, ids.off, { expectedVersion: 0, lines: [{ lineNo: 1, qty: 1 }] });
    assert.equal(res.status, 409);
    assert.match(res.data.error, /corrected by someone else/);
  });

  test("a corrected invoice cannot be cancelled", async () => {
    const res = await owner.post(`/admin/invoices/${ids.off}/cancel`, { reason: "Try to cancel" });
    assert.equal(res.status, 409);
  });

  test("the credit note and the adjusted invoice render as PDFs", async () => {
    const inv = await getInv(ids.off);
    const pdf = await staff.get(`/admin/notes/${inv.adjustmentNotes[0].id}/pdf`);
    assert.equal(pdf.status, 200);
    assert.equal(pdf.data.subarray(0, 5).toString(), "%PDF-");
    const invPdf = await owner.get(`/admin/invoices/${ids.off}/pdf`);
    assert.equal(invPdf.status, 200);
    assert.equal(invPdf.data.subarray(0, 5).toString(), "%PDF-");
  });
});

describe("refunds", () => {
  test("refunds cannot exceed what is owed back", async () => {
    const res = await owner.post(`/admin/invoices/${ids.off}/refunds`, { amount: 15001, reason: "Too much", requestId: rid() });
    assert.equal(res.status, 400);
  });

  test("partial refund: pending until the owner records it as paid", async () => {
    const created = await owner.post(`/admin/invoices/${ids.off}/refunds`, { amount: 5000, reason: "Part refund by UPI", requestId: rid() });
    assert.equal(created.status, 200, JSON.stringify(created.data));
    let inv = created.data;
    const refund = inv.refunds[0];
    assert.equal(refund.status, "pending");
    assert.equal(inv.balance.refundDue, 15000, "pending is not refunded");
    assert.equal(inv.balance.refundAvailable, 10000);
    ids.refund1 = refund.id;

    // Completing needs a confirmation, a date and (for UPI) a reference.
    const noConfirm = await owner.post(`/admin/refunds/${refund.id}/complete`, { method: "upi", reference: "R1", date: "2026-12-01" });
    assert.equal(noConfirm.status, 400);
    const noRef = await owner.post(`/admin/refunds/${refund.id}/complete`, { method: "upi", date: "2026-12-01", confirmProcessed: true });
    assert.equal(noRef.status, 400);
    assert.equal((await staff.post(`/admin/refunds/${refund.id}/complete`, { method: "cash", date: "2026-12-01", confirmProcessed: true })).status, 403);

    const done = await owner.post(`/admin/refunds/${refund.id}/complete`, { method: "upi", reference: "UPIREF-1", date: "2026-12-01", confirmProcessed: true });
    assert.equal(done.status, 200, JSON.stringify(done.data));
    inv = done.data;
    assert.equal(inv.refunds[0].status, "completed");
    assert.equal(inv.refundedAmount, 5000);
    assert.equal(inv.refundDue, 10000);
    const cust = await owner.get("/admin/customers/c_919800000001");
    assert.equal(cust.data.customer.totalPaid, 30000);
    assert.equal(cust.data.customer.totalBilled, 20000);
  });

  test("a refund cannot be completed twice", async () => {
    const again = await owner.post(`/admin/refunds/${ids.refund1}/complete`, { method: "upi", reference: "UPIREF-1", date: "2026-12-01", confirmProcessed: true });
    assert.equal(again.status, 409);
    assert.equal((await getInv(ids.off)).refundedAmount, 5000);
  });

  test("duplicate refund requests are prevented (same request and concurrent requests)", async () => {
    const requestId = rid();
    const body = { amount: 10000, reason: "Balance refund", requestId };
    const [a, b] = await Promise.all([owner.post(`/admin/invoices/${ids.off}/refunds`, body), owner.post(`/admin/invoices/${ids.off}/refunds`, body)]);
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    let inv = await getInv(ids.off);
    assert.equal(inv.refunds.filter(r => r.status === "pending").length, 1, "same request ID creates one refund");
    assert.equal(inv.refundPending, 10000);

    // Different request IDs: nothing more is available.
    const extra = await owner.post(`/admin/invoices/${ids.off}/refunds`, { amount: 1, reason: "Extra", requestId: rid() });
    assert.equal(extra.status, 400);

    // A pending refund blocks voiding payments.
    const pmt = inv.payments[0];
    const voidRes = await owner.post(`/admin/payments/${pmt.id}/void`, { reason: "Test void" });
    assert.equal(voidRes.status, 409);

    const pending = inv.refunds.find(r => r.status === "pending");
    const done = await owner.post(`/admin/refunds/${pending.id}/complete`, { method: "cash", date: "2026-12-02", confirmProcessed: true });
    assert.equal(done.status, 200, JSON.stringify(done.data));
    inv = done.data;
    assert.equal(inv.refundedAmount, 15000);
    assert.equal(inv.refundDue, 0);
    assert.equal(inv.balanceDue, 0);
    assert.equal(inv.paymentStatus, "paid");
  });

  test("concurrent refunds with different request IDs cannot over-refund", async () => {
    // New paid invoice with ₹100 owed back after a correction.
    const res = await owner.post("/admin/offline-invoices", { requestId: rid(), customer: { name: "Race Buyer" }, items: [{ sku: "CR_C", qty: 5 }] });
    await pay(res.data.id, 10000);
    const c = await correct(owner, res.data.id, { expectedVersion: 0, lines: [{ lineNo: 1, qty: 0 }] });
    assert.equal(c.status, 200, JSON.stringify(c.data));
    assert.equal(c.data.invoice.refundDue, 10000);
    const results = await Promise.all([1, 2, 3].map(() => owner.post(`/admin/invoices/${res.data.id}/refunds`, { amount: 10000, reason: "Race", requestId: rid() })));
    assert.deepEqual(results.map(r => r.status).sort(), [200, 400, 400]);
    const inv = await getInv(res.data.id);
    assert.equal(inv.refunds.length, 1);
    // A cancelled refund frees the amount again; a cancelled one cannot be completed.
    const cancel = await owner.post(`/admin/refunds/${inv.refunds[0].id}/cancel`, { reason: "Store credit" });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.data.refundPending, 0);
    assert.equal((await owner.post(`/admin/refunds/${inv.refunds[0].id}/complete`, { method: "cash", date: "2026-12-02", confirmProcessed: true })).status, 409);
  });
});

describe("stock returns are separate from refunds", () => {
  test("staff can receive returned goods once; sellable goods are restocked", async () => {
    const res = await staff.post(`/admin/stock-returns/${ids.offReturn}/receive`, { outcome: "restocked" });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal((await product(ids.B)).stockQty, 20, "3 returned units back in stock");
    const again = await staff.post(`/admin/stock-returns/${ids.offReturn}/receive`, { outcome: "restocked" });
    assert.equal(again.status, 409);
    assert.equal((await product(ids.B)).stockQty, 20, "restocked exactly once");
    const moves = await db().collection("inventoryMovements").where("type", "==", "return_restock").get();
    assert.equal(moves.size, 1);
  });

  test("damaged returns are recorded without becoming sellable stock", async () => {
    const res = await owner.post("/admin/offline-invoices", { requestId: rid(), customer: { name: "Damage Buyer" }, items: [{ sku: "CR_A", qty: 2 }] });
    await pay(res.data.id, 20000);
    const before = (await product(ids.A)).stockQty;
    const c = await correct(owner, res.data.id, { expectedVersion: 0, lines: [{ lineNo: 1, qty: 1 }] });
    assert.equal(c.status, 200, JSON.stringify(c.data));
    const ret = c.data.invoice.stockReturns[0];
    assert.equal((await staff.post(`/admin/stock-returns/${ret.id}/receive`, { outcome: "damaged" })).status, 400, "a note is required");
    const done = await staff.post(`/admin/stock-returns/${ret.id}/receive`, { outcome: "damaged", note: "Cracked lid" });
    assert.equal(done.status, 200);
    assert.equal((await product(ids.A)).stockQty, before, "damaged goods are not sellable");
  });
});

describe("paid order invoices", () => {
  test("reserved order: quantity change and added product adjust only the stock difference", async () => {
    const startA = await product(ids.A);
    const startB = await product(ids.B);
    const { orderId, invoice } = await paidOrderInvoice("9800000002", [{ sku: "CR_A", qty: 5 }]);
    assert.equal(invoice.totals.grandTotal, 50000);
    assert.equal((await product(ids.A)).reservedQty, startA.reservedQty + 5);

    const res = await correct(owner, invoice.id, {
      expectedVersion: 0,
      lines: [{ lineNo: 1, qty: 3 }],
      add: [{ sku: "CR_B", qty: 2 }]
    });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    const { invoice: inv, correction } = res.data;
    assert.equal(correction.creditNote.amount, 20000);
    assert.equal(correction.debitNote.amount, 10000);
    assert.match(correction.debitNote.noteNo, /^DN\/\d{4}-\d{2}\/0001$/);
    assert.equal(inv.netTotal, 40000);
    assert.equal(inv.refundDue, 10000);

    let a = await product(ids.A);
    let b = await product(ids.B);
    assert.equal(a.reservedQty, startA.reservedQty + 3, "2 released");
    assert.equal(b.reservedQty, startB.reservedQty + 2, "2 reserved");
    assert.equal(a.stockQty, startA.stockQty, "nothing deducted before dispatch");

    const order = (await owner.get(`/admin/orders/${orderId}`)).data;
    assert.equal(order.items.find(i => i.sku === "CR_A").qty, 3);
    assert.equal(order.items.find(i => i.sku === "CR_B").qty, 2);
    assert.equal(order.totals.grandTotal, 40000);
    assert.equal(order.invoiceNetTotal, 40000);

    // A second correction treats the product added by the first as an ordinary line.
    const second = await correct(owner, invoice.id, { expectedVersion: 1, lines: [{ lineNo: 2, qty: 3 }] });
    assert.equal(second.status, 200, JSON.stringify(second.data));
    assert.equal(second.data.correction.debitNote.amount, 5000);
    assert.deepEqual(second.data.correction.changes.map(c => [c.sku, c.type]), [["CR_B", "quantity"]]);
    assert.equal((await product(ids.B)).reservedQty, startB.reservedQty + 3, "only the extra 1 reserved");
    assert.equal(second.data.invoice.netTotal, 45000);
    assert.equal(second.data.invoice.refundDue, 5000);

    // Dispatch deducts the corrected quantities exactly once.
    assert.equal((await owner.post(`/admin/orders/${orderId}/status`, { status: "dispatched" })).status, 200);
    a = await product(ids.A);
    b = await product(ids.B);
    assert.equal(a.stockQty, startA.stockQty - 3);
    assert.equal(b.stockQty, startB.stockQty - 3);
    assert.equal(a.reservedQty, startA.reservedQty);
    assert.equal(b.reservedQty, startB.reservedQty);
  });

  test("dispatched order: added quantity is deducted now and collected as an additional payment", async () => {
    const { invoice } = await paidOrderInvoice("9800000003", [{ sku: "CR_A", qty: 2 }], { dispatch: true });
    const before = await product(ids.A);
    const res = await correct(owner, invoice.id, { expectedVersion: 0, lines: [{ lineNo: 1, qty: 4 }] });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    const inv = res.data.invoice;
    assert.equal(res.data.correction.debitNote.amount, 20000);
    assert.equal(inv.balanceDue, 20000);
    assert.equal(inv.paymentStatus, "partial");
    assert.equal((await product(ids.A)).stockQty, before.stockQty - 2);

    assert.equal((await owner.post(`/admin/invoices/${invoice.id}/payments`, { amount: 20001, method: "upi" })).status, 400, "no overpayment");
    const paid = await pay(invoice.id, 20000, staff);
    assert.equal(paid.balanceDue, 0);
    assert.equal(paid.paymentStatus, "paid");
    assert.equal(paid.balance.refundDue, 0);
  });

  test("full refund: every product cancelled on a paid order invoice", async () => {
    const { invoice } = await paidOrderInvoice("9800000004", [{ sku: "CR_C", qty: 3 }], { dispatch: true });
    const res = await correct(owner, invoice.id, { expectedVersion: 0, lines: [{ lineNo: 1, qty: 0 }], reason: "Whole order returned" });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.invoice.netTotal, 0);
    assert.equal(res.data.invoice.refundDue, 6000);
    const r = await owner.post(`/admin/invoices/${invoice.id}/refunds`, { amount: 6000, reason: "Full refund", requestId: rid() });
    const done = await owner.post(`/admin/refunds/${r.data.refunds[0].id}/complete`, { method: "bank_transfer", reference: "NEFT-9", date: "2026-12-03", confirmProcessed: true });
    assert.equal(done.status, 200, JSON.stringify(done.data));
    assert.equal(done.data.balance.netPaid, 0);
    assert.equal(done.data.balance.refundDue, 0);
    assert.equal(done.data.balance.balanceDue, 0);
  });

  test("concurrent corrections: only one succeeds", async () => {
    const { invoice } = await paidOrderInvoice("9800000005", [{ sku: "CR_A", qty: 4 }]);
    const results = await Promise.all([
      correct(owner, invoice.id, { expectedVersion: 0, lines: [{ lineNo: 1, qty: 3 }] }),
      correct(owner, invoice.id, { expectedVersion: 0, lines: [{ lineNo: 1, qty: 2 }] })
    ]);
    assert.deepEqual(results.map(r => r.status).sort(), [200, 409], JSON.stringify(results.map(r => r.data.error || "ok")));
    const inv = await getInv(invoice.id);
    assert.equal(inv.corrections.length, 1);
    assert.equal(inv.adjustmentNotes.length, 1);
    const winner = results.find(r => r.status === 200).data.correction;
    const expectedQty = winner.after.lines[0].qty;
    const order = (await owner.get(`/admin/orders/${inv.orderId}`)).data;
    assert.equal(order.items[0].reservedQty, expectedQty, "stock follows the winning correction only");
  });

  test("price and discount correction; customer details amended on the note, not the invoice", async () => {
    const { invoice } = await paidOrderInvoice("9800000006", [{ sku: "CR_B", qty: 4 }]);
    const res = await correct(owner, invoice.id, {
      expectedVersion: 0,
      lines: [{ lineNo: 1, unitPrice: 4000 }],
      customer: { name: "Corrected Name", billingAddress: "5 New Road" }
    });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    const { invoice: inv, correction } = res.data;
    assert.equal(correction.creditNote.amount, 4000);
    assert.deepEqual(correction.customerChanges.name, { from: "Test Buyer", to: "Corrected Name" });
    assert.equal(inv.customer.name, "Test Buyer", "issued invoice keeps the original customer");
    assert.equal(inv.adjustmentNotes[0].customer.name, "Corrected Name");
    assert.equal(inv.adjustmentNotes[0].lines[0].unitPrice, 1000, "per-unit difference");
  });
});

describe("GST corrections", () => {
  test("rate correction issues a reversing credit note and a new debit note", async () => {
    const set = await owner.put("/admin/settings", { businessName: "ONE STOP SOLUTION (OSS)", invoicePrefix: "OSS", taxMode: "gst", gstin: "24AAACB1234C1Z5", stateCode: "24", defaultGstRate: 18, pricesIncludeTax: false, roundOff: false, minOrderValue: 50000 });
    assert.equal(set.status, 200, JSON.stringify(set.data));
    const order = await owner.post("/admin/orders", { customer: customer("9800000007", { stateCode: "24" }), items: [{ sku: "CR_A", qty: 2, gstRate: 12 }] });
    await owner.post(`/admin/orders/${order.data.id}/status`, { status: "confirmed" });
    const issued = await owner.post(`/admin/orders/${order.data.id}/invoice`, {});
    assert.equal(issued.status, 200, JSON.stringify(issued.data));
    assert.equal(issued.data.totals.cgst, 1200);
    assert.equal(issued.data.totals.grandTotal, 22400);
    await pay(issued.data.id, 22400);

    const res = await correct(owner, issued.data.id, { expectedVersion: 0, lines: [{ lineNo: 1, gstRate: 18 }], reason: "Wrong GST rate applied" });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    const notes = res.data.invoice.adjustmentNotes;
    const cn = notes.find(x => x.noteType === "credit");
    const dn = notes.find(x => x.noteType === "debit");
    assert.equal(cn.totals.taxable, 20000);
    assert.equal(cn.totals.cgst, 1200);
    assert.equal(cn.totals.sgst, 1200);
    assert.equal(cn.lines[0].gstRate, 12);
    assert.equal(dn.totals.cgst, 1800);
    assert.equal(dn.totals.sgst, 1800);
    assert.equal(dn.lines[0].gstRate, 18);
    assert.equal(res.data.invoice.netTotal, 23600);
    assert.equal(res.data.invoice.balanceDue, 1200);
    assert.equal(res.data.invoice.totals.cgst, 1200, "original GST preserved");
    const pdf = await owner.get(`/admin/notes/${dn.id}/pdf`);
    assert.equal(pdf.status, 200);
    await owner.put("/admin/settings", { businessName: "ONE STOP SOLUTION (OSS)", invoicePrefix: "OSS", taxMode: "none", minOrderValue: 50000 });
  });
});

describe("reporting", () => {
  test("dashboard sales are net of credit and debit notes", async () => {
    const res = await owner.get("/admin/dashboard");
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.ok(res.data.sales.adjustments < 0, "credit notes reduce sales");
    const issued = await db().collection("invoices").where("status", "==", "issued").get();
    const gross = issued.docs.reduce((acc, d) => acc + d.get("totals").grandTotal, 0);
    const notes = await db().collection("adjustmentNotes").get();
    const adj = notes.docs.reduce((acc, d) => acc + d.get("signedTotal"), 0);
    assert.equal(res.data.sales.total, gross + adj);
  });
});
