import { test } from "node:test";
import assert from "node:assert/strict";
import { planCorrection, currentNetOf } from "../../server/corrections.js";
import { HttpError } from "../../server/http.js";
import { computeTotals, invoiceBalance, balanceFields } from "../../shared/pricing.js";
import { creditNoteDeadline } from "../../shared/constants.js";

const NO_TAX = { mode: "none", pricesIncludeTax: true, interState: false, defaultRate: null };
const GST_EXCL = { mode: "gst", pricesIncludeTax: false, interState: false, defaultRate: 18 };
const GST_IGST = { mode: "gst", pricesIncludeTax: false, interState: true, defaultRate: 18 };

const line = (lineNo, sku, qty, unitPrice, extra = {}) => ({
  lineNo, productId: `p_${sku}`, sku, name: `Product ${sku}`, unit: "pcs", qty, unitPrice, listPrice: unitPrice, gstRate: null, ...extra
});

// Invoice grand total exactly as invoices.js computes it.
const grand = (lines, tax, roundOff) => computeTotals(lines, tax, { roundOff }).grandTotal;

test("cancelling one product issues a credit note for exactly that line", () => {
  const current = [line(1, "A", 2, 25000), line(2, "B", 3, 7550)];
  const currentNet = grand(current, NO_TAX, false);
  const plan = planCorrection({ current, changes: new Map([[2, { qty: 0 }]]), tax: NO_TAX, roundOff: false, currentNet });
  assert.equal(plan.debit, null);
  assert.equal(plan.credit.lines.length, 1);
  assert.equal(plan.credit.lines[0].sku, "B");
  assert.equal(plan.credit.lines[0].total, 22650);
  assert.equal(plan.credit.lines[0].qty, 3);
  assert.match(plan.credit.lines[0].description, /Cancelled: 3 pcs/);
  assert.equal(plan.creditTotal, 22650);
  assert.equal(plan.newNet, 50000);
  assert.deepEqual(plan.changes.map(c => c.type), ["cancelled"]);
  assert.deepEqual(plan.stockDeltas.map(d => [d.sku, d.delta]), [["B", -3]]);
  // The cancelled line stays in the after-state with qty 0 (history), but not in totals.
  assert.equal(plan.after.find(l => l.lineNo === 2).qty, 0);
  assert.equal(plan.afterTotals.grandTotal, 50000);
});

test("partial quantity cancellation credits only the difference", () => {
  const current = [line(1, "A", 5, 10000)];
  const plan = planCorrection({ current, changes: new Map([[1, { qty: 3 }]]), tax: NO_TAX, currentNet: 50000 });
  assert.equal(plan.credit.lines[0].qty, 2);
  assert.equal(plan.credit.lines[0].unitPrice, 10000);
  assert.equal(plan.creditTotal, 20000);
  assert.equal(plan.newNet, 30000);
  assert.deepEqual(plan.changes[0].from, { qty: 5, unitPrice: 10000, gstRate: null });
  assert.deepEqual(plan.changes[0].to, { qty: 3, unitPrice: 10000, gstRate: null });
  assert.equal(plan.stockDeltas[0].delta, -2);
});

test("adding a product issues a debit note and a stock delta", () => {
  const current = [line(1, "A", 1, 10000)];
  const added = [{ productId: "p_N", sku: "N", name: "New", unit: "pcs", qty: 4, unitPrice: 2500, listPrice: 3000, gstRate: null }];
  const plan = planCorrection({ current, added, tax: NO_TAX, currentNet: 10000 });
  assert.equal(plan.credit, null);
  assert.equal(plan.debit.lines[0].lineNo, 2, "new lines continue the numbering");
  assert.equal(plan.debit.lines[0].total, 10000);
  assert.equal(plan.debitTotal, 10000);
  assert.equal(plan.newNet, 20000);
  assert.equal(plan.changes[0].type, "added");
  assert.deepEqual(plan.stockDeltas.map(d => [d.sku, d.delta, d.added]), [["N", 4, true]]);
});

test("a line added by an earlier correction is an ordinary line in the next one", () => {
  const first = planCorrection({
    current: [line(1, "A", 2, 10000)],
    added: [{ productId: "p_N", sku: "N", name: "New", unit: "pcs", qty: 4, unitPrice: 2500, listPrice: 2500, gstRate: null }],
    tax: NO_TAX, currentNet: 20000
  });
  assert.equal(first.after[1].added, true, "history records what was added");
  // Second correction starts from the stored after-state and only changes line 1.
  const second = planCorrection({ current: first.after, changes: new Map([[1, { qty: 1 }]]), tax: NO_TAX, currentNet: first.newNet });
  assert.deepEqual(second.changes.map(c => [c.sku, c.type]), [["A", "quantity"]]);
  assert.deepEqual(second.stockDeltas.map(d => [d.sku, d.delta]), [["A", -1]]);
  assert.equal(second.debit, null);
  assert.equal(second.creditTotal, 10000);
  assert.equal(second.after[1].added, undefined);
});

test("a price correction credits the per-unit difference with no stock change", () => {
  const current = [line(1, "A", 4, 25000)];
  const plan = planCorrection({ current, changes: new Map([[1, { unitPrice: 22500 }]]), tax: NO_TAX, currentNet: 100000 });
  assert.equal(plan.credit.lines[0].unitPrice, 2500);
  assert.equal(plan.credit.lines[0].qty, 4);
  assert.equal(plan.creditTotal, 10000);
  assert.equal(plan.stockDeltas.length, 0);
  assert.equal(plan.changes[0].type, "price");
});

test("GST: quantity reduction credits taxable value and CGST/SGST separately", () => {
  const current = [line(1, "A", 10, 10000, { gstRate: 18 })];
  const currentNet = grand(current, GST_EXCL, false);
  assert.equal(currentNet, 118000);
  const plan = planCorrection({ current, changes: new Map([[1, { qty: 7 }]]), tax: GST_EXCL, currentNet });
  const c = plan.credit.lines[0];
  assert.equal(c.taxable, 30000);
  assert.equal(c.cgst, 2700);
  assert.equal(c.sgst, 2700);
  assert.equal(c.igst, 0);
  assert.equal(c.total, 35400);
  assert.equal(plan.credit.totals.taxBreakdown[0].rate, 18);
  assert.equal(plan.newNet, 82600);
});

test("GST: a rate correction reverses the line and charges it again at the new rate", () => {
  const current = [line(1, "A", 2, 10000, { gstRate: 12 })];
  const currentNet = grand(current, GST_IGST, false); // 22400
  const plan = planCorrection({ current, changes: new Map([[1, { gstRate: 18 }]]), tax: GST_IGST, currentNet });
  assert.equal(plan.credit.lines[0].igst, 2400);
  assert.equal(plan.credit.lines[0].gstRate, 12);
  assert.equal(plan.credit.lines[0].total, 22400);
  assert.equal(plan.debit.lines[0].igst, 3600);
  assert.equal(plan.debit.lines[0].gstRate, 18);
  assert.equal(plan.debit.lines[0].total, 23600);
  assert.equal(plan.netChange, 1200);
  assert.equal(plan.newNet, 23600);
  assert.equal(plan.stockDeltas.length, 0);
});

test("GST rate cannot be changed on an invoice without GST", () => {
  assert.throws(
    () => planCorrection({ current: [line(1, "A", 1, 1000)], changes: new Map([[1, { gstRate: 18 }]]), tax: NO_TAX, currentNet: 1000 }),
    err => err instanceof HttpError && err.status === 400 && /GST is not charged/.test(Object.values(err.details.fields)[0])
  );
});

test("full cancellation credits the whole invoice, round-off included", () => {
  // Same lines as the offline-invoice integration test: ₹726.50 rounds to ₹727.
  const current = [line(1, "A", 2, 25000), line(2, "B", 3, 7550)];
  const currentNet = grand(current, NO_TAX, true);
  assert.equal(currentNet, 72700);
  const plan = planCorrection({ current, changes: new Map([[1, { qty: 0 }], [2, { qty: 0 }]]), tax: NO_TAX, roundOff: true, currentNet });
  assert.equal(plan.credit.totals.subtotal, 72650);
  assert.equal(plan.credit.totals.roundOff, 50);
  assert.equal(plan.creditTotal, 72700);
  assert.equal(plan.newNet, 0);
});

test("partial change with round-off lands on the corrected invoice total", () => {
  const current = [line(1, "A", 2, 25000), line(2, "B", 3, 7550)]; // 72650 -> 72700
  const plan = planCorrection({ current, changes: new Map([[2, { qty: 1 }]]), tax: NO_TAX, roundOff: true, currentNet: 72700 });
  // Corrected lines: 50000 + 7550 = 57550 -> rounds to 57600 (half away from zero).
  assert.equal(plan.newNet, grand([line(1, "A", 2, 25000), line(2, "B", 1, 7550)], NO_TAX, true));
  assert.equal(plan.newNet, 57600);
  assert.equal(plan.creditTotal, 15100);
});

test("one correction can need both a credit note and a debit note", () => {
  const current = [line(1, "A", 2, 10000), line(2, "B", 1, 5000)];
  const plan = planCorrection({
    current,
    changes: new Map([[1, { qty: 3 }], [2, { qty: 0 }]]),
    tax: NO_TAX, currentNet: 25000
  });
  assert.equal(plan.debitTotal, 10000);
  assert.equal(plan.creditTotal, 5000);
  assert.equal(plan.netChange, 5000);
  assert.equal(plan.newNet, 30000);
});

test("invalid corrections are refused", () => {
  const current = [line(1, "A", 2, 10000)];
  for (const change of [{ qty: -1 }, { qty: 1.5 }, { unitPrice: -5 }, { unitPrice: 10.5 }]) {
    assert.throws(() => planCorrection({ current, changes: new Map([[1, change]]), tax: NO_TAX, currentNet: 20000 }), err => err.status === 400, JSON.stringify(change));
  }
  assert.throws(() => planCorrection({ current, changes: new Map([[9, { qty: 1 }]]), tax: NO_TAX, currentNet: 20000 }), /not on this invoice/);
});

test("an unchanged line produces no note and no change", () => {
  const plan = planCorrection({ current: [line(1, "A", 2, 10000)], changes: new Map([[1, { qty: 2, unitPrice: 10000 }]]), tax: NO_TAX, currentNet: 20000 });
  assert.equal(plan.changes.length, 0);
  assert.equal(plan.credit, null);
  assert.equal(plan.debit, null);
});

/* ---------------- reconciliation ---------------- */

test("invoices without corrections reconcile exactly as before", () => {
  const unpaid = invoiceBalance({ status: "issued", totals: { grandTotal: 185000 }, amountPaid: 0 });
  assert.equal(unpaid.balanceDue, 185000);
  assert.equal(unpaid.paymentStatus, "unpaid");
  const partial = invoiceBalance({ status: "issued", totals: { grandTotal: 185000 }, amountPaid: 85000 });
  assert.equal(partial.balanceDue, 100000);
  assert.equal(partial.paymentStatus, "partial");
  const paid = invoiceBalance({ status: "issued", totals: { grandTotal: 185000 }, amountPaid: 185000 });
  assert.equal(paid.balanceDue, 0);
  assert.equal(paid.refundDue, 0);
  assert.equal(paid.paymentStatus, "paid");
  const cancelled = invoiceBalance({ status: "cancelled", totals: { grandTotal: 185000 }, amountPaid: 0 });
  assert.equal(cancelled.balanceDue, 0);
});

test("a credit note on a paid invoice creates a refund due — not a refund", () => {
  const inv = { status: "issued", totals: { grandTotal: 100000 }, amountPaid: 100000, creditTotal: 30000 };
  const b = invoiceBalance(inv);
  assert.equal(b.netTotal, 70000);
  assert.equal(b.balanceDue, 0);
  assert.equal(b.refundDue, 30000);
  assert.equal(b.refunded, 0, "no money has moved");
  assert.equal(b.refundAvailable, 30000);
  // A pending refund is not money paid back yet, but cannot be requested twice.
  const pending = invoiceBalance({ ...inv, refundPending: 30000 });
  assert.equal(pending.refundDue, 30000);
  assert.equal(pending.refundAvailable, 0);
  // Only a completed refund settles it.
  const done = invoiceBalance({ ...inv, refundedAmount: 30000 });
  assert.equal(done.refundDue, 0);
  assert.equal(done.netPaid, 70000);
  assert.equal(done.paymentStatus, "paid");
});

test("a debit note on a paid invoice creates an additional amount payable", () => {
  const b = invoiceBalance({ status: "issued", totals: { grandTotal: 100000 }, amountPaid: 100000, debitTotal: 25000 });
  assert.equal(b.netTotal, 125000);
  assert.equal(b.balanceDue, 25000);
  assert.equal(b.paymentStatus, "partial");
  assert.deepEqual(balanceFields({ status: "issued", totals: { grandTotal: 100000 }, amountPaid: 125000, debitTotal: 25000 }),
    { netTotal: 125000, balanceDue: 0, refundDue: 0, paymentStatus: "paid" });
});

test("full refund after full credit settles the invoice at zero", () => {
  const b = invoiceBalance({ status: "issued", totals: { grandTotal: 72700 }, amountPaid: 72700, creditTotal: 72700, refundedAmount: 72700 });
  assert.equal(b.netTotal, 0);
  assert.equal(b.netPaid, 0);
  assert.equal(b.balanceDue, 0);
  assert.equal(b.refundDue, 0);
  assert.equal(b.paymentStatus, "paid");
  assert.equal(currentNetOf({ totals: { grandTotal: 72700 }, creditTotal: 72700 }), 0);
});

test("credit-note GST deadline is 30 November after the invoice's financial year", () => {
  const d = creditNoteDeadline("2026-27");
  assert.equal(d.toISOString(), "2027-11-30T18:29:59.999Z");
  assert.equal(creditNoteDeadline("bad"), null);
});
