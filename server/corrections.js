/* =========================================================
   POST-PAYMENT INVOICE CORRECTIONS, REFUNDS AND STOCK RETURNS
   An issued invoice is never edited or deleted. Once money has been
   received against it, corrections are made with linked GST documents:
     - Credit note: the value or tax on the invoice was too high
       (product cancelled, quantity reduced, price/discount lowered,
       GST rate lowered).
     - Debit note: the value or tax was too low (product added, quantity
       increased, price raised, GST rate raised).
   Each note has its own sequential number per financial year
   (CN/2026-27/0001, DN/2026-27/0001) and refers to the original invoice.
   A GST-rate change reverses the whole line on a credit note and charges
   it again at the corrected rate on a debit note.

   The invoice keeps its original lines, totals, GST and payments. Only
   summary fields change (creditTotal, debitTotal, netTotal, balanceDue,
   refundDue, paymentStatus), as they already do for payments.

   Money:
     - A correction never records money moving. Extra money owed is
       collected with the normal "Record payment".
     - Money owed back is a refund record: pending -> completed (only once
       it has actually been paid, with method, date and reference) or
       cancelled. Only completed refunds reduce what was paid.

   Stock (exactly once, inside the same transaction):
     - Confirmed / processing orders (reserved, not yet dispatched): the
       reservation is increased or released by the difference, and the
       order items are updated so dispatch deducts the corrected quantity.
     - Dispatched / completed orders and offline sales (goods handed over):
       added quantity is deducted now; removed quantity creates a stock
       return that must be received before any stock comes back, and only
       sellable goods are restocked.

   Safety: owner-only (router), a version number on the invoice rejects a
   correction based on stale data, and a request ID makes a repeated
   submit return the first result instead of a second correction.
========================================================= */

import { db, FieldValue, Timestamp } from "./firebase.js";
import { Validator } from "./validate.js";
import { badRequest, conflict, notFound } from "./http.js";
import { auditEntry, auditRef } from "./audit.js";
import { actorOf } from "./auth.js";
import { GST_RATES, balanceFields, computeLine, computeTotals, invoiceBalance, isPaise } from "../shared/pricing.js";
import { MAX_LINE_QTY, MAX_ORDER_LINES, NOTE_TYPES, PAYMENT_METHODS, creditNoteDeadline, normalizeSku } from "../shared/constants.js";
import { getSettings } from "./settings.js";
import { readProductsBySku, buildItems } from "./orders.js";
import { availabilityOf, isOrderable } from "./products.js";
import { assertAvailable, deductForCorrectionInTx, receiveReturnInTx, releaseInTx, reserveInTx, restoreSaleInTx } from "./inventory.js";
import { financialYear, getInvoice } from "./invoices.js";

const invoices = () => db().collection("invoices");
const corrections = () => db().collection("invoiceCorrections");
const notesCol = () => db().collection("adjustmentNotes");
const refunds = () => db().collection("refunds");
const stockReturns = () => db().collection("stockReturns");
// Previous versions of invoices changed with "Edit invoice".
const revisions = () => db().collection("invoiceRevisions");
// Full copies of deleted invoices, with their payments and refunds.
const deletedInvoices = () => db().collection("deletedInvoices");

const REQUEST_ID = /^[A-Za-z0-9_-]{16,64}$/;
const directReads = { get: ref => ref.get() };

function iso(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate().toISOString();
  return value;
}

/* ---------------------------------------------------------
   PURE PLANNING (no database) — unit tested
--------------------------------------------------------- */

// The line fields that describe a supply. Computed amounts are derived.
export function lineState(line) {
  return {
    lineNo: line.lineNo,
    productId: line.productId,
    sku: line.sku,
    name: line.name,
    hsn: line.hsn || "",
    unit: line.unit || "pcs",
    qty: line.qty,
    listPrice: line.listPrice ?? line.unitPrice,
    unitPrice: line.unitPrice,
    gstRate: line.gstRate ?? null
  };
}

const AMOUNT_KEYS = ["taxable", "cgst", "sgst", "igst", "taxAmount", "total"];

function amounts(line, tax) {
  const c = computeLine(line, tax);
  return Object.fromEntries(AMOUNT_KEYS.map(key => [key, c[key] || 0]));
}

function rateOf(line, tax) {
  return tax.mode === "gst" ? Number(line.gstRate ?? tax.defaultRate ?? 0) : null;
}

function rupees(paise) {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  return `${sign}₹${Math.floor(abs / 100)}${abs % 100 ? `.${String(abs % 100).padStart(2, "0")}` : ""}`;
}

function noteLine(line, values, extra) {
  return {
    lineNo: line.lineNo,
    productId: line.productId,
    sku: line.sku,
    name: line.name,
    hsn: line.hsn || "",
    unit: line.unit || "pcs",
    ...extra,
    ...values
  };
}

function negate(values) {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v ? -v : 0]));
}

function subtract(a, b) {
  return Object.fromEntries(AMOUNT_KEYS.map(key => [key, (a[key] || 0) - (b[key] || 0)]));
}

export function noteTotals(lines, roundOff = 0) {
  const sum = key => lines.reduce((acc, l) => acc + (l[key] || 0), 0);
  const breakdown = new Map();
  for (const line of lines) {
    if (line.gstRate === null || line.gstRate === undefined) continue;
    const key = String(line.gstRate);
    const entry = breakdown.get(key) || { rate: line.gstRate, taxable: 0, cgst: 0, sgst: 0, igst: 0, tax: 0 };
    entry.taxable += line.taxable;
    entry.cgst += line.cgst;
    entry.sgst += line.sgst;
    entry.igst += line.igst;
    entry.tax += line.taxAmount;
    breakdown.set(key, entry);
  }
  const subtotal = sum("total");
  return {
    taxable: sum("taxable"),
    cgst: sum("cgst"),
    sgst: sum("sgst"),
    igst: sum("igst"),
    tax: sum("taxAmount"),
    subtotal,
    taxBreakdown: [...breakdown.values()].sort((a, b) => a.rate - b.rate),
    roundOff,
    grandTotal: subtotal + roundOff
  };
}

/*
  current   the invoice's lines as they stand now (after earlier corrections)
  changes   Map lineNo -> { qty?, unitPrice?, gstRate? }
  added     new lines (already priced from the product)
  tax       { mode, pricesIncludeTax, interState, defaultRate } of the invoice
  roundOff  whether totals are rounded to the rupee
  currentNet  what the invoice is worth now (original − credits + debits)
*/
export function planCorrection({ current, changes = new Map(), added = [], tax, roundOff = false, currentNet }) {
  const gst = tax.mode === "gst";
  const byNo = new Map(current.map(line => [line.lineNo, line]));
  for (const lineNo of changes.keys()) {
    if (!byNo.has(lineNo)) throw badRequest(`Line ${lineNo} is not on this invoice.`);
  }

  const errors = {};
  const after = current.map(line => {
    const change = changes.get(line.lineNo);
    if (!change) return lineState(line);
    const next = lineState(line);
    if (change.qty !== undefined) {
      if (!Number.isInteger(change.qty) || change.qty < 0 || change.qty > MAX_LINE_QTY) errors[`lines.${line.lineNo}.qty`] = `Quantity for ${line.sku} must be a whole number from 0 to ${MAX_LINE_QTY}.`;
      else next.qty = change.qty;
    }
    if (change.unitPrice !== undefined) {
      if (!isPaise(change.unitPrice)) errors[`lines.${line.lineNo}.unitPrice`] = `Price for ${line.sku} must be a valid amount.`;
      else next.unitPrice = change.unitPrice;
    }
    if (change.gstRate !== undefined && change.gstRate !== null) {
      if (!gst) errors[`lines.${line.lineNo}.gstRate`] = "GST is not charged on this invoice, so the GST rate cannot be corrected.";
      else if (!GST_RATES.includes(change.gstRate)) errors[`lines.${line.lineNo}.gstRate`] = `GST rate for ${line.sku} is not valid.`;
      else next.gstRate = change.gstRate;
    }
    return next;
  });
  if (Object.keys(errors).length) throw badRequest("Some corrected lines are not valid.", { fields: errors });

  // Only lines added by *this* correction are new; a line added by an earlier
  // correction is an ordinary line now.
  const maxNo = current.reduce((max, line) => Math.max(max, line.lineNo || 0), 0);
  const newNos = new Set();
  added.forEach((line, i) => {
    newNos.add(maxNo + 1 + i);
    after.push({ ...lineState({ ...line, lineNo: maxNo + 1 + i }), added: true });
  });
  if (after.length > MAX_ORDER_LINES) throw badRequest(`An invoice can contain up to ${MAX_ORDER_LINES} products.`);

  const changeList = [];
  const creditLines = [];
  const debitLines = [];
  const stockDeltas = [];

  after.forEach(line => {
    const before = newNos.has(line.lineNo) ? null : lineState(byNo.get(line.lineNo));
    const prev = before || { ...line, qty: 0 };
    const qtyChanged = prev.qty !== line.qty;
    const priceChanged = Boolean(before) && before.unitPrice !== line.unitPrice;
    const rateChanged = gst && Boolean(before) && rateOf(before, tax) !== rateOf(line, tax);
    if (!qtyChanged && !priceChanged && !rateChanged) return;

    let type;
    if (!before) type = "added";
    else if (prev.qty > 0 && line.qty === 0) type = "cancelled";
    else if (prev.qty === 0 && line.qty > 0) type = "reinstated";
    else type = [qtyChanged && "quantity", priceChanged && "price", rateChanged && "gst"].filter(Boolean).join("+");

    const parts = [];
    if (type === "added") parts.push(`Added: ${line.qty} ${line.unit} @ ${rupees(line.unitPrice)}`);
    else if (type === "cancelled") parts.push(`Cancelled: ${prev.qty} ${prev.unit}`);
    else {
      if (qtyChanged) parts.push(`Qty ${prev.qty} → ${line.qty}`);
      if (priceChanged) parts.push(`Rate ${rupees(prev.unitPrice)} → ${rupees(line.unitPrice)}`);
    }
    if (rateChanged) parts.push(`GST ${rateOf(prev, tax)}% → ${rateOf(line, tax)}%`);
    const description = parts.join("; ");

    const was = amounts(prev, tax);
    const now = amounts(line, tax);
    if (rateChanged) {
      // Reverse the line at the old rate, charge it again at the new rate.
      if (prev.qty > 0) creditLines.push(noteLine(prev, was, { description: `${description} (reversal at ${rateOf(prev, tax)}%)`, qty: prev.qty, unitPrice: prev.unitPrice, gstRate: rateOf(prev, tax) }));
      if (line.qty > 0) debitLines.push(noteLine(line, now, { description: `${description} (charged at ${rateOf(line, tax)}%)`, qty: line.qty, unitPrice: line.unitPrice, gstRate: rateOf(line, tax) }));
    } else {
      const diff = subtract(now, was);
      const onlyQty = qtyChanged && !priceChanged;
      const onlyPrice = priceChanged && !qtyChanged;
      const info = {
        description,
        qty: onlyQty ? Math.abs(line.qty - prev.qty) : line.qty || prev.qty,
        unitPrice: onlyPrice ? Math.abs(line.unitPrice - prev.unitPrice) : onlyQty ? line.unitPrice : null,
        gstRate: rateOf(line, tax)
      };
      if (diff.total < 0 || (diff.total === 0 && diff.taxable < 0)) creditLines.push(noteLine(line, negate(diff), info));
      else if (diff.total > 0 || diff.taxable > 0) debitLines.push(noteLine(line, diff, info));
    }

    changeList.push({
      lineNo: line.lineNo, productId: line.productId, sku: line.sku, name: line.name, type, description,
      from: before ? { qty: prev.qty, unitPrice: prev.unitPrice, gstRate: prev.gstRate } : null,
      to: { qty: line.qty, unitPrice: line.unitPrice, gstRate: line.gstRate },
      amountChange: now.total - was.total
    });
    if (qtyChanged) stockDeltas.push({ lineNo: line.lineNo, productId: line.productId, sku: line.sku, name: line.name, unit: line.unit, delta: line.qty - prev.qty, added: !before });
  });

  // Round-off: the corrected invoice is worth what a fresh invoice for the
  // corrected lines would total. Any rupee rounding goes on one note so
  // that original − credits + debits lands exactly on that figure (a full
  // cancellation credits the whole amount paid, round-off included).
  const exactAfter = after.reduce((acc, line) => acc + (line.qty > 0 ? amounts(line, tax).total : 0), 0);
  const targetNet = roundOff ? Math.round(exactAfter / 100) * 100 : exactAfter;
  const C = creditLines.reduce((acc, l) => acc + l.total, 0);
  const D = debitLines.reduce((acc, l) => acc + l.total, 0);
  let diff = currentNet === undefined ? 0 : (targetNet - currentNet) - (D - C);
  if (Math.abs(diff) > 100) diff = 0; // defensive: never hide a real difference as "round off"
  let creditRound = 0;
  let debitRound = 0;
  if (diff) {
    if (debitLines.length && (D >= C || !creditLines.length) && D + diff >= 0) debitRound = diff;
    else if (creditLines.length && C - diff >= 0) creditRound = -diff;
  }

  const credit = creditLines.length ? { lines: creditLines, totals: noteTotals(creditLines, creditRound) } : null;
  const debit = debitLines.length ? { lines: debitLines, totals: noteTotals(debitLines, debitRound) } : null;
  const creditTotal = credit?.totals.grandTotal || 0;
  const debitTotal = debit?.totals.grandTotal || 0;

  const live = after.filter(line => line.qty > 0);
  const { lines: computedAfter, ...afterTotals } = computeTotals(live, tax, { roundOff });
  return {
    after,
    computedAfter,
    afterTotals,
    changes: changeList,
    credit,
    debit,
    creditTotal,
    debitTotal,
    netChange: debitTotal - creditTotal,
    newNet: currentNet === undefined ? undefined : currentNet - creditTotal + debitTotal,
    stockDeltas
  };
}

// What an invoice is worth before this correction.
export function currentNetOf(invoice) {
  return invoiceBalance(invoice).netTotal;
}

/* ---------------------------------------------------------
   INPUT
--------------------------------------------------------- */

const CUSTOMER_FIELDS = ["name", "business", "email", "billingAddress", "shippingAddress"];

function parseCorrectionInput(input, { forWrite }) {
  const v = new Validator(input);
  const reason = v.string("reason", { required: forWrite, min: 5, max: 500, label: "Reason for correction" });
  const requestId = forWrite ? v.string("requestId", { required: true, max: 64, pattern: REQUEST_ID, label: "Request ID" }) : "";
  const expectedVersion = forWrite ? v.int("expectedVersion", { required: true, min: 0, label: "Invoice version" }) : undefined;
  if (forWrite && input?.confirm !== true) v.fail("confirm", "Confirm the correction before saving.");
  v.assert();

  const changes = new Map();
  const rawLines = input?.lines ?? [];
  if (!Array.isArray(rawLines)) throw badRequest("Corrected lines must be a list.");
  for (const raw of rawLines) {
    const lineNo = Number(raw?.lineNo);
    if (!Number.isInteger(lineNo) || lineNo < 1) throw badRequest("Each corrected line needs its line number.");
    if (changes.has(lineNo)) throw badRequest(`Line ${lineNo} is listed twice.`);
    const change = {};
    if (raw.qty !== undefined && raw.qty !== null && raw.qty !== "") change.qty = Number(raw.qty);
    if (raw.unitPrice !== undefined && raw.unitPrice !== null && raw.unitPrice !== "") change.unitPrice = raw.unitPrice;
    if (raw.gstRate !== undefined && raw.gstRate !== null && raw.gstRate !== "") change.gstRate = Number(raw.gstRate);
    changes.set(lineNo, change);
  }

  const rawAdd = input?.add ?? [];
  if (!Array.isArray(rawAdd)) throw badRequest("Added products must be a list.");
  const addErrors = {};
  const seen = new Set();
  const add = rawAdd.map((item, index) => {
    const sku = normalizeSku(item?.sku);
    const qty = Number(item?.qty);
    const line = { sku, qty };
    if (!sku) addErrors[`add.${index}`] = "Product code is missing.";
    else if (seen.has(sku)) addErrors[`add.${index}`] = `${sku} is added twice.`;
    else if (!Number.isInteger(qty) || qty < 1 || qty > MAX_LINE_QTY) addErrors[`add.${index}`] = `Quantity for ${sku} must be a whole number of at least 1.`;
    seen.add(sku);
    if (item?.unitPrice !== undefined && item.unitPrice !== null && item.unitPrice !== "") {
      if (!isPaise(item.unitPrice)) addErrors[`add.${index}`] = `Price for ${sku} must be a valid amount.`;
      else line.unitPrice = item.unitPrice;
    }
    if (item?.gstRate !== undefined && item.gstRate !== null && item.gstRate !== "") {
      const rate = Number(item.gstRate);
      if (!GST_RATES.includes(rate)) addErrors[`add.${index}`] = `GST rate for ${sku} is not valid.`;
      else line.gstRate = rate;
    }
    return line;
  });
  if (Object.keys(addErrors).length) throw badRequest("Some added products are not valid.", { fields: addErrors });

  let customer = null;
  if (input?.customer && typeof input.customer === "object") {
    const c = new Validator(input.customer);
    customer = {
      name: c.has("name") ? c.string("name", { required: true, min: 2, max: 100, label: "Name" }) : undefined,
      business: c.has("business") ? c.string("business", { max: 120, label: "Business name" }) : undefined,
      email: c.has("email") ? c.string("email", { max: 120, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, label: "Email" }) : undefined,
      billingAddress: c.has("billingAddress") ? c.string("billingAddress", { max: 500, label: "Billing address" }) : undefined,
      shippingAddress: c.has("shippingAddress") ? c.string("shippingAddress", { max: 500, label: "Shipping address" }) : undefined,
      gstin: c.has("gstin") ? c.string("gstin", { max: 15, transform: s => s.toUpperCase().replace(/\s/g, "") }) : undefined,
      stateCode: c.has("stateCode") ? c.string("stateCode", { max: 2 }) : undefined
    };
    if (Object.keys(c.errors).length) {
      const fields = {};
      for (const [key, message] of Object.entries(c.errors)) fields[`customer.${key}`] = message;
      throw badRequest("Please correct the highlighted fields.", { fields });
    }
  }

  return { reason, requestId, expectedVersion, changes, add, customer };
}

function customerAmendment(current = {}, proposed, { allowGstin = false } = {}) {
  if (!proposed) return { customer: current, changes: {} };
  // GSTIN and state decide who was supplied and which tax applies. They
  // cannot be "corrected" by a note: that needs a full credit note and a
  // new invoice to the right details. A direct edit may fix a mistyped
  // GSTIN; the state (place of supply) stays as issued in both cases.
  for (const key of allowGstin ? ["stateCode"] : ["gstin", "stateCode"]) {
    if (proposed[key] !== undefined && (proposed[key] || "") !== (current[key] || "")) {
      throw badRequest(
        "The customer's GSTIN and state (place of supply) cannot be changed by a correction. Cancel every product with a credit note and issue a new invoice to the correct details.",
        { fields: { [`customer.${key}`]: "Cannot be changed on an issued invoice." } }
      );
    }
  }
  const customer = { ...current };
  const changes = {};
  for (const key of allowGstin ? [...CUSTOMER_FIELDS, "gstin"] : CUSTOMER_FIELDS) {
    if (proposed[key] === undefined) continue;
    if ((proposed[key] || "") === (current[key] || "")) continue;
    changes[key] = { from: current[key] || "", to: proposed[key] || "" };
    customer[key] = proposed[key];
  }
  return { customer, changes };
}

/* ---------------------------------------------------------
   CONTEXT + PLAN (shared by preview and save)
--------------------------------------------------------- */

const RESERVED = ["confirmed", "processing"];
const DELIVERED = ["dispatched", "completed"];

// mode "correction": credit / debit notes against a paid invoice.
// mode "edit": the owner rewrites the invoice itself (see editInvoice).
async function prepare(reader, invoiceId, input, { forWrite, mode = "correction" }) {
  const edit = mode === "edit";
  const parsed = parseCorrectionInput(input, { forWrite });

  // ---- reads
  const invoiceRef = invoices().doc(invoiceId);
  const snap = await reader.get(invoiceRef);
  if (!snap.exists) throw notFound("Invoice not found.");
  const invoice = { id: snap.id, ...snap.data() };
  const version = edit ? invoice.editVersion || 0 : invoice.correctionVersion || 0;

  const existing = forWrite
    ? await reader.get(edit ? revisions().doc(`rev-${parsed.requestId}`) : corrections().doc(`corr-${parsed.requestId}`))
    : null;
  if (existing?.exists) return { duplicate: existing };

  if (invoice.status !== "issued") throw conflict(edit ? "Only an active invoice can be edited." : "Only an active invoice can be corrected.");
  if (edit && ((invoice.correctionVersion || 0) > 0 || invoice.creditTotal || invoice.debitTotal)) {
    // The credit / debit notes describe changes to the lines as issued;
    // rewriting those lines would make the notes wrong.
    throw conflict("This invoice already has credit / debit notes. Change it with Make correction instead of editing it.");
  }
  if (!edit && !(invoice.amountPaid > 0) && version === 0) {
    throw conflict("No payment is recorded on this invoice. Unpaid invoices are corrected by cancelling and re-issuing them.");
  }
  if (forWrite && parsed.expectedVersion !== version) {
    throw conflict(edit
      ? "This invoice was changed by someone else while you were editing. Reload it and review the latest figures before editing again."
      : "This invoice was corrected by someone else while you were editing. Reload it and review the latest figures before correcting again.", { currentVersion: version });
  }

  const latest = !edit && invoice.latestCorrectionId ? await reader.get(corrections().doc(invoice.latestCorrectionId)) : null;
  const currentLines = (latest?.exists ? latest.get("after").lines : invoice.lines).map(lineState);
  const currentCustomer = latest?.exists ? latest.get("after").customer : invoice.customer;
  const settings = await getSettings(reader);

  // Additions are only possible for products not already on the invoice.
  const onInvoice = new Set(currentLines.map(line => line.sku));
  const dupes = parsed.add.filter(line => onInvoice.has(line.sku)).map(line => line.sku);
  if (dupes.length) throw badRequest(`${dupes.join(", ")} ${dupes.length > 1 ? "are" : "is"} already on this invoice. Change the quantity of that line instead.`);

  const addEntries = parsed.add.length ? await readProductsBySku(reader, parsed.add) : [];

  const order = invoice.orderId ? await reader.get(db().collection("orders").doc(invoice.orderId)) : null;
  if (invoice.orderId && !order?.exists) throw conflict("The order for this invoice no longer exists.");
  const orderData = order?.exists ? { id: order.id, ...order.data() } : null;
  const reservedOrder = Boolean(orderData && RESERVED.includes(orderData.status));
  if (orderData && !reservedOrder && !DELIVERED.includes(orderData.status)) {
    throw conflict(`An invoice for an order that is "${orderData.status}" cannot be corrected.`);
  }
  const orderItems = reservedOrder ? (await reader.get(order.ref.collection("items"))).docs.map(doc => ({ ref: doc.ref, ...doc.data() })) : [];

  // ---- plan
  const tax = {
    mode: invoice.taxSnapshot?.mode === "gst" ? "gst" : "none",
    pricesIncludeTax: Boolean(invoice.taxSnapshot?.pricesIncludeTax),
    interState: Boolean(invoice.taxSnapshot?.interState),
    defaultRate: settings.defaultGstRate
  };
  for (const entry of addEntries) {
    if (entry.data.status !== "active") throw badRequest(`${entry.data.sku} is not currently offered.`);
    if (!isOrderable(entry.data)) throw badRequest(`${entry.data.sku} is ${availabilityOf(entry.data) === "coming_soon" ? "coming soon" : "out of stock"}.`);
  }
  const added = buildItems(addEntries, { admin: true }).map(item => {
    if (item.unitPrice === null) throw badRequest(`Enter a price for ${item.sku}; it has no catalogue price.`);
    return item;
  });

  const amendment = customerAmendment(currentCustomer, parsed.customer, { allowGstin: edit });
  const currentNet = currentNetOf(invoice);
  const plan = planCorrection({ current: currentLines, changes: parsed.changes, added, tax, roundOff: settings.roundOff, currentNet });
  if (!plan.changes.length && !Object.keys(amendment.changes).length) {
    throw badRequest("Nothing has changed. Change a quantity, price or GST rate, add or cancel a product, or correct the customer's details.");
  }
  if (edit && !plan.after.some(line => line.qty > 0)) {
    throw badRequest("An invoice needs at least one product. To remove every product, delete the invoice instead.");
  }

  // GST: credit notes have a legal deadline (edits issue no notes).
  if (!edit && plan.credit && tax.mode === "gst") {
    const deadline = creditNoteDeadline(invoice.fy);
    if (deadline && Date.now() > deadline.getTime()) {
      throw conflict(`The GST time limit for credit notes against invoice ${invoice.invoiceNo} ended on 30 November ${deadline.getUTCFullYear()}. Consult your accountant before adjusting this invoice.`);
    }
  }

  // Products affected by quantity changes (to reserve, release or deduct).
  const productIds = [...new Set(plan.stockDeltas.filter(d => !d.added).map(d => d.productId))];
  const productSnaps = await Promise.all(productIds.map(id => reader.get(db().collection("products").doc(id))));
  const products = new Map(productSnaps.map(s => [s.id, s]));
  addEntries.forEach(entry => products.set(entry.ref.id, { exists: true, id: entry.ref.id, ref: entry.ref, data: () => entry.data, _data: entry.data }));

  const productData = new Map();
  const getProduct = id => {
    if (!productData.has(id)) {
      const s = products.get(id);
      productData.set(id, s?.exists ? { ref: s.ref, data: s._data || s.data() } : null);
    }
    return productData.get(id);
  };

  // Stock effects, validated now (all reads are done; writes happen later).
  const stockPlan = [];
  const problems = [];
  const availabilityChecks = [];
  for (const d of plan.stockDeltas) {
    const product = getProduct(d.productId);
    if (d.delta > 0) {
      if (!product) { problems.push(`${d.sku} no longer exists, so its quantity cannot be increased.`); continue; }
      if (product.data.status !== "active") { problems.push(`${d.sku} is not currently offered.`); continue; }
      if (!product.data.trackStock && !isOrderable(product.data)) { problems.push(`${d.sku} is ${availabilityOf(product.data) === "coming_soon" ? "coming soon" : "out of stock"}.`); continue; }
    }
    if (reservedOrder) {
      const item = orderItems.find(i => i.productId === d.productId);
      const reserved = item?.reservedQty || 0;
      const tracked = Boolean(product?.data.trackStock);
      // Reservation follows the quantity only where it was reserved (or is new).
      let change = 0;
      if (tracked && (reserved > 0 || d.added)) change = d.delta > 0 ? d.delta : -Math.min(reserved, -d.delta);
      if (change > 0) availabilityChecks.push({ data: product.data, qty: change });
      stockPlan.push({ ...d, action: change > 0 ? "reserve" : change < 0 ? "release" : "none", qty: Math.abs(change), tracked });
    } else if (d.delta > 0) {
      const tracked = Boolean(product?.data.trackStock);
      if (tracked) availabilityChecks.push({ data: product.data, qty: d.delta });
      stockPlan.push({ ...d, action: tracked ? "deduct" : "none", qty: d.delta, tracked });
    } else {
      stockPlan.push({ ...d, action: "await_return", qty: -d.delta, tracked: Boolean(product?.data.trackStock) });
    }
  }
  if (problems.length) throw badRequest(problems.join(" "), { problems });
  assertAvailable(availabilityChecks);

  // Money after the change. A correction adds notes; an edit replaces the
  // invoice totals themselves.
  const projected = edit
    ? { ...invoice, totals: plan.afterTotals }
    : {
      ...invoice,
      creditTotal: (invoice.creditTotal || 0) + plan.creditTotal,
      debitTotal: (invoice.debitTotal || 0) + plan.debitTotal
    };
  const before = invoiceBalance(invoice);
  const afterBalance = invoiceBalance(projected);
  if (afterBalance.refundDue < (invoice.refundPending || 0)) {
    throw conflict(`A pending refund is larger than what would be owed back after this ${edit ? "edit" : "correction"}. Cancel or complete the pending refund first.`);
  }

  const reconciliation = {
    originalTotal: before.originalTotal,
    previousNetTotal: before.netTotal,
    creditNoteTotal: edit ? 0 : plan.creditTotal,
    debitNoteTotal: edit ? 0 : plan.debitTotal,
    adjustment: edit ? afterBalance.netTotal - before.netTotal : plan.netChange,
    correctedTotal: afterBalance.netTotal,
    amountPaid: before.amountPaid,
    refunded: before.refunded,
    netPaid: before.netPaid,
    additionalPayable: afterBalance.balanceDue,
    refundDue: afterBalance.refundDue,
    previousBalanceDue: before.balanceDue,
    previousRefundDue: before.refundDue
  };

  return {
    mode, parsed, invoice, invoiceRef, version, settings, tax, plan, amendment, reconciliation, projected,
    orderData, order, orderItems, reservedOrder, stockPlan, getProduct, currentLines, currentCustomer
  };
}

function previewView(ctx) {
  const { plan, reconciliation, stockPlan, amendment, invoice, tax } = ctx;
  const edit = ctx.mode === "edit";
  return {
    mode: ctx.mode,
    invoiceId: invoice.id,
    invoiceNo: invoice.invoiceNo,
    version: ctx.version,
    taxMode: tax.mode,
    changes: plan.changes,
    customerChanges: amendment.changes,
    creditNote: !edit && plan.credit ? { ...plan.credit, documentTitle: NOTE_TYPES.credit } : null,
    debitNote: !edit && plan.debit ? { ...plan.debit, documentTitle: NOTE_TYPES.debit } : null,
    newTotals: edit ? plan.afterTotals : null,
    reconciliation,
    stock: stockPlan.map(s => ({ sku: s.sku, name: s.name, unit: s.unit, delta: s.delta, action: s.action, qty: s.qty, tracked: s.tracked }))
  };
}

export async function previewCorrection(invoiceId, input) {
  return previewView(await prepare(directReads, invoiceId, input, { forWrite: false }));
}

/* ---------------------------------------------------------
   SAVE
--------------------------------------------------------- */

function noteCounterRef(type, fy) {
  return db().collection("counters").doc(`${type === "credit" ? "creditNotes" : "debitNotes"}-${fy}`);
}

function noteNumber(type, fy, counter) {
  const seq = (counter.exists ? counter.get("seq") : 0) + 1;
  // 15 characters: within the 16-character limit for GST document numbers.
  return { seq, noteNo: `${type === "credit" ? "CN" : "DN"}/${fy}/${String(seq).padStart(4, "0")}` };
}

function orderItemFields(line) {
  return {
    qty: line.qty,
    listPrice: line.listPrice,
    unitPrice: line.unitPrice,
    gstRate: line.gstRate,
    gross: line.gross, discount: line.discount, net: line.net,
    taxable: line.taxable, taxAmount: line.taxAmount,
    cgst: line.cgst, sgst: line.sgst, igst: line.igst, total: line.total
  };
}

/*
  Stock and order-item writes shared by corrections and edits (inside their
  transaction, after every read):
    - reserved orders: reservation follows the quantity difference, and the
      order items follow the invoice so dispatch deducts the right amount
    - goods already handed over: added quantity is deducted now; removed
      quantity waits as a stock return until it is actually received
  `link` is stored on stock returns, `itemLink` on changed order items.
*/
function applyStockChanges(tx, ctx, { actor, stockRef, now, link, itemLink, addedKey }) {
  const { invoice, stockPlan, getProduct, reservedOrder, plan, orderItems, order } = ctx;
  const stockRecords = [];
  const fakeOrder = { id: invoice.orderId, orderNo: invoice.orderNo };
  for (const s of stockPlan) {
    const product = getProduct(s.productId);
    const entry = product ? { ref: product.ref, data: product.data } : null;
    if (s.action === "reserve") reserveInTx(tx, [{ ...entry, qty: s.qty }], fakeOrder, actor, stockRef.reason, { invoiceId: invoice.id, invoiceNo: invoice.invoiceNo });
    if (s.action === "release") releaseInTx(tx, [{ ...entry, reserved: s.qty }], fakeOrder, actor, stockRef.reason, { invoiceId: invoice.id, invoiceNo: invoice.invoiceNo });
    if (s.action === "deduct") deductForCorrectionInTx(tx, [{ ...entry, qty: s.qty }], stockRef, actor);
    let returnId = null;
    if (s.action === "await_return") {
      const returnRef = stockReturns().doc();
      returnId = returnRef.id;
      tx.set(returnRef, {
        invoiceId: invoice.id, invoiceNo: invoice.invoiceNo,
        orderId: invoice.orderId || null, orderNo: invoice.orderNo || null,
        ...link,
        productId: s.productId, sku: s.sku, name: s.name, unit: s.unit || "pcs",
        qty: s.qty, status: "awaiting",
        createdAt: now, createdBy: actor
      });
    }
    stockRecords.push({ productId: s.productId, sku: s.sku, delta: s.delta, action: s.action, qty: s.qty, tracked: s.tracked, returnId });
  }

  // Reserved orders: dispatch reads the order items, so they follow the change.
  let anyReserved = false;
  if (reservedOrder) {
    const byNo = new Map(plan.computedAfter.map(line => [line.lineNo, line]));
    const reservedAfter = new Map(orderItems.map(i => [i.productId, i.reservedQty || 0]));
    let nextItemNo = Math.max(0, ...orderItems.map(i => i.lineNo || 0));
    for (const change of plan.changes) {
      const computed = byNo.get(change.lineNo);
      const planned = stockRecords.find(r => r.productId === change.productId);
      const reservedChange = planned?.action === "reserve" ? planned.qty : planned?.action === "release" ? -planned.qty : 0;
      const item = orderItems.find(i => i.productId === change.productId);
      const reserved = Math.max(0, (item?.reservedQty || 0) + reservedChange);
      reservedAfter.set(change.productId, reserved);
      if (item) {
        tx.update(item.ref, computed
          ? { ...orderItemFields(computed), reservedQty: reserved, cancelledByCorrection: FieldValue.delete(), ...itemLink }
          : { qty: 0, reservedQty: reserved, gross: 0, discount: 0, net: 0, taxable: 0, taxAmount: 0, cgst: 0, sgst: 0, igst: 0, total: 0, cancelledByCorrection: true, ...itemLink });
      } else if (computed) {
        const line = plan.after.find(l => l.lineNo === change.lineNo);
        const product = getProduct(change.productId);
        nextItemNo += 1;
        tx.set(order.ref.collection("items").doc(), {
          lineNo: nextItemNo,
          productId: change.productId, sku: line.sku, name: line.name,
          image: (product?.data.images || [])[0] || "", unit: line.unit, hsn: line.hsn,
          priceSource: "admin",
          ...orderItemFields(computed),
          reservedQty: reserved,
          [addedKey]: Object.values(itemLink)[0]
        });
      }
    }
    anyReserved = [...reservedAfter.values()].some(qty => qty > 0);
  }
  return { stockRecords, anyReserved };
}

export async function createCorrection(invoiceId, input, admin) {
  const actor = actorOf(admin);
  let correctionId;

  await db().runTransaction(async tx => {
    const ctx = await prepare(tx, invoiceId, input, { forWrite: true });
    if (ctx.duplicate) {
      if (ctx.duplicate.get("invoiceId") !== invoiceId) throw conflict("This request ID is already in use.");
      correctionId = ctx.duplicate.id;
      return;
    }
    const {
      parsed, invoice, invoiceRef, version, plan, amendment, reconciliation, projected,
      orderData, order, orderItems, reservedOrder, stockPlan, getProduct, tax, currentLines, currentCustomer
    } = ctx;

    // Remaining reads: note counters.
    const fy = financialYear();
    const counters = {};
    for (const type of ["credit", "debit"]) {
      if (plan[type]) counters[type] = await tx.get(noteCounterRef(type, fy));
    }
    const customerRef = invoice.customerId ? db().collection("customers").doc(invoice.customerId) : null;
    const customerSnap = customerRef ? await tx.get(customerRef) : null;

    // ---- writes
    const ref = corrections().doc(`corr-${parsed.requestId}`);
    correctionId = ref.id;
    const now = FieldValue.serverTimestamp();
    const issuedNotes = {};
    const adjustments = [];

    for (const type of ["credit", "debit"]) {
      const note = plan[type];
      if (!note) continue;
      const { seq, noteNo } = noteNumber(type, fy, counters[type]);
      tx.set(noteCounterRef(type, fy), { seq }, { merge: true });
      const noteRef = notesCol().doc();
      tx.set(noteRef, {
        noteType: type,
        documentTitle: NOTE_TYPES[type],
        noteNo, fy, seq,
        invoiceId: invoice.id,
        invoiceNo: invoice.invoiceNo,
        invoiceDate: iso(invoice.issuedAt),
        orderId: invoice.orderId || null,
        orderNo: invoice.orderNo || null,
        correctionId,
        reason: parsed.reason,
        seller: invoice.seller,
        customer: amendment.customer,
        placeOfSupply: invoice.placeOfSupply || "",
        taxSnapshot: { mode: tax.mode, pricesIncludeTax: tax.pricesIncludeTax, interState: tax.interState },
        lines: note.lines,
        totals: note.totals,
        signedTotal: type === "credit" ? -note.totals.grandTotal : note.totals.grandTotal,
        customerId: invoice.customerId || null,
        status: "issued",
        issuedAt: now,
        issuedBy: actor
      });
      issuedNotes[type] = { id: noteRef.id, noteNo, amount: note.totals.grandTotal };
      adjustments.push({ id: noteRef.id, type, noteNo, amount: note.totals.grandTotal, correctionId, at: Timestamp.now() });
    }

    const label = [issuedNotes.credit?.noteNo, issuedNotes.debit?.noteNo].filter(Boolean).join(", ") || `correction ${version + 1}`;
    const stockRef = { invoiceId: invoice.id, invoiceNo: invoice.invoiceNo, orderId: invoice.orderId || null, orderNo: invoice.orderNo || null, reason: `Invoice ${invoice.invoiceNo} corrected (${label}): ${parsed.reason}` };

    // Stock — exactly once, in this transaction.
    const { stockRecords, anyReserved } = applyStockChanges(tx, ctx, {
      actor, stockRef, now,
      link: { correctionId, creditNoteNo: issuedNotes.credit?.noteNo || null },
      itemLink: { correctionId }, addedKey: "addedByCorrection"
    });

    if (orderData) {
      const orderUpdate = {
        invoiceNetTotal: invoiceBalance(projected).netTotal,
        correctionCount: (orderData.correctionCount || 0) + 1,
        updatedAt: now,
        statusHistory: FieldValue.arrayUnion({ status: orderData.status, at: Timestamp.now(), by: actor.email || actor.uid, note: `Invoice ${invoice.invoiceNo} corrected (${label}): ${parsed.reason}` })
      };
      if (reservedOrder) {
        orderUpdate.totals = plan.afterTotals;
        orderUpdate.stockReserved = anyReserved;
      }
      tx.update(order.ref, orderUpdate);
    }

    tx.set(ref, {
      invoiceId: invoice.id,
      invoiceNo: invoice.invoiceNo,
      orderId: invoice.orderId || null,
      orderNo: invoice.orderNo || null,
      version: version + 1,
      requestId: parsed.requestId,
      reason: parsed.reason,
      // Full state before and after, so every correction can be traced back
      // to the original invoice without reading anything else.
      before: { lines: currentLines, customer: currentCustomer, netTotal: reconciliation.previousNetTotal },
      after: { lines: plan.after, customer: amendment.customer, netTotal: reconciliation.correctedTotal },
      changes: plan.changes,
      customerChanges: amendment.changes,
      creditNote: issuedNotes.credit || null,
      debitNote: issuedNotes.debit || null,
      reconciliation,
      stock: stockRecords,
      fulfilment: reservedOrder ? "reserved" : "delivered",
      createdAt: now,
      createdBy: actor
    });

    tx.update(invoiceRef, {
      correctionVersion: version + 1,
      latestCorrectionId: correctionId,
      creditTotal: projected.creditTotal,
      debitTotal: projected.debitTotal,
      ...balanceFields(projected),
      ...(adjustments.length ? { adjustments: FieldValue.arrayUnion(...adjustments) } : {}),
      lastCorrectedAt: now
    });
    if (customerSnap?.exists && plan.netChange) {
      tx.update(customerRef, { totalBilled: FieldValue.increment(plan.netChange), updatedAt: now });
    }
    tx.set(auditRef(), auditEntry(actor, "invoice.correct", "invoice", invoice.id, {
      invoiceNo: invoice.invoiceNo, correctionId, version: version + 1, reason: parsed.reason,
      creditNote: issuedNotes.credit?.noteNo || null, debitNote: issuedNotes.debit?.noteNo || null,
      adjustment: plan.netChange,
      changes: plan.changes.map(c => ({ sku: c.sku, type: c.type, from: c.from, to: c.to })),
      customerChanges: amendment.changes
    }));
  });

  const [invoice, correction] = await Promise.all([getInvoice(invoiceId), getCorrection(correctionId)]);
  return { invoice, correction };
}

/* ---------------------------------------------------------
   EDIT (owner): rewrite an issued invoice's lines, prices, GST rates or
   customer details directly. The invoice keeps its number and payments.
   Before anything changes, the full previous version is saved in
   invoiceRevisions, so every edit can be traced and the old figures read.
   Stock follows the same rules as corrections (difference only, exactly
   once; removed goods come back only through a received stock return).
   Not available once credit / debit notes exist — those describe the
   lines as issued.
--------------------------------------------------------- */

function invoiceLine(line) {
  return {
    lineNo: line.lineNo, productId: line.productId, sku: line.sku, name: line.name,
    hsn: line.hsn || "", unit: line.unit || "pcs", qty: line.qty,
    listPrice: line.listPrice, unitPrice: line.unitPrice,
    gross: line.gross, discount: line.discount, taxable: line.taxable, gstRate: line.gstRate,
    cgst: line.cgst, sgst: line.sgst, igst: line.igst, taxAmount: line.taxAmount, total: line.total
  };
}

export async function previewEdit(invoiceId, input) {
  return previewView(await prepare(directReads, invoiceId, input, { forWrite: false, mode: "edit" }));
}

export async function editInvoice(invoiceId, input, admin) {
  const actor = actorOf(admin);
  let revisionId;

  await db().runTransaction(async tx => {
    const ctx = await prepare(tx, invoiceId, input, { forWrite: true, mode: "edit" });
    if (ctx.duplicate) {
      if (ctx.duplicate.get("invoiceId") !== invoiceId) throw conflict("This request ID is already in use.");
      revisionId = ctx.duplicate.id;
      return;
    }
    const { parsed, invoice, invoiceRef, version, plan, amendment, reconciliation, projected, orderData, order, reservedOrder, stockPlan } = ctx;
    const customerRef = invoice.customerId ? db().collection("customers").doc(invoice.customerId) : null;
    const customerSnap = customerRef ? await tx.get(customerRef) : null;

    // ---- writes
    const ref = revisions().doc(`rev-${parsed.requestId}`);
    revisionId = ref.id;
    const now = FieldValue.serverTimestamp();
    const stockRef = { invoiceId: invoice.id, invoiceNo: invoice.invoiceNo, orderId: invoice.orderId || null, orderNo: invoice.orderNo || null, reason: `Invoice ${invoice.invoiceNo} edited: ${parsed.reason}` };
    const { stockRecords, anyReserved } = applyStockChanges(tx, ctx, {
      actor, stockRef, now, link: { revisionId }, itemLink: { revisionId }, addedKey: "addedByEdit"
    });

    // Offline sales: keep the record of deducted stock in step, so a later
    // cancellation or deletion puts back exactly what is still out.
    const update = {};
    if (invoice.source === "offline") {
      const deducted = new Map((invoice.stockDeducted || []).map(d => [d.productId, { ...d }]));
      for (const s of stockPlan) {
        if (!s.tracked) continue;
        const entry = deducted.get(s.productId) || { productId: s.productId, sku: s.sku, qty: 0 };
        if (s.action === "deduct") entry.qty += s.qty;
        if (s.action === "await_return") entry.qty = Math.max(0, entry.qty - s.qty);
        deducted.set(s.productId, entry);
      }
      update.stockDeducted = [...deducted.values()].filter(d => d.qty > 0);
    }

    const newLines = plan.computedAfter.map(invoiceLine);
    const newTotal = plan.afterTotals.grandTotal;
    const diff = newTotal - invoice.totals.grandTotal;

    tx.set(ref, {
      invoiceId: invoice.id,
      invoiceNo: invoice.invoiceNo,
      orderId: invoice.orderId || null,
      orderNo: invoice.orderNo || null,
      version: version + 1,
      requestId: parsed.requestId,
      reason: parsed.reason,
      // The complete invoice content before this edit.
      before: { lines: invoice.lines, totals: invoice.totals, customer: invoice.customer, stockDeducted: invoice.stockDeducted || null },
      after: { lines: newLines, totals: plan.afterTotals, customer: amendment.customer },
      changes: plan.changes,
      customerChanges: amendment.changes,
      reconciliation,
      amountPaid: invoice.amountPaid || 0,
      stock: stockRecords,
      createdAt: now,
      createdBy: actor
    });

    tx.update(invoiceRef, {
      lines: newLines,
      totals: plan.afterTotals,
      customer: amendment.customer,
      ...update,
      editVersion: version + 1,
      lastEditedAt: now,
      lastEditedBy: actor,
      ...balanceFields(projected)
    });

    if (orderData) {
      const orderUpdate = {
        invoiceNetTotal: newTotal,
        updatedAt: now,
        statusHistory: FieldValue.arrayUnion({ status: orderData.status, at: Timestamp.now(), by: actor.email || actor.uid, note: `Invoice ${invoice.invoiceNo} edited: ${parsed.reason}` })
      };
      if (reservedOrder) {
        orderUpdate.totals = plan.afterTotals;
        orderUpdate.stockReserved = anyReserved;
      }
      tx.update(order.ref, orderUpdate);
    }
    if (customerSnap?.exists && diff) {
      tx.update(customerRef, { totalBilled: FieldValue.increment(diff), updatedAt: now });
    }
    tx.set(auditRef(), auditEntry(actor, "invoice.edit", "invoice", invoice.id, {
      invoiceNo: invoice.invoiceNo, revisionId, version: version + 1, reason: parsed.reason,
      totalBefore: invoice.totals.grandTotal, totalAfter: newTotal,
      changes: plan.changes.map(c => ({ sku: c.sku, type: c.type, from: c.from, to: c.to })),
      customerChanges: amendment.changes
    }));
  });

  const [invoice, revision] = await Promise.all([getInvoice(invoiceId), revisions().doc(revisionId).get()]);
  return { invoice, revision: revision.exists ? revisionView(revision) : null };
}

/* ---------------------------------------------------------
   DELETE (owner): any invoice, active or cancelled.
   A full copy of the invoice, its payments and refunds is kept in
   deletedInvoices first. For an active invoice:
     - recorded payments are voided (kept, marked "Invoice deleted")
     - pending refunds are cancelled
     - customer totals are reversed
     - an offline sale puts back the stock it still has out
     - the order is released so a new invoice can be issued from it
   Not available once credit / debit notes exist: those are separate
   numbered documents that refer to this invoice.
--------------------------------------------------------- */

export async function deleteInvoice(id, input, admin) {
  const actor = actorOf(admin);
  const v = new Validator(input);
  const reason = v.string("reason", { required: true, min: 3, max: 300, label: "Reason" });
  v.assert();

  const ref = invoices().doc(id);
  await db().runTransaction(async tx => {
    // ---- reads
    const snap = await tx.get(ref);
    if (!snap.exists) throw notFound("Invoice not found. It may already have been deleted.");
    const invoice = snap.data();
    const [paymentSnap, refundSnap] = await Promise.all([
      tx.get(db().collection("payments").where("invoiceId", "==", id)),
      tx.get(refunds().where("invoiceId", "==", id))
    ]);
    const active = invoice.status === "issued";
    const customerRef = invoice.customerId ? db().collection("customers").doc(invoice.customerId) : null;
    const customer = customerRef && active ? await tx.get(customerRef) : null;
    const orderRef = invoice.orderId ? db().collection("orders").doc(invoice.orderId) : null;
    const order = orderRef ? await tx.get(orderRef) : null;
    const restock = active && invoice.source === "offline" ? invoice.stockDeducted || [] : [];
    const productSnaps = await Promise.all(restock.map(line => tx.get(db().collection("products").doc(line.productId))));

    if ((invoice.correctionVersion || 0) > 0 || invoice.creditTotal || invoice.debitTotal) {
      throw conflict("Credit / debit notes have been issued against this invoice, so it cannot be deleted. Change it with Make correction instead.");
    }

    // ---- writes
    const now = FieldValue.serverTimestamp();
    const payments = paymentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const refundList = refundSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    tx.set(deletedInvoices().doc(id), {
      invoice, payments, refunds: refundList, reason,
      wasActive: active, deletedAt: now, deletedBy: actor
    });

    if (active) {
      for (const p of payments) {
        if (p.status === "void") continue;
        tx.update(db().collection("payments").doc(p.id), { status: "void", voidReason: `Invoice deleted: ${reason}`, voidedAt: now, voidedBy: actor });
      }
      for (const r of refundList) {
        if (r.status !== "pending") continue;
        tx.update(refunds().doc(r.id), { status: "cancelled", cancelReason: `Invoice deleted: ${reason}`, cancelledAt: now, cancelledBy: actor });
      }
      if (customer?.exists) {
        const netPaid = (invoice.amountPaid || 0) - (invoice.refundedAmount || 0);
        tx.update(customerRef, {
          totalBilled: FieldValue.increment(-invoiceBalance(invoice).netTotal),
          ...(netPaid ? { totalPaid: FieldValue.increment(-netPaid) } : {}),
          updatedAt: now
        });
      }
      restoreSaleInTx(
        tx,
        restock.map((line, i) => productSnaps[i].exists ? { ref: productSnaps[i].ref, data: productSnaps[i].data(), qty: line.qty } : null).filter(Boolean),
        { id, invoiceNo: invoice.invoiceNo },
        actor,
        `Offline invoice ${invoice.invoiceNo} deleted: ${reason}`
      );
    }
    if (order?.exists && order.get("invoiceId") === id) {
      tx.update(orderRef, {
        invoiceId: null,
        invoiceNo: null,
        invoiceNetTotal: FieldValue.delete(),
        previousInvoice: { id, invoiceNo: invoice.invoiceNo, deleted: true },
        updatedAt: now
      });
    }
    tx.delete(ref);
    tx.set(auditRef(), auditEntry(actor, "invoice.delete", "invoice", id, {
      invoiceNo: invoice.invoiceNo, reason, wasActive: active,
      grandTotal: invoice.totals?.grandTotal ?? null, amountPaid: invoice.amountPaid || 0,
      paymentsVoided: active ? payments.filter(p => p.status !== "void").length : 0
    }));
  });
  return { deleted: true };
}

/* ---------------------------------------------------------
   READ
--------------------------------------------------------- */

function revisionView(doc) {
  const data = doc.data();
  return { id: doc.id, ...data, createdAt: iso(data.createdAt) };
}

function correctionView(doc) {
  const data = doc.data();
  return { id: doc.id, ...data, createdAt: iso(data.createdAt) };
}

export function noteView(doc) {
  const data = doc.data();
  return { id: doc.id, ...data, issuedAt: iso(data.issuedAt) };
}

function refundView(doc) {
  const data = doc.data();
  return { id: doc.id, ...data, requestedAt: iso(data.requestedAt), completedAt: iso(data.completedAt), cancelledAt: iso(data.cancelledAt) };
}

function returnView(doc) {
  const data = doc.data();
  return { id: doc.id, ...data, createdAt: iso(data.createdAt), receivedAt: iso(data.receivedAt) };
}

export async function getCorrection(id) {
  const snap = await corrections().doc(id).get();
  if (!snap.exists) throw notFound("Correction not found.");
  return correctionView(snap);
}

export async function getNote(id) {
  const snap = await notesCol().doc(id).get();
  if (!snap.exists) throw notFound("Credit / debit note not found.");
  return noteView(snap);
}

// Everything linked to one invoice, oldest first. Equality filters only, so
// no composite index is needed.
export async function invoiceRecords(invoiceId) {
  const [c, n, r, s, e] = await Promise.all([
    corrections().where("invoiceId", "==", invoiceId).get(),
    notesCol().where("invoiceId", "==", invoiceId).get(),
    refunds().where("invoiceId", "==", invoiceId).get(),
    stockReturns().where("invoiceId", "==", invoiceId).get(),
    revisions().where("invoiceId", "==", invoiceId).get()
  ]);
  const byDate = key => (a, b) => String(a[key]).localeCompare(String(b[key]));
  return {
    revisions: e.docs.map(revisionView).sort((a, b) => a.version - b.version),
    corrections: c.docs.map(correctionView).sort((a, b) => a.version - b.version),
    adjustmentNotes: n.docs.map(noteView).sort(byDate("issuedAt")),
    refunds: r.docs.map(refundView).sort(byDate("requestedAt")),
    stockReturns: s.docs.map(returnView).sort(byDate("createdAt"))
  };
}

/* ---------------------------------------------------------
   REFUNDS
   pending   -> money is owed back; nothing has been paid yet
   completed -> the owner confirms it was actually paid (method, date,
                reference). Only now does it reduce what the customer paid.
   cancelled -> not going ahead (e.g. the customer took store credit)
--------------------------------------------------------- */

export async function createRefund(invoiceId, input, admin) {
  const actor = actorOf(admin);
  const v = new Validator(input);
  const amount = v.money("amount", { required: true, label: "Refund amount" });
  const reason = v.string("reason", { required: true, min: 3, max: 300, label: "Reason" });
  const requestId = v.string("requestId", { required: true, max: 64, pattern: REQUEST_ID, label: "Request ID" });
  if (amount === 0) v.fail("amount", "Refund amount must be more than zero.");
  v.assert();

  const ref = refunds().doc(`refund-${requestId}`);
  const invoiceRef = invoices().doc(invoiceId);
  await db().runTransaction(async tx => {
    const existing = await tx.get(ref);
    if (existing.exists) {
      if (existing.get("invoiceId") !== invoiceId) throw conflict("This request ID is already in use.");
      return; // repeated submit: the first refund stands, nothing is added
    }
    const snap = await tx.get(invoiceRef);
    if (!snap.exists) throw notFound("Invoice not found.");
    const invoice = snap.data();
    if (invoice.status !== "issued") throw conflict("Refunds can only be recorded on an active invoice.");
    const balance = invoiceBalance(invoice);
    if (amount > balance.refundAvailable) {
      const message = balance.refundAvailable
        ? `Only ${rupees(balance.refundAvailable)} can still be refunded on this invoice${balance.refundPending ? ` (${rupees(balance.refundPending)} is already awaiting refund)` : ""}.`
        : "Nothing is owed back to the customer on this invoice.";
      throw badRequest(message, { fields: { amount: message } });
    }
    tx.set(ref, {
      invoiceId, invoiceNo: invoice.invoiceNo, orderId: invoice.orderId || null, customerId: invoice.customerId || null,
      correctionId: invoice.latestCorrectionId || null,
      amount, reason, status: "pending", requestId,
      requestedAt: FieldValue.serverTimestamp(), requestedBy: actor
    });
    tx.update(invoiceRef, { refundPending: (invoice.refundPending || 0) + amount });
    tx.set(auditRef(), auditEntry(actor, "refund.create", "invoice", invoiceId, { invoiceNo: invoice.invoiceNo, refundId: ref.id, amount, reason }));
  });
  return getInvoice(invoiceId);
}

export async function completeRefund(refundId, input, admin) {
  const actor = actorOf(admin);
  const v = new Validator(input);
  const method = v.oneOf("method", Object.keys(PAYMENT_METHODS), { required: true, label: "Refund method" });
  const reference = v.string("reference", { max: 120, label: "Reference" });
  const note = v.string("note", { max: 300 });
  const date = v.string("date", { required: true, pattern: /^\d{4}-\d{2}-\d{2}$/, label: "Refund date" });
  if (method && method !== "cash" && !reference) v.fail("reference", "Enter the transaction reference for this refund.");
  if (date && date > new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10)) v.fail("date", "A refund cannot be recorded with a future date.");
  if (input?.confirmProcessed !== true) v.fail("confirmProcessed", "Confirm that the money has actually been paid back to the customer.");
  v.assert();

  const ref = refunds().doc(refundId);
  let invoiceId;
  await db().runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw notFound("Refund not found.");
    const refund = snap.data();
    invoiceId = refund.invoiceId;
    const invoiceRef = invoices().doc(refund.invoiceId);
    const invoiceSnap = await tx.get(invoiceRef);
    const customerRef = refund.customerId ? db().collection("customers").doc(refund.customerId) : null;
    const customer = customerRef ? await tx.get(customerRef) : null;

    if (refund.status === "completed") throw conflict("This refund is already recorded as paid.");
    if (refund.status !== "pending") throw conflict("This refund was cancelled.");
    const invoice = invoiceSnap.data();
    // A later correction may have reduced what is owed back.
    if (refund.amount > invoiceBalance(invoice).refundDue) {
      throw conflict("This refund is now more than what is owed back to the customer (the invoice was corrected after it was created). Cancel it and create a new refund for the correct amount.");
    }

    const updated = {
      ...invoice,
      refundedAmount: (invoice.refundedAmount || 0) + refund.amount,
      refundPending: Math.max(0, (invoice.refundPending || 0) - refund.amount)
    };
    tx.update(ref, { status: "completed", method, reference, note, date, completedAt: FieldValue.serverTimestamp(), completedBy: actor });
    tx.update(invoiceRef, { refundedAmount: updated.refundedAmount, refundPending: updated.refundPending, ...balanceFields(updated) });
    if (customer?.exists) tx.update(customerRef, { totalPaid: FieldValue.increment(-refund.amount), updatedAt: FieldValue.serverTimestamp() });
    tx.set(auditRef(), auditEntry(actor, "refund.complete", "invoice", refund.invoiceId, { invoiceNo: refund.invoiceNo, refundId, amount: refund.amount, method, reference, date }));
  });
  return getInvoice(invoiceId);
}

export async function cancelRefund(refundId, input, admin) {
  const actor = actorOf(admin);
  const v = new Validator(input);
  const reason = v.string("reason", { required: true, min: 3, max: 300, label: "Reason" });
  v.assert();

  const ref = refunds().doc(refundId);
  let invoiceId;
  await db().runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw notFound("Refund not found.");
    const refund = snap.data();
    invoiceId = refund.invoiceId;
    const invoiceRef = invoices().doc(refund.invoiceId);
    const invoiceSnap = await tx.get(invoiceRef);
    if (refund.status !== "pending") throw conflict(refund.status === "completed" ? "A refund that was paid cannot be cancelled." : "This refund is already cancelled.");
    tx.update(ref, { status: "cancelled", cancelReason: reason, cancelledAt: FieldValue.serverTimestamp(), cancelledBy: actor });
    tx.update(invoiceRef, { refundPending: Math.max(0, (invoiceSnap.get("refundPending") || 0) - refund.amount) });
    tx.set(auditRef(), auditEntry(actor, "refund.cancel", "invoice", refund.invoiceId, { invoiceNo: refund.invoiceNo, refundId, amount: refund.amount, reason }));
  });
  return getInvoice(invoiceId);
}

/* ---------------------------------------------------------
   STOCK RETURNS (goods taken off an invoice after hand-over)
   Received once: restocked (sellable), damaged (recorded, not sellable)
   or not returned. Separate from refunds: money and goods move separately.
--------------------------------------------------------- */

const RETURN_OUTCOMES = ["restocked", "damaged", "not_returned"];

export async function receiveStockReturn(returnId, input, admin) {
  const actor = actorOf(admin);
  const v = new Validator(input);
  const outcome = v.oneOf("outcome", RETURN_OUTCOMES, { required: true, label: "Outcome" });
  const note = v.string("note", { max: 300 });
  if (outcome && outcome !== "restocked" && !note) v.fail("note", "Add a note explaining the condition or why the goods were not returned.");
  v.assert();

  const ref = stockReturns().doc(returnId);
  let invoiceId;
  await db().runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw notFound("Stock return not found.");
    const record = snap.data();
    invoiceId = record.invoiceId;
    const productRef = db().collection("products").doc(record.productId);
    const product = await tx.get(productRef);
    if (record.status !== "awaiting") throw conflict("This return has already been processed.");
    if (outcome === "restocked" && !product.exists) throw conflict(`${record.sku} no longer exists, so it cannot be restocked. Record it as damaged or not returned.`);

    const ctx = { invoiceId: record.invoiceId, invoiceNo: record.invoiceNo, orderId: record.orderId, orderNo: record.orderNo, reason: `Return of ${record.qty} ${record.unit} from invoice ${record.invoiceNo}${note ? `: ${note}` : ""}` };
    let restocked = 0;
    if (outcome !== "not_returned" && product.exists && product.get("trackStock")) {
      receiveReturnInTx(tx, productRef, product.data(), record.qty, { restock: outcome === "restocked" }, ctx, actor);
      if (outcome === "restocked") restocked = record.qty;
    }
    tx.update(ref, { status: outcome, note, restockedQty: restocked, receivedAt: FieldValue.serverTimestamp(), receivedBy: actor });
    tx.set(auditRef(), auditEntry(actor, `stock_return.${outcome}`, "invoice", record.invoiceId, { invoiceNo: record.invoiceNo, returnId, sku: record.sku, qty: record.qty, restocked, note }));
  });
  return getInvoice(invoiceId);
}
