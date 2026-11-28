/* =========================================================
   CATEGORIES & SUBCATEGORIES
   A subcategory is a category document with parentId set.
   Category IDs are slugs derived from the name at creation time.
========================================================= */

import { db, FieldValue } from "./firebase.js";
import { Validator } from "./validate.js";
import { badRequest, conflict, notFound } from "./http.js";
import { auditEntry, auditRef } from "./audit.js";
import { actorOf } from "./auth.js";

const categories = () => db().collection("categories");

function normalizeName(name) {
  return String(name || "").trim().toLowerCase();
}

export function categoryIdFor(name, parentId) {
  const slug = String(name).toLowerCase().normalize("NFKD")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "category";
  return parentId ? `${parentId}--${slug}` : slug;
}

function view(doc, counts = {}) {
  const data = doc.data();
  return {
    id: doc.id,
    name: data.name,
    description: data.description || "",
    parentId: data.parentId || null,
    sortOrder: data.sortOrder ?? 9999,
    archived: Boolean(data.archived),
    productCount: counts[doc.id] || 0
  };
}

async function commitBatched(ops) {
  for (let i = 0; i < ops.length; i += 450) {
    const batch = db().batch();
    for (const op of ops.slice(i, i + 450)) op(batch);
    await batch.commit();
  }
}

export function parseCategoryInput(input, { partial = false } = {}) {
  const v = new Validator(input);
  const out = {};
  const want = field => !partial || v.has(field);

  if (want("name")) out.name = v.string("name", { required: true, max: 80, label: "Category name" });
  if (want("description")) out.description = v.string("description", { max: 500, label: "Description" });
  if (want("parentId")) out.parentId = v.string("parentId", { max: 80, label: "Parent category" }) || null;
  if (want("sortOrder")) out.sortOrder = v.int("sortOrder", { min: 0, max: 100000, nullable: true, label: "Display order" }) ?? 9999;
  if (want("archived")) out.archived = v.bool("archived", false);

  v.assert();
  return out;
}

async function productCounts({ activeOnly }) {
  const query = activeOnly
    ? db().collection("products").where("status", "==", "active")
    : db().collection("products").where("status", "in", ["active", "inactive"]);
  const snap = await query.select("categoryId", "subcategoryId").get();
  const counts = {};
  for (const doc of snap.docs) {
    const { categoryId, subcategoryId } = doc.data();
    if (categoryId) counts[categoryId] = (counts[categoryId] || 0) + 1;
    if (subcategoryId) counts[subcategoryId] = (counts[subcategoryId] || 0) + 1;
  }
  return counts;
}

function sortCategories(list) {
  return list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export async function listPublicCategories() {
  const [snap, counts] = await Promise.all([categories().get(), productCounts({ activeOnly: true })]);
  return sortCategories(snap.docs.map(doc => view(doc, counts)))
    .filter(category => !category.archived && category.productCount > 0);
}

export async function listAdminCategories() {
  const [snap, counts] = await Promise.all([categories().get(), productCounts({ activeOnly: false })]);
  return sortCategories(snap.docs.map(doc => view(doc, counts)));
}

/* ---------------------------------------------------------
   Transaction helper used when a product form creates a
   category on the fly. Performs reads only; returns a write
   function the caller runs after all reads are complete.
--------------------------------------------------------- */

export async function prepareCategoryInTx(tx, name, parentId, actor) {
  const clean = String(name || "").trim().slice(0, 80);
  if (!clean) throw badRequest("Category name is required.");
  const id = categoryIdFor(clean, parentId);
  const ref = categories().doc(id);
  const snap = await tx.get(ref);

  if (snap.exists) {
    return { category: { id, name: snap.get("name") }, write: () => {} };
  }

  return {
    category: { id, name: clean },
    write: () => {
      tx.set(ref, {
        name: clean,
        description: "",
        parentId: parentId || null,
        sortOrder: 9999,
        archived: false,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      });
      tx.set(auditRef(), auditEntry(actor, "category.create", "category", id, { name: clean, parentId: parentId || null }));
    }
  };
}

/* ---------------------------------------------------------
   ADMIN WRITES
--------------------------------------------------------- */

export async function createCategory(input, admin) {
  const { name, description, parentId, sortOrder, archived } = parseCategoryInput(input);
  const actor = actorOf(admin);
  let createdId = categoryIdFor(name, parentId);

  await db().runTransaction(async tx => {
    const [siblings, parent] = await Promise.all([
      tx.get(categories().where("parentId", "==", parentId)),
      parentId ? tx.get(categories().doc(parentId)) : Promise.resolve(null)
    ]);

    if (parentId && (!parent.exists || parent.get("parentId"))) {
      throw badRequest("Parent category not found.", { fields: { parentId: "Choose a top-level category." } });
    }
    if (parentId && parent.get("archived") && !archived) {
      throw badRequest("Parent category is archived.", { fields: { parentId: "Restore the parent category first, or create this subcategory as archived." } });
    }

    const dup = siblings.docs.find(doc => normalizeName(doc.get("name")) === normalizeName(name));
    if (dup) {
      throw conflict("A category with this name already exists.", { fields: { name: "This category already exists." } });
    }

    // If a renamed category still holds the base slug, pick a unique suffix.
    const baseId = createdId;
    let suffix = 1;
    while (true) {
      const candidateRef = categories().doc(createdId);
      const snap = await tx.get(candidateRef);
      if (!snap.exists) break;
      suffix += 1;
      createdId = `${baseId.slice(0, 110)}-${suffix}`;
    }

    const ref = categories().doc(createdId);
    tx.set(ref, {
      name,
      description,
      parentId,
      sortOrder,
      archived,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    });
    tx.set(auditRef(), auditEntry(actor, "category.create", "category", createdId, { name, parentId, sortOrder, archived }));
  });

  return { id: createdId, name, description, parentId, sortOrder, archived, productCount: 0 };
}

export async function updateCategory(id, input, admin) {
  const fields = parseCategoryInput(input, { partial: true });
  const actor = actorOf(admin);
  const ref = categories().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw notFound("Category not found.");

  const current = snap.data();
  const prevParentId = current.parentId || null;
  const nextParentId = fields.parentId !== undefined ? fields.parentId : prevParentId;
  const nextName = fields.name !== undefined ? fields.name : current.name;
  const nextArchived = fields.archived !== undefined ? fields.archived : Boolean(current.archived);
  const parentChanged = fields.parentId !== undefined && nextParentId !== prevParentId;

  if (nextParentId === id) {
    throw badRequest("A category cannot be its own parent.", { fields: { parentId: "Choose a different parent category." } });
  }

  let nextParentSnap = null;
  if (nextParentId) {
    nextParentSnap = await categories().doc(nextParentId).get();
    if (!nextParentSnap.exists || nextParentSnap.get("parentId")) {
      throw badRequest("Parent category not found.", { fields: { parentId: "Choose a top-level category." } });
    }
    if (nextParentSnap.get("archived") && !nextArchived) {
      throw badRequest("Parent category is archived.", { fields: { parentId: "Restore the parent category first, or archive this subcategory." } });
    }
  }

  // Check duplicate name at the target level.
  const siblings = await categories().where("parentId", "==", nextParentId).get();
  const dup = siblings.docs.find(doc => doc.id !== id && normalizeName(doc.get("name")) === normalizeName(nextName));
  if (dup) {
    throw conflict("A category with this name already exists.", { fields: { name: "This category already exists." } });
  }

  const children = !prevParentId ? await categories().where("parentId", "==", id).get() : { docs: [] };
  if (parentChanged && !prevParentId && nextParentId && children.docs.length > 0) {
    throw conflict("Move or delete this category's subcategories before making it a subcategory.", {
      fields: { parentId: "This category has subcategories." }
    });
  }

  // If archiving via update, enforce the same safety checks as archiveCategory.
  if (nextArchived && !current.archived) {
    if (!nextParentId && children.docs.some(doc => !doc.get("archived"))) {
      throw conflict("Archive or move this category's subcategories first.");
    }
    const field = prevParentId ? "subcategoryId" : "categoryId";
    const inUse = await db().collection("products").where(field, "==", id).get();
    const liveProducts = inUse.docs.filter(doc => doc.get("status") !== "archived");
    if (liveProducts.length) {
      throw conflict(`${liveProducts.length} product(s) still use this category. Reassign them first.`, { productCount: liveProducts.length });
    }
  }

  const update = { updatedAt: FieldValue.serverTimestamp() };
  if (fields.name !== undefined) update.name = fields.name;
  if (fields.description !== undefined) update.description = fields.description;
  if (fields.parentId !== undefined) update.parentId = fields.parentId;
  if (fields.sortOrder !== undefined) update.sortOrder = fields.sortOrder;
  if (fields.archived !== undefined) update.archived = fields.archived;

  const ops = [batch => batch.update(ref, update)];

  // Keep denormalised category fields on products in sync. Order and invoice
  // snapshots are deliberately left untouched.
  const nameChanged = fields.name !== undefined && fields.name !== current.name;
  if (parentChanged || nameChanged) {
    const prevField = prevParentId ? "subcategoryId" : "categoryId";
    const affected = await db().collection("products").where(prevField, "==", id).get();
    const parentName = nextParentSnap ? nextParentSnap.get("name") : "";
    for (const doc of affected.docs) {
      if (!parentChanged) {
        const nameField = prevParentId ? "subcategoryName" : "categoryName";
        ops.push(batch => batch.update(doc.ref, { [nameField]: nextName }));
      } else if (!prevParentId && nextParentId) {
        // Top-level -> subcategory
        ops.push(batch => batch.update(doc.ref, {
          categoryId: nextParentId,
          categoryName: parentName,
          subcategoryId: id,
          subcategoryName: nextName
        }));
      } else if (prevParentId && !nextParentId) {
        // Subcategory -> top-level
        ops.push(batch => batch.update(doc.ref, {
          categoryId: id,
          categoryName: nextName,
          subcategoryId: null,
          subcategoryName: ""
        }));
      } else {
        // Subcategory -> different parent
        ops.push(batch => batch.update(doc.ref, {
          categoryId: nextParentId,
          categoryName: parentName,
          subcategoryId: id,
          subcategoryName: nextName
        }));
      }
    }
  }

  ops.push(batch => batch.set(auditRef(), auditEntry(actor, "category.update", "category", id, {
    name: nextName,
    description: fields.description,
    parentId: nextParentId,
    sortOrder: fields.sortOrder,
    archived: nextArchived
  })));

  await commitBatched(ops);
  const updated = await ref.get();
  return view(updated);
}

export async function reorderCategories(input, admin) {
  const ids = Array.isArray(input?.ids) ? input.ids.map(String) : null;
  if (!ids || !ids.length || ids.length > 500) throw badRequest("Provide the category IDs in their new order.");
  const batch = db().batch();
  ids.forEach((id, index) => batch.update(categories().doc(id), { sortOrder: index }));
  batch.set(auditRef(), auditEntry(actorOf(admin), "category.reorder", "category", "*", { ids }));
  await batch.commit();
  return { ok: true };
}

async function resolveReassignTarget(reassignTo, excludeId, isSub) {
  const targetSnap = await categories().doc(reassignTo).get();
  if (!targetSnap.exists || targetSnap.get("archived") || reassignTo === excludeId) {
    throw badRequest("Choose a valid category to move products into.");
  }
  if (Boolean(targetSnap.get("parentId")) !== isSub) {
    throw badRequest("Products must move to a category of the same level.");
  }
  let parentName = "";
  const targetParentId = targetSnap.get("parentId") || null;
  if (targetParentId) {
    const parentSnap = await categories().doc(targetParentId).get();
    parentName = parentSnap.exists ? parentSnap.get("name") : "";
  }
  return { id: targetSnap.id, name: targetSnap.get("name"), parentId: targetParentId, parentName };
}

// Archiving requires that no active/inactive product still uses the category,
// unless a reassignment target is supplied.
export async function archiveCategory(id, input, admin) {
  const actor = actorOf(admin);
  const reassignTo = input?.reassignTo ? String(input.reassignTo) : null;
  const ref = categories().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw notFound("Category not found.");
  const isSub = Boolean(snap.get("parentId"));
  const field = isSub ? "subcategoryId" : "categoryId";

  const [inUse, children] = await Promise.all([
    db().collection("products").where(field, "==", id).get(),
    isSub ? Promise.resolve({ empty: true, docs: [] }) : categories().where("parentId", "==", id).get()
  ]);
  const liveProducts = inUse.docs.filter(doc => doc.get("status") !== "archived");

  if (!isSub && children.docs.some(doc => !doc.get("archived"))) {
    throw conflict("Archive or move this category's subcategories first.");
  }

  let target = null;
  if (liveProducts.length) {
    if (!reassignTo) {
      throw conflict(`${liveProducts.length} product(s) still use this category. Reassign them first.`, { productCount: liveProducts.length });
    }
    target = await resolveReassignTarget(reassignTo, id, isSub);
  }

  const ops = [];
  for (const doc of liveProducts) {
    ops.push(batch => batch.update(doc.ref, isSub
      ? { categoryId: target.parentId, categoryName: target.parentName, subcategoryId: target.id, subcategoryName: target.name }
      : { categoryId: target.id, categoryName: target.name, subcategoryId: null, subcategoryName: "" }));
  }
  ops.push(batch => batch.update(ref, { archived: true, updatedAt: FieldValue.serverTimestamp() }));
  ops.push(batch => batch.set(auditRef(), auditEntry(actor, "category.archive", "category", id, { reassignedTo: target?.id || null, moved: liveProducts.length })));
  await commitBatched(ops);
  return { archived: true, moved: liveProducts.length };
}

export async function restoreCategory(id, admin) {
  const ref = categories().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw notFound("Category not found.");
  const parentId = snap.get("parentId");
  if (parentId) {
    const parentSnap = await categories().doc(parentId).get();
    if (parentSnap.exists && parentSnap.get("archived")) {
      throw conflict("Restore the parent category first.");
    }
  }
  await ref.update({ archived: false, updatedAt: FieldValue.serverTimestamp() });
  await auditRef().set(auditEntry(actorOf(admin), "category.restore", "category", id, {}));
  return { archived: false };
}

/* ---------------------------------------------------------
   DELETE (Owner-only, safe deletion)
   Refuses if subcategories exist, or if products are assigned
   without a valid reassignment target. Historical orders and
   invoices store item snapshots and are preserved untouched.
--------------------------------------------------------- */

export async function deleteCategory(id, input, admin) {
  const actor = actorOf(admin);
  const reassignTo = input?.reassignTo ? String(input.reassignTo) : null;
  const ref = categories().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw notFound("Category not found.");

  const isSub = Boolean(snap.get("parentId"));
  const field = isSub ? "subcategoryId" : "categoryId";

  const [inUse, children] = await Promise.all([
    db().collection("products").where(field, "==", id).get(),
    isSub ? Promise.resolve({ docs: [] }) : categories().where("parentId", "==", id).get()
  ]);

  if (!isSub && children.docs.length > 0) {
    throw conflict("Delete or move this category's subcategories first.", { subcategoryCount: children.docs.length });
  }

  let target = null;
  if (inUse.docs.length > 0) {
    if (!reassignTo) {
      throw conflict(
        `${inUse.docs.length} product(s) are assigned to this category. Move them to another category first, or archive this category instead.`,
        { productCount: inUse.docs.length }
      );
    }
    target = await resolveReassignTarget(reassignTo, id, isSub);
  }

  const ops = [];
  for (const doc of inUse.docs) {
    ops.push(batch => batch.update(doc.ref, isSub
      ? { categoryId: target.parentId, categoryName: target.parentName, subcategoryId: target.id, subcategoryName: target.name }
      : { categoryId: target.id, categoryName: target.name, subcategoryId: null, subcategoryName: "" }));
  }
  ops.push(batch => batch.delete(ref));
  ops.push(batch => batch.set(auditRef(), auditEntry(actor, "category.delete", "category", id, {
    name: snap.get("name"),
    reassignedTo: target?.id || null,
    moved: inUse.docs.length
  })));
  await commitBatched(ops);
  return { deleted: true, moved: inUse.docs.length };
}
