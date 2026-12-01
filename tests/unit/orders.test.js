import { test } from "node:test";
import assert from "node:assert/strict";
import { parseItems, validateOrderable } from "../../server/orders.js";
import { HttpError } from "../../server/http.js";

test("parseItems requires whole number qty >= 1 and ignores MOQ", () => {
  const items = parseItems([{ sku: "oss_001", qty: 1 }]);
  assert.deepEqual(items, [{ sku: "OSS_001", qty: 1 }]);

  for (const bad of [0, -2, 1.5, "abc"]) {
    assert.throws(
      () => parseItems([{ sku: "OSS_001", qty: bad }]),
      err => err instanceof HttpError && err.status === 400
    );
  }
});

test("validateOrderable allows qty below minQty while enforcing active status, availability and stock", () => {
  const activeProduct = {
    sku: "OSS_010",
    name: "Jar",
    status: "active",
    trackStock: true,
    stockQty: 5,
    reservedQty: 0,
    minQty: 10,
    unit: "pcs"
  };

  // Qty 1 is allowed even though minQty is 10
  assert.doesNotThrow(() => validateOrderable([{ data: activeProduct, line: { sku: "OSS_010", qty: 1 } }]));

  // Inactive product is still rejected
  assert.throws(
    () => validateOrderable([{ data: { ...activeProduct, status: "inactive" }, line: { sku: "OSS_010", qty: 1 } }]),
    err => err instanceof HttpError && err.status === 400
  );

  // Insufficient stock is still rejected
  assert.throws(
    () => validateOrderable([{ data: activeProduct, line: { sku: "OSS_010", qty: 6 } }]),
    err => err instanceof HttpError && err.status === 409
  );
});
