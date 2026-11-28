import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { availabilityOf, isOrderable, parseProductInput } from "../../server/products.js";
import { HttpError } from "../../server/http.js";

test("parseProductInput validates create fields including openingStock, GST, MOQ and prices", () => {
  const { fields, newCategoryName } = parseProductInput({
    sku: "oss_901",
    name: "  Glass Jar 500ml  ",
    categoryId: "home-and-kitchen",
    price: "150",
    salePrice: "120",
    gstRate: 18,
    minQty: 6,
    openingStock: 24,
    unit: "pcs",
    status: "active"
  });
  assert.equal(newCategoryName, "");
  assert.equal(fields.sku, "OSS_901");
  assert.equal(fields.name, "Glass Jar 500ml");
  assert.equal(fields.price, 15000);
  assert.equal(fields.salePrice, 12000);
  assert.equal(fields.gstRate, 18);
  assert.equal(fields.minQty, 6);
  assert.equal(fields.openingStock, 24);
  assert.equal(fields.unit, "pcs");
  assert.equal(fields.status, "active");
});

test("parseProductInput rejects missing required fields, bad salePrice, bad MOQ and negative openingStock", () => {
  assert.throws(
    () => parseProductInput({ sku: "OSS_902", name: "", categoryId: "" }),
    err => err instanceof HttpError && err.status === 400 && Boolean(err.details?.fields?.name && err.details?.fields?.categoryId)
  );

  assert.throws(
    () => parseProductInput({ sku: "OSS_902", name: "Item", categoryId: "cat", price: 1000, salePrice: 1200 }),
    err => err instanceof HttpError && err.status === 400 && Boolean(err.details?.fields?.salePrice)
  );

  assert.throws(
    () => parseProductInput({ sku: "OSS_902", name: "Item", categoryId: "cat", minQty: 0, openingStock: -5, gstRate: 7 }),
    err => err instanceof HttpError && err.status === 400 && Boolean(err.details?.fields?.minQty && err.details?.fields?.openingStock && err.details?.fields?.gstRate)
  );
});

test("parseProductInput partial mode ignores openingStock and validates only provided fields", () => {
  const { fields } = parseProductInput({ name: "Updated Name", openingStock: 50 }, { partial: true });
  assert.deepEqual(fields, { name: "Updated Name" });
});

test("availabilityOf and isOrderable handle tracked stock and archived/inactive statuses", () => {
  assert.equal(availabilityOf({ trackStock: true, stockQty: 10, reservedQty: 3, lowStockThreshold: 8 }), "low_stock");
  assert.equal(availabilityOf({ trackStock: true, stockQty: 2, reservedQty: 2 }), "out_of_stock");
  assert.equal(isOrderable({ status: "active", trackStock: true, stockQty: 5, reservedQty: 1 }), true);
  assert.equal(isOrderable({ status: "inactive", trackStock: true, stockQty: 5, reservedQty: 1 }), false);
  assert.equal(isOrderable({ status: "archived", trackStock: false, manualStatus: "in_stock" }), false);
});

test("DELETE /admin/products/:id is registered as OWNER-only in router", () => {
  const router = fs.readFileSync(new URL("../../server/router.js", import.meta.url), "utf8");
  assert.match(router, /add\("DELETE", "\/admin\/products\/:id",[^\n]*OWNER\);/);
});
