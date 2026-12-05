/* Paid-invoice corrections: credit / debit notes, refunds, stock returns.
   Used by the invoice detail page and the order detail page. Every figure
   shown here comes from the server (preview + saved records); the browser
   only collects what the owner wants to change. */

import { api } from "../api.js";
import {
  confirmDialog, date, downloadBlob, esc, field, fromRupeesInput, money, openModal, selectField, setBusy,
  showFormErrors, toRupeesInput, toast, toastError
} from "../ui.js";
import { GST_RATES, stateName } from "../../shared/pricing.js";
import { PAYMENT_METHODS, REFUND_STATUSES, STOCK_RETURN_STATUSES, invoiceDate } from "../../shared/constants.js";

function requestId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

const isOwner = ctx => ctx.admin?.role === "owner";
export const canCorrect = inv => inv?.status === "issued" && ((inv.amountPaid || 0) > 0 || (inv.correctionVersion || 0) > 0);

const REFUND_COLORS = { pending: "amber", completed: "green", cancelled: "" };
const RETURN_COLORS = { awaiting: "amber", restocked: "green", damaged: "red", not_returned: "" };
const CHANGE_LABELS = { added: "Added", cancelled: "Cancelled", reinstated: "Reinstated", quantity: "Quantity", price: "Price", gst: "GST rate" };
const changeLabel = type => type.split("+").map(t => CHANGE_LABELS[t] || t).join(" + ");

/* =========================================================
   RECONCILIATION SUMMARY
========================================================= */

export function reconciliationHtml(b, { compact = false } = {}) {
  const adjusted = b.creditTotal || b.debitTotal;
  return `
    <dl class="totals">
      <div><dt>Original invoice amount</dt><dd>${money(b.originalTotal)}</dd></div>
      ${b.creditTotal ? `<div><dt>Credit notes</dt><dd>-${money(b.creditTotal)}</dd></div>` : ""}
      ${b.debitTotal ? `<div><dt>Debit notes</dt><dd>+${money(b.debitTotal)}</dd></div>` : ""}
      ${adjusted ? `<div class="grand"><dt>Corrected total</dt><dd>${money(b.netTotal)}</dd></div>` : ""}
      <div><dt>Amount paid</dt><dd>${money(b.amountPaid)}</dd></div>
      ${b.refunded ? `<div><dt>Refunded</dt><dd>-${money(b.refunded)}</dd></div>` : ""}
      ${b.refundPending && !compact ? `<div><dt>Refund awaiting payment</dt><dd>${money(b.refundPending)}</dd></div>` : ""}
      <div class="${adjusted ? "" : "grand"}"><dt><strong>Balance due</strong></dt><dd><strong>${money(b.balanceDue)}</strong></dd></div>
      ${b.refundDue ? `<div><dt><strong>Refund due to customer</strong></dt><dd><strong style="color:var(--danger)">${money(b.refundDue)}</strong></dd></div>` : ""}
    </dl>`;
}

/* =========================================================
   NOTE DOCUMENT (screen)
========================================================= */

export function noteHtml(note) {
  const gst = note.taxSnapshot?.mode === "gst";
  const t = note.totals || {};
  const c = note.customer || {};
  return `
    <article class="invoice-sheet">
      <div class="inv-top"></div>
      <div class="inv-head">
        <div class="inv-seller"><div><h2>${esc(note.seller?.businessName)}</h2>${note.seller?.gstin ? `<p>GSTIN: ${esc(note.seller.gstin)}</p>` : ""}</div></div>
        <div class="inv-title">
          <h1 style="${note.noteType === "credit" ? "color:var(--danger)" : ""}">${esc(note.documentTitle)}</h1>
          <dl><dt>Note No.</dt><dd>${esc(note.noteNo)}</dd><dt>Note date</dt><dd>${invoiceDate(note.issuedAt)}</dd>
            <dt>Against invoice</dt><dd>${esc(note.invoiceNo)}</dd><dt>Invoice date</dt><dd>${invoiceDate(note.invoiceDate)}</dd></dl>
        </div>
      </div>
      <div class="inv-parties">
        <div><h3>Customer</h3><p><strong>${esc(c.name)}</strong></p>${c.business ? `<p>${esc(c.business)}</p>` : ""}${c.billingAddress ? `<p style="white-space:pre-line">${esc(c.billingAddress)}</p>` : ""}${c.gstin ? `<p>GSTIN: ${esc(c.gstin)}</p>` : ""}${note.placeOfSupply ? `<p>Place of supply: ${esc(stateName(note.placeOfSupply))} (${esc(note.placeOfSupply)})</p>` : ""}</div>
        <div><h3>Reason</h3><p style="white-space:pre-line">${esc(note.reason)}</p></div>
      </div>
      <table class="inv-table">
        <thead><tr><th>#</th><th>Particulars / change</th><th>Qnt</th>${gst ? "<th>Taxable</th><th>GST</th><th>Tax</th>" : ""}<th>Amount</th></tr></thead>
        <tbody>${note.lines.map((l, i) => `<tr><td>${i + 1}</td><td><strong>${esc(l.name)}</strong><div class="sub">${esc(l.sku)} · ${esc(l.description)}</div></td><td>${l.qty} ${esc(l.unit || "")}</td>${gst ? `<td>${money(l.taxable)}</td><td>${l.gstRate ?? 0}%</td><td>${money(l.taxAmount)}</td>` : ""}<td><strong>${money(l.total)}</strong></td></tr>`).join("")}</tbody>
      </table>
      <div class="inv-bottom"><div></div>
        <dl class="totals">
          ${gst ? `<div><dt>Taxable value</dt><dd>${money(t.taxable)}</dd></div>${t.cgst ? `<div><dt>CGST</dt><dd>${money(t.cgst)}</dd></div>` : ""}${t.sgst ? `<div><dt>SGST</dt><dd>${money(t.sgst)}</dd></div>` : ""}${t.igst ? `<div><dt>IGST</dt><dd>${money(t.igst)}</dd></div>` : ""}` : ""}
          ${t.roundOff ? `<div><dt>Round off</dt><dd>${t.roundOff > 0 ? "+" : "-"}${money(Math.abs(t.roundOff))}</dd></div>` : ""}
          <div class="grand"><dt>${note.noteType === "credit" ? "Total credit" : "Total debit"}</dt><dd>${money(t.grandTotal)}</dd></div>
        </dl>
      </div>
      <p class="small muted">${note.noteType === "credit" ? `This credit note reduces the value of invoice ${esc(note.invoiceNo)}. It does not by itself mean that money has been refunded.` : `This debit note increases the value of invoice ${esc(note.invoiceNo)}.`}</p>
    </article>`;
}

export async function openNote(noteId) {
  let note;
  try { note = await api.get(`/admin/notes/${encodeURIComponent(noteId)}`); } catch (error) { return toastError(error); }
  const modal = openModal({
    title: `${note.documentTitle} ${note.noteNo}`,
    size: "wide",
    body: noteHtml(note),
    foot: '<button class="btn btn-outline" type="button" data-close>Close</button><button class="btn btn-primary" type="button" id="note-pdf">Download PDF</button>'
  });
  modal.$("#note-pdf").addEventListener("click", async e => {
    setBusy(e.currentTarget, true);
    try { downloadBlob(await api.blob(`/admin/notes/${encodeURIComponent(note.id)}/pdf`), `${note.noteNo.replace(/[^A-Za-z0-9-]+/g, "-")}.pdf`); }
    catch (error) { toastError(error); }
    setBusy(e.currentTarget, false);
  });
}

/* =========================================================
   SIDEBAR PANELS (invoice detail)
========================================================= */

export function correctionPanels(inv, ctx) {
  if (!canCorrect(inv) && !(inv.corrections || []).length && !(inv.refunds || []).length) return "";
  const b = inv.balance;
  const owner = isOwner(ctx);
  const refundsList = inv.refunds || [];
  const returns = inv.stockReturns || [];
  const history = [...(inv.corrections || [])].reverse();
  const notesById = new Map((inv.adjustmentNotes || []).map(n => [n.id, n]));

  return `
    <section class="card card-pad" id="corrections-card">
      <h2>Corrections & adjustments</h2>
      ${reconciliationHtml(b)}
      ${canCorrect(inv) ? (owner
        ? `<button class="btn btn-primary btn-block" style="margin-top:14px" type="button" id="correct-btn">Make correction</button>
           <p class="muted small" style="margin:8px 0 0">Add or cancel products, change quantities, prices, discounts or GST rates with a linked credit or debit note. The invoice itself stays as issued (use Edit invoice to change it directly).</p>`
        : '<p class="muted small" style="margin:12px 0 0">Only the owner can correct a paid invoice.</p>') : ""}
    </section>

    ${refundsList.length || b.refundDue ? `
    <section class="card card-pad" id="refunds-card">
      <h2>Refund status</h2>
      ${b.refundDue ? `<p class="notice warn" style="margin:0 0 10px">${money(b.refundDue)} is owed back to the customer${b.refundPending ? ` (${money(b.refundPending)} recorded as awaiting payment)` : ""}. It is not marked as refunded until you record the payment.</p>` : ""}
      ${refundsList.length ? `<ul class="timeline" style="margin-bottom:12px">${refundsList.map(r => `<li><span>
        <strong>${money(r.amount)}</strong> <span class="badge ${REFUND_COLORS[r.status] || ""}">${esc(REFUND_STATUSES[r.status] || r.status)}</span><br>
        <span class="muted small">${esc(r.reason)} · requested ${date(r.requestedAt, true)} by ${esc(r.requestedBy?.email || "")}</span>
        ${r.status === "completed" ? `<br><span class="muted small">Paid ${esc(invoiceDate(r.date))} · ${esc(PAYMENT_METHODS[r.method] || r.method)}${r.reference ? ` · Ref ${esc(r.reference)}` : ""} · recorded by ${esc(r.completedBy?.email || "")}</span>` : ""}
        ${r.status === "cancelled" ? `<br><span class="muted small">Cancelled: ${esc(r.cancelReason || "")}</span>` : ""}
        ${r.status === "pending" && owner ? `<br><span style="display:inline-flex;gap:6px;margin-top:6px"><button class="btn btn-primary btn-sm" type="button" data-refund-complete="${esc(r.id)}">Record as refunded</button><button class="btn btn-ghost btn-sm" type="button" data-refund-cancel="${esc(r.id)}">Cancel</button></span>` : ""}
      </span></li>`).join("")}</ul>` : ""}
      ${b.refundAvailable > 0 && owner ? '<button class="btn btn-outline btn-block" type="button" id="refund-btn">Create refund</button>' : ""}
    </section>` : ""}

    ${returns.length ? `
    <section class="card card-pad" id="returns-card">
      <h2>Stock returns</h2>
      <p class="muted small" style="margin-top:0">Goods removed from the invoice after hand-over. Stock comes back only when they are received in sellable condition.</p>
      <ul class="timeline">${returns.map(r => `<li><span>
        <strong>${r.qty} ${esc(r.unit)} · ${esc(r.name)}</strong> <span class="muted small">${esc(r.sku)}</span><br>
        <span class="badge ${RETURN_COLORS[r.status] || ""}">${esc(STOCK_RETURN_STATUSES[r.status] || r.status)}</span>
        ${r.status !== "awaiting" ? `<span class="muted small"> ${date(r.receivedAt, true)} · ${esc(r.receivedBy?.email || "")}${r.note ? ` — ${esc(r.note)}` : ""}</span>` : ""}
        ${r.status === "awaiting" ? `<br><span style="display:inline-flex;gap:6px;flex-wrap:wrap;margin-top:6px">
          <button class="btn btn-outline btn-sm" type="button" data-return="${esc(r.id)}" data-outcome="restocked">Received — restock</button>
          <button class="btn btn-ghost btn-sm" type="button" data-return="${esc(r.id)}" data-outcome="damaged">Received — damaged</button>
          <button class="btn btn-ghost btn-sm" type="button" data-return="${esc(r.id)}" data-outcome="not_returned">Not returned</button></span>` : ""}
      </span></li>`).join("")}</ul>
    </section>` : ""}

    ${history.length ? `
    <section class="card card-pad" id="history-card">
      <h2>Correction history</h2>
      <ul class="timeline">${history.map(c => `<li><span>
        <strong>Correction ${c.version}</strong> · ${date(c.createdAt, true)} · ${esc(c.createdBy?.email || "")}<br>
        <span class="small">${esc(c.reason)}</span><br>
        ${c.changes.map(ch => `<span class="muted small">${esc(ch.sku)}: ${["added", "cancelled"].includes(ch.type) ? "" : `${esc(changeLabel(ch.type))} — `}${esc(ch.description)}</span>`).join("<br>")}
        ${Object.keys(c.customerChanges || {}).length ? `<br><span class="muted small">Customer details: ${Object.entries(c.customerChanges).map(([k, v]) => `${esc(k)} “${esc(v.from)}” → “${esc(v.to)}”`).join("; ")}</span>` : ""}
        <br><span class="small">${money(c.reconciliation.previousNetTotal)} → <strong>${money(c.reconciliation.correctedTotal)}</strong></span>
        ${[c.creditNote, c.debitNote].filter(Boolean).map(n => `<br><button class="btn btn-ghost btn-sm" type="button" data-note="${esc(n.id)}">${esc(notesById.get(n.id)?.documentTitle || "Note")} ${esc(n.noteNo)} · ${money(n.amount)}</button>`).join("")}
      </span></li>`).join("")}</ul>
    </section>` : ""}`;
}

export function bindCorrectionPanels(el, inv, ctx, reload) {
  el.querySelector("#correct-btn")?.addEventListener("click", () => openCorrectionModal(inv, ctx, reload));
  el.querySelectorAll("[data-note]").forEach(button => button.addEventListener("click", () => openNote(button.dataset.note)));
  el.querySelector("#refund-btn")?.addEventListener("click", () => openRefundModal(inv, reload));
  el.querySelectorAll("[data-refund-complete]").forEach(button => button.addEventListener("click", () => {
    openCompleteRefundModal(inv.refunds.find(r => r.id === button.dataset.refundComplete), reload);
  }));
  el.querySelectorAll("[data-refund-cancel]").forEach(button => button.addEventListener("click", async () => {
    const reason = await confirmDialog({ title: "Cancel this refund?", message: "Use this when the money will not be paid back (for example, the customer accepted store credit). The amount becomes refundable again.", confirmText: "Cancel refund", danger: true, input: { label: "Reason", required: true, min: 3, requiredMessage: "Enter a reason (at least 3 characters)." } });
    if (reason === false) return;
    try { await api.post(`/admin/refunds/${encodeURIComponent(button.dataset.refundCancel)}/cancel`, { reason }); toast("Refund cancelled."); reload(); }
    catch (error) { toastError(error); }
  }));
  el.querySelectorAll("[data-return]").forEach(button => button.addEventListener("click", async () => {
    const outcome = button.dataset.outcome;
    const ret = inv.stockReturns.find(r => r.id === button.dataset.return);
    const text = {
      restocked: [`Restock ${ret.qty} ${ret.unit} of ${ret.name}?`, "Only do this once the goods are back with you and fit to sell again. They are added to sellable stock.", "Restock"],
      damaged: [`Record ${ret.name} as returned damaged?`, "The return is recorded but the goods are not added to sellable stock.", "Record as damaged"],
      not_returned: [`Record ${ret.name} as not returned?`, "No stock changes. Use this when the goods will not come back (for example, never delivered or kept by the customer).", "Record as not returned"]
    }[outcome];
    const note = await confirmDialog({ title: text[0], message: text[1], confirmText: text[2], input: { label: outcome === "restocked" ? "Note (optional)" : "Note (condition / why)", required: outcome !== "restocked", min: 3, requiredMessage: "Add a short note." } });
    if (note === false) return;
    try { await api.post(`/admin/stock-returns/${encodeURIComponent(ret.id)}/receive`, { outcome, note }); toast("Return recorded.", "success"); reload(); }
    catch (error) { toastError(error); }
  }));
}

/* =========================================================
   EDIT / DELETE (owner)
========================================================= */

// Invoices with credit / debit notes are changed only by further notes.
export const hasNotes = inv => (inv?.correctionVersion || 0) > 0 || Boolean(inv?.creditTotal || inv?.debitTotal);
export const canEdit = inv => inv?.status === "issued" && !hasNotes(inv);

export function editHistoryPanel(inv) {
  const list = [...(inv.revisions || [])].reverse();
  if (!list.length) return "";
  return `
    <section class="card card-pad" id="edit-history-card">
      <h2>Edit history</h2>
      <ul class="timeline">${list.map(r => `<li><span>
        <strong>Edit ${r.version}</strong> · ${date(r.createdAt, true)} · ${esc(r.createdBy?.email || "")}<br>
        <span class="small">${esc(r.reason)}</span><br>
        ${(r.changes || []).map(ch => `<span class="muted small">${esc(ch.sku)}: ${["added", "cancelled"].includes(ch.type) ? "" : `${esc(changeLabel(ch.type))} — `}${esc(ch.description)}</span>`).join("<br>")}
        ${Object.keys(r.customerChanges || {}).length ? `<br><span class="muted small">Customer details: ${Object.entries(r.customerChanges).map(([k, v]) => `${esc(k)} “${esc(v.from)}” → “${esc(v.to)}”`).join("; ")}</span>` : ""}
        <br><span class="small">${money(r.before?.totals?.grandTotal)} → <strong>${money(r.after?.totals?.grandTotal)}</strong></span>
      </span></li>`).join("")}</ul>
    </section>`;
}

// Resolves to the reason, or false when the owner backs out.
export function confirmDeleteInvoice(inv) {
  const active = inv.status === "issued";
  const paid = (inv.amountPaid || 0) > 0;
  const effects = active ? [
    paid ? `The ${money(inv.amountPaid)} of recorded payments is marked void.` : "",
    inv.orderId ? "The order is released so a new invoice can be issued from it." : "Stock this sale still has out is put back.",
    "A full copy is kept in the audit records."
  ].filter(Boolean) : ["A copy is kept in the audit records."];
  return confirmDialog({
    title: `Delete invoice ${esc(inv.invoiceNo)}?`,
    message: `<span style="display:block;margin-bottom:8px">The invoice disappears from the invoice list. This cannot be undone.</span>${effects.map(t => `<span style="display:block">• ${t}</span>`).join("")}`,
    confirmText: "Delete invoice",
    danger: true,
    input: { label: "Reason for deleting", required: true, min: 3, requiredMessage: "Enter a reason (at least 3 characters)." }
  });
}

/* =========================================================
   REFUNDS
========================================================= */

function openRefundModal(inv, reload) {
  const id = requestId();
  const b = inv.balance;
  const modal = openModal({
    title: `Create refund — ${inv.invoiceNo}`,
    size: "narrow",
    body: `<form id="refund-form" novalidate>
      <p class="notice" style="margin-top:0">This records that money is owed back. It stays <strong>pending</strong> until you confirm the refund has actually been paid.</p>
      <div class="form-grid">
        ${field({ name: "amount", label: "Refund amount", value: toRupeesInput(b.refundAvailable), prefix: "₹", required: true, full: true, attrs: 'inputmode="decimal"', hint: `Can be refunded: ${money(b.refundAvailable)}` })}
        ${field({ name: "reason", label: "Reason", required: true, full: true, attrs: 'maxlength="300"' })}
      </div><div class="notice error" id="refund-error" hidden style="margin-top:12px"></div></form>`,
    foot: '<button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-primary" type="submit" form="refund-form" id="refund-save">Create refund</button>'
  });
  modal.$("#refund-form").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target.elements;
    const amount = fromRupeesInput(f.amount.value);
    if (amount === null || Number.isNaN(amount)) return showFormErrors(e.target, { details: { fields: { amount: "Enter a valid amount." } } });
    setBusy(modal.$("#refund-save"), true);
    try {
      await api.post(`/admin/invoices/${encodeURIComponent(inv.id)}/refunds`, { amount, reason: f.reason.value, requestId: id });
      toast("Refund recorded as pending.", "success");
      modal.close();
      reload();
    } catch (error) {
      showFormErrors(e.target, error);
      modal.$("#refund-error").textContent = error.message;
      modal.$("#refund-error").hidden = false;
      setBusy(modal.$("#refund-save"), false);
    }
  });
}

function openCompleteRefundModal(refund, reload) {
  const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const modal = openModal({
    title: `Record refund of ${money(refund.amount)} as paid`,
    size: "narrow",
    body: `<form id="complete-form" novalidate><div class="form-grid">
      ${selectField({ name: "method", label: "Refunded by", value: "upi", options: Object.entries(PAYMENT_METHODS), full: true })}
      ${field({ name: "date", label: "Refund date", type: "date", value: today, required: true, full: true, attrs: `max="${today}"` })}
      ${field({ name: "reference", label: "Transaction reference", full: true, attrs: 'maxlength="120"', hint: "Required unless refunded in cash." })}
      ${field({ name: "note", label: "Note", full: true, attrs: 'maxlength="300"' })}
      <label class="check full"><input type="checkbox" name="confirmProcessed"> I confirm ${money(refund.amount)} has actually been paid back to the customer.</label>
      <span class="error full" data-for="confirmProcessed"></span>
    </div><div class="notice error" id="complete-error" hidden style="margin-top:12px"></div></form>`,
    foot: '<button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-primary" type="submit" form="complete-form" id="complete-save">Record as refunded</button>'
  });
  modal.$("#complete-form").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target.elements;
    setBusy(modal.$("#complete-save"), true);
    try {
      await api.post(`/admin/refunds/${encodeURIComponent(refund.id)}/complete`, {
        method: f.method.value, date: f.date.value, reference: f.reference.value, note: f.note.value, confirmProcessed: f.confirmProcessed.checked
      });
      toast("Refund recorded as paid.", "success");
      modal.close();
      reload();
    } catch (error) {
      showFormErrors(e.target, error);
      modal.$("#complete-error").textContent = error.message;
      modal.$("#complete-error").hidden = false;
      setBusy(modal.$("#complete-save"), false);
    }
  });
}

/* =========================================================
   CORRECTION MODAL
========================================================= */

const STOCK_TEXT = {
  reserve: (s) => `${s.qty} more reserved for the order`,
  release: (s) => `${s.qty} released from the order's reservation`,
  deduct: (s) => `${s.qty} deducted from stock now`,
  await_return: (s) => `${s.qty} to be returned — stock is restored only when received in sellable condition`,
  none: (s) => (s.tracked ? "no stock change" : "stock not counted for this product")
};

// mode "correction": linked credit / debit notes (paid invoices).
// mode "edit": the owner rewrites the invoice itself; the old version is kept.
export async function openCorrectionModal(inv, ctx, onDone, { mode = "correction" } = {}) {
  const edit = mode === "edit";
  let products;
  try { products = await api.get("/admin/products"); } catch (error) { return toastError(error); }
  const id = requestId();
  const gst = inv.taxSnapshot?.mode === "gst";
  const base = `/admin/invoices/${encodeURIComponent(inv.id)}/${edit ? "edit" : "corrections"}`;
  const customerKeys = ["name", "business", "email", "billingAddress", "shippingAddress", ...(edit ? ["gstin"] : [])];
  const latest = edit ? null : (inv.corrections || []).find(c => c.id === inv.latestCorrectionId);
  const current = (latest ? latest.after.lines : inv.lines).map(l => ({ ...l }));
  const customer = latest ? latest.after.customer : inv.customer || {};
  const bySku = new Map(products.map(p => [p.sku, p]));

  // Editable state.
  const edits = new Map(current.map(l => [l.lineNo, { qty: l.qty, price: toRupeesInput(l.unitPrice), gstRate: l.gstRate }]));
  const adds = [];

  const modal = openModal({
    title: `${edit ? "Edit" : "Correct"} invoice ${inv.invoiceNo}`,
    size: "wide",
    body: `<form id="corr-form" novalidate>
      ${edit
        ? `<p class="notice warn" style="margin-top:0">Saving <strong>changes this invoice</strong> (same number). The previous version is kept in the edit history. Payments already recorded stay; if the new total is lower than what was paid, the difference becomes a refund due.</p>`
        : `<p class="notice" style="margin-top:0">The issued invoice stays exactly as it is. Saving issues a linked <strong>credit note</strong> for any reduction and a <strong>debit note</strong> for any increase. No money is marked as refunded or collected by a correction.</p>`}
      <h3 style="margin:14px 0 8px">Products on the invoice</h3>
      <div class="table-wrap"><table class="table" id="corr-lines"></table></div>
      <div style="margin-top:12px">
        <label class="label" for="corr-picker">Add product</label>
        <input class="input" id="corr-picker" placeholder="Search by name or SKU" autocomplete="off">
        <div class="picker-results" id="corr-results" hidden></div>
      </div>
      <details style="margin-top:16px"><summary style="cursor:pointer;font-weight:600">${edit ? "Edit" : "Correct"} customer details</summary>
        <p class="muted small">${edit ? "Printed on the invoice. The place of supply cannot be changed." : "Shown on the credit / debit note. GSTIN and place of supply cannot be changed by a correction."}</p>
        <div class="form-grid">
          ${field({ name: "customer.name", label: "Customer name", value: customer.name || "", required: true })}
          ${field({ name: "customer.business", label: "Business name", value: customer.business || "" })}
          ${field({ name: "customer.email", label: "Email", value: customer.email || "", type: "email" })}
          ${field({ name: "customer.billingAddress", label: "Billing address", value: customer.billingAddress || "", type: "textarea", full: true })}
          ${field({ name: "customer.shippingAddress", label: "Shipping address", value: customer.shippingAddress || "", type: "textarea", full: true })}
          ${edit ? field({ name: "customer.gstin", label: "Customer GSTIN", value: customer.gstin || "", attrs: 'maxlength="15"' }) : ""}
        </div>
      </details>
      <div class="form-grid" style="margin-top:16px">${field({ name: "reason", label: edit ? "Reason for editing" : "Reason for correction", type: "textarea", required: true, full: true, attrs: 'maxlength="500" rows="2"', hint: edit ? "Recorded in the edit history and the audit log." : "Recorded on the note and in the correction history." })}</div>
      <h3 style="margin:16px 0 8px">Financial effect</h3>
      <div id="corr-preview"><p class="muted">Make a change to see the effect.</p></div>
      <div class="notice error" id="corr-error" hidden style="margin-top:12px"></div>
    </form>`,
    foot: '<button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-primary" type="submit" form="corr-form" id="corr-save" disabled>${edit ? "Review & save changes" : "Review & save correction"}</button>'
  });
  const form = modal.$("#corr-form");

  const drawLines = () => {
    modal.$("#corr-lines").innerHTML = `
      <thead><tr><th>Product</th><th class="right">Invoiced</th><th>Qty</th><th>Unit price (₹)</th>${gst ? "<th>GST</th>" : ""}<th></th></tr></thead>
      <tbody>
        ${current.map(l => {
          const e = edits.get(l.lineNo);
          const cancelled = e.qty === 0;
          return `<tr data-line="${l.lineNo}" ${cancelled ? 'style="opacity:.6"' : ""}>
            <td><strong>${esc(l.name)}</strong><div class="muted small">${esc(l.sku)}${l.qty === 0 ? " · cancelled earlier" : ""}</div></td>
            <td class="right num">${l.qty} × ${money(l.unitPrice)}</td>
            <td><input class="input" style="width:80px" type="number" min="0" step="1" value="${e.qty}" data-k="qty" aria-label="Quantity for ${esc(l.sku)}"></td>
            <td><input class="input" style="width:110px" inputmode="decimal" value="${esc(e.price)}" data-k="price" aria-label="Unit price for ${esc(l.sku)}"></td>
            ${gst ? `<td><select class="select" style="width:90px" data-k="gst" aria-label="GST rate for ${esc(l.sku)}">${GST_RATES.map(r => `<option value="${r}" ${Number(e.gstRate ?? -1) === r ? "selected" : ""}>${r}%</option>`).join("")}</select></td>` : ""}
            <td>${cancelled
              ? `<button class="btn btn-ghost btn-sm" type="button" data-restore="${l.lineNo}" ${l.qty === 0 ? "disabled" : ""}>Restore</button>`
              : `<button class="btn btn-ghost btn-sm" type="button" data-cancel-line="${l.lineNo}">Cancel product</button>`}</td>
          </tr>`;
        }).join("")}
        ${adds.map((a, i) => `<tr data-add="${i}">
            <td><strong>${esc(a.name)}</strong> <span class="badge blue">New</span><div class="muted small">${esc(a.sku)} · catalogue ${a.catalogue === null ? "price on request" : money(a.catalogue)}</div></td>
            <td class="right muted">—</td>
            <td><input class="input" style="width:80px" type="number" min="1" step="1" value="${a.qty}" data-k="qty" aria-label="Quantity for ${esc(a.sku)}"></td>
            <td><input class="input" style="width:110px" inputmode="decimal" value="${esc(a.price)}" placeholder="${a.catalogue === null ? "Required" : esc(toRupeesInput(a.catalogue))}" data-k="price" aria-label="Unit price for ${esc(a.sku)}"></td>
            ${gst ? `<td><select class="select" style="width:90px" data-k="gst" aria-label="GST rate for ${esc(a.sku)}"><option value="">Default</option>${GST_RATES.map(r => `<option value="${r}" ${a.gstRate === r ? "selected" : ""}>${r}%</option>`).join("")}</select></td>` : ""}
            <td><button class="btn btn-ghost btn-sm" type="button" data-remove-add="${i}">Remove</button></td>
          </tr>`).join("")}
      </tbody>`;
  };

  // Body for the API: only lines that differ from the current state.
  const body = () => {
    const lines = [];
    for (const l of current) {
      const e = edits.get(l.lineNo);
      const unitPrice = e.price === "" ? l.unitPrice : fromRupeesInput(e.price);
      if (Number.isNaN(unitPrice)) throw new Error(`Price for ${l.sku} is not a valid amount.`);
      if (!Number.isInteger(e.qty) || e.qty < 0) throw new Error(`Quantity for ${l.sku} must be a whole number (0 cancels it).`);
      const change = { lineNo: l.lineNo };
      if (e.qty !== l.qty) change.qty = e.qty;
      if (unitPrice !== l.unitPrice) change.unitPrice = unitPrice;
      if (gst && e.gstRate !== l.gstRate && e.gstRate !== null) change.gstRate = e.gstRate;
      if (Object.keys(change).length > 1) lines.push(change);
    }
    const add = adds.map(a => {
      if (!Number.isInteger(a.qty) || a.qty < 1) throw new Error(`Quantity for ${a.sku} must be at least 1.`);
      const unitPrice = a.price === "" ? null : fromRupeesInput(a.price);
      if (Number.isNaN(unitPrice)) throw new Error(`Price for ${a.sku} is not a valid amount.`);
      return { sku: a.sku, qty: a.qty, ...(unitPrice !== null ? { unitPrice } : {}), ...(a.gstRate !== null ? { gstRate: a.gstRate } : {}) };
    });
    const f = form.elements;
    const proposed = {};
    for (const k of customerKeys) {
      const value = f[`customer.${k}`].value.trim();
      if (value !== (customer[k] || "")) proposed[k] = value;
    }
    return { lines, add, ...(Object.keys(proposed).length ? { customer: proposed } : {}) };
  };

  let lastPreview = null;
  let timer;
  let seq = 0;
  const preview = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const mine = ++seq;
      const box = modal.$("#corr-preview");
      const err = modal.$("#corr-error");
      err.hidden = true;
      modal.$("#corr-save").disabled = true;
      lastPreview = null;
      let payload;
      try { payload = body(); } catch (error) { err.textContent = error.message; err.hidden = false; return; }
      if (!payload.lines.length && !payload.add.length && !payload.customer) { box.innerHTML = '<p class="muted">Make a change to see the effect.</p>'; return; }
      box.innerHTML = '<div class="loading">Calculating…</div>';
      try {
        const result = await api.post(`${base}/preview`, payload);
        if (mine !== seq) return;
        lastPreview = { payload, result };
        box.innerHTML = previewHtml(result, { edit });
        modal.$("#corr-save").disabled = false;
      } catch (error) {
        if (mine !== seq) return;
        box.innerHTML = "";
        err.textContent = error.message;
        err.hidden = false;
      }
    }, 350);
  };

  drawLines();

  modal.$("#corr-lines").addEventListener("input", e => {
    const k = e.target.dataset.k;
    const lineRow = e.target.closest("[data-line]");
    const addRow = e.target.closest("[data-add]");
    const target = lineRow ? edits.get(Number(lineRow.dataset.line)) : addRow ? adds[Number(addRow.dataset.add)] : null;
    if (!target) return;
    if (k === "qty") target.qty = e.target.value === "" ? NaN : Number(e.target.value);
    if (k === "price") target.price = e.target.value.trim();
    if (k === "gst") target.gstRate = e.target.value === "" ? null : Number(e.target.value);
    preview();
  });
  modal.$("#corr-lines").addEventListener("change", e => { if (e.target.dataset.k === "gst") e.target.dispatchEvent(new Event("input", { bubbles: true })); });
  modal.$("#corr-lines").addEventListener("click", e => {
    const cancel = e.target.closest("[data-cancel-line]");
    const restore = e.target.closest("[data-restore]");
    const remove = e.target.closest("[data-remove-add]");
    if (cancel) edits.get(Number(cancel.dataset.cancelLine)).qty = 0;
    else if (restore) { const no = Number(restore.dataset.restore); edits.get(no).qty = current.find(l => l.lineNo === no).qty; }
    else if (remove) adds.splice(Number(remove.dataset.removeAdd), 1);
    else return;
    drawLines();
    preview();
  });

  const picker = modal.$("#corr-picker");
  const results = modal.$("#corr-results");
  picker.addEventListener("input", () => {
    const q = picker.value.trim().toLowerCase();
    const taken = new Set([...current.map(l => l.sku), ...adds.map(a => a.sku)]);
    const matches = q ? products.filter(p => p.status === "active" && !taken.has(p.sku) && `${p.sku} ${p.name}`.toLowerCase().includes(q)).slice(0, 10) : [];
    results.hidden = !matches.length;
    results.innerHTML = matches.map(p => `<button type="button" data-pick="${esc(p.sku)}"><span style="flex:1"><strong>${esc(p.name)}</strong><br><span class="muted small">${esc(p.sku)} · ${p.effectivePrice === null ? "price on request" : money(p.effectivePrice)} · ${p.trackStock ? `${p.availableQty} available` : "stock not counted"}</span></span></button>`).join("");
  });
  results.addEventListener("click", e => {
    const pick = e.target.closest("[data-pick]");
    if (!pick) return;
    const p = bySku.get(pick.dataset.pick);
    adds.push({ sku: p.sku, name: p.name, qty: 1, price: "", gstRate: null, catalogue: p.effectivePrice });
    picker.value = "";
    results.hidden = true;
    drawLines();
    preview();
  });
  form.addEventListener("input", e => { if (e.target.name?.startsWith("customer.")) preview(); });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!lastPreview) return;
    const reason = form.elements.reason.value.trim();
    if (reason.length < 5) return showFormErrors(form, { details: { fields: { reason: "Give a reason (at least 5 characters)." } } });
    const r = lastPreview.result.reconciliation;
    const ok = edit ? await confirmDialog({
      title: `Save changes to invoice ${esc(inv.invoiceNo)}?`,
      message: `<span style="display:block;margin-bottom:8px">Invoice total ${money(r.previousNetTotal)} → <strong>${money(r.correctedTotal)}</strong>.</span>
        ${r.additionalPayable ? `<span style="display:block">Customer still owes <strong>${money(r.additionalPayable)}</strong>.</span>` : ""}
        ${r.refundDue ? `<span style="display:block">${money(r.refundDue)} becomes <strong>refundable</strong>. It is not marked as refunded until you record the refund payment.</span>` : ""}
        <span style="display:block;margin-top:8px" class="muted small">The invoice keeps its number. The previous version is saved in the edit history.</span>`,
      confirmText: "Save changes"
    }) : await confirmDialog({
      title: "Save this correction?",
      message: `<span style="display:block;margin-bottom:8px">Original amount ${money(r.originalTotal)}${r.previousNetTotal !== r.originalTotal ? ` (currently ${money(r.previousNetTotal)})` : ""}.</span>
        ${r.creditNoteTotal ? `<span style="display:block">Credit note: −${money(r.creditNoteTotal)}</span>` : ""}
        ${r.debitNoteTotal ? `<span style="display:block">Debit note: +${money(r.debitNoteTotal)}</span>` : ""}
        <span style="display:block;margin-top:6px"><strong>Corrected total ${money(r.correctedTotal)}</strong></span>
        ${r.additionalPayable ? `<span style="display:block">Customer must pay a further <strong>${money(r.additionalPayable)}</strong>.</span>` : ""}
        ${r.refundDue ? `<span style="display:block">${money(r.refundDue)} becomes <strong>refundable</strong>. It is not marked as refunded until you record the refund payment.</span>` : ""}
        <span style="display:block;margin-top:8px" class="muted small">The notes are issued with new numbers and cannot be edited afterwards.</span>`,
      confirmText: "Save correction"
    });
    if (!ok) return;
    const button = modal.$("#corr-save");
    setBusy(button, true);
    try {
      const saved = await api.post(base, {
        ...lastPreview.payload, reason, confirm: true, requestId: id, expectedVersion: (edit ? inv.editVersion : inv.correctionVersion) || 0
      });
      if (edit) {
        toast("Invoice updated.", "success");
        modal.close();
        return onDone?.();
      }
      const notes = [saved.correction.creditNote, saved.correction.debitNote].filter(Boolean).map(n => n.noteNo).join(" and ");
      toast(notes ? `Correction saved. Issued ${notes}.` : "Correction saved.", "success");
      modal.close();
      onDone?.();
    } catch (error) {
      showFormErrors(form, error);
      modal.$("#corr-error").textContent = error.message;
      modal.$("#corr-error").hidden = false;
      setBusy(button, false);
    }
  });
}

function previewHtml(p, { edit = false } = {}) {
  const r = p.reconciliation;
  const notes = [p.creditNote && ["Credit note", p.creditNote, "-"], p.debitNote && ["Debit note", p.debitNote, "+"]].filter(Boolean);
  return `
    <div class="detail-grid" style="gap:16px">
      <div>
        ${p.changes.length ? `<ul class="timeline" style="margin-bottom:12px">${p.changes.map(c => `<li><span><strong>${esc(c.sku)}</strong> · ${esc(changeLabel(c.type))}<br><span class="muted small">${esc(c.description)} · ${c.amountChange < 0 ? "−" : "+"}${money(Math.abs(c.amountChange))}</span></span></li>`).join("")}</ul>` : ""}
        ${Object.keys(p.customerChanges || {}).length ? `<p class="small">Customer details: ${Object.entries(p.customerChanges).map(([k, v]) => `${esc(k)} → “${esc(v.to)}”`).join("; ")}</p>` : ""}
        ${notes.map(([label, n, sign]) => `<p class="small" style="margin:4px 0"><strong>${label}</strong> ${sign}${money(n.totals.grandTotal)}${p.taxMode === "gst" ? ` <span class="muted">(taxable ${money(n.totals.taxable)}, GST ${money(n.totals.tax)})</span>` : ""}</p>`).join("")}
        ${p.stock.length ? `<h4 style="margin:12px 0 6px">Stock</h4><ul class="small" style="margin:0;padding-left:18px">${p.stock.map(s => `<li>${esc(s.sku)}: ${esc(STOCK_TEXT[s.action](s))}</li>`).join("")}</ul>` : ""}
      </div>
      <dl class="totals">
        <div><dt>${edit ? "Current invoice total" : "Original invoice amount"}</dt><dd>${money(edit ? r.previousNetTotal : r.originalTotal)}</dd></div>
        ${!edit && r.previousNetTotal !== r.originalTotal ? `<div><dt>After earlier corrections</dt><dd>${money(r.previousNetTotal)}</dd></div>` : ""}
        <div><dt>${edit ? "Change" : "Adjustment"}</dt><dd>${r.adjustment < 0 ? "−" : "+"}${money(Math.abs(r.adjustment))}</dd></div>
        <div class="grand"><dt>${edit ? "New invoice total" : "Corrected total"}</dt><dd>${money(r.correctedTotal)}</dd></div>
        <div><dt>Already paid${r.refunded ? " (after refunds)" : ""}</dt><dd>${money(r.netPaid)}</dd></div>
        <div><dt><strong>${edit ? "Balance due" : "Additional amount payable"}</strong></dt><dd><strong>${money(r.additionalPayable)}</strong></dd></div>
        <div><dt><strong>Refund due</strong></dt><dd><strong style="${r.refundDue ? "color:var(--danger)" : ""}">${money(r.refundDue)}</strong></dd></div>
      </dl>
    </div>`;
}
