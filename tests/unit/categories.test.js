import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { categoryIdFor, parseCategoryInput } from "../../server/categories.js";
import { HttpError } from "../../server/http.js";

test("categoryIdFor generates clean slugs for top-level and subcategories", () => {
  assert.equal(categoryIdFor("Home & Kitchen"), "home-and-kitchen");
  assert.equal(categoryIdFor("Flasks", "home-and-kitchen"), "home-and-kitchen--flasks");
});

test("parseCategoryInput validates required name, sortOrder, archived and partial updates", () => {
  const valid = parseCategoryInput({
    name: "  Drinkware  ",
    description: "Bottles & flasks",
    parentId: "",
    sortOrder: "5",
    archived: false
  });
  assert.deepEqual(valid, {
    name: "Drinkware",
    description: "Bottles & flasks",
    parentId: null,
    sortOrder: 5,
    archived: false
  });

  assert.throws(
    () => parseCategoryInput({ name: "   " }),
    err => err instanceof HttpError && err.status === 400 && Boolean(err.details?.fields?.name)
  );

  assert.throws(
    () => parseCategoryInput({ name: "Test", sortOrder: -1 }),
    err => err instanceof HttpError && err.status === 400 && Boolean(err.details?.fields?.sortOrder)
  );

  const partial = parseCategoryInput({ sortOrder: null, archived: true }, { partial: true });
  assert.deepEqual(partial, { sortOrder: 9999, archived: true });
});

test("DELETE /admin/categories/:id is registered as OWNER-only in router", () => {
  const router = fs.readFileSync(new URL("../../server/router.js", import.meta.url), "utf8");
  assert.match(router, /add\("DELETE", "\/admin\/categories\/:id",[^\n]*OWNER\);/);
});

test("storefront filters products by both categoryId and subcategoryId", () => {
  const appJs = fs.readFileSync(new URL("../../app.js", import.meta.url), "utf8");
  assert.match(appJs, /product\.categoryId !== state\.category && product\.subcategoryId !== state\.category/);
});
