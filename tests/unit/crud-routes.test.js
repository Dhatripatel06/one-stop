import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseCustomer } from "../../server/customers.js";
import { HttpError } from "../../server/http.js";

test("parseCustomer validates required name and phone on customer creation", () => {
  const c = parseCustomer({ name: "  Asha Traders ", phone: "98765 43210", email: "asha@example.com" });
  assert.equal(c.name, "Asha Traders");
  assert.equal(c.phone, "919876543210");
  assert.equal(c.email, "asha@example.com");

  assert.throws(
    () => parseCustomer({ name: "A", phone: "123" }),
    err => err instanceof HttpError && err.status === 400 && Boolean(err.details?.fields?.name && err.details?.fields?.phone)
  );
});

test("router registers full CRUD endpoints with OWNER-only deletes", () => {
  const router = fs.readFileSync(new URL("../../server/router.js", import.meta.url), "utf8");
  for (const pattern of [
    /add\("POST", "\/admin\/products",[^\n]*A\);/,
    /add\("PATCH", "\/admin\/products\/:id",[^\n]*A\);/,
    /add\("DELETE", "\/admin\/products\/:id",[^\n]*OWNER\);/,
    /add\("POST", "\/admin\/categories",[^\n]*A\);/,
    /add\("PATCH", "\/admin\/categories\/:id",[^\n]*A\);/,
    /add\("DELETE", "\/admin\/categories\/:id",[^\n]*OWNER\);/,
    /add\("POST", "\/admin\/customers",[^\n]*A\);/,
    /add\("PATCH", "\/admin\/customers\/:id",[^\n]*A\);/,
    /add\("DELETE", "\/admin\/customers\/:id",[^\n]*OWNER\);/,
    /add\("POST", "\/admin\/orders",[^\n]*A\);/,
    /add\("PATCH", "\/admin\/orders\/:id",[^\n]*A\);/,
    /add\("DELETE", "\/admin\/orders\/:id",[^\n]*OWNER\);/,
    /add\("DELETE", "\/admin\/invoices\/:id",[^\n]*OWNER\);/
  ]) {
    assert.match(router, pattern);
  }
});
