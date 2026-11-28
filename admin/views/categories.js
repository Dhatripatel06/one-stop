/* Categories — create, edit, subcategories, reorder, archive, safe delete. */

import { api } from "../api.js";
import { errorState, esc, field, openModal, selectField, setBusy, showFormErrors, toast, toastError } from "../ui.js";

export async function render(el, ctx) {
  let categories;
  try {
    categories = await api.get("/admin/categories");
  } catch (error) {
    el.innerHTML = errorState(error, () => render(el, ctx));
    return;
  }
  if (!ctx.isCurrent()) return;

  const isOwner = ctx.admin?.role === "owner";
  const tops = categories.filter(c => !c.parentId);
  const childrenOf = id => categories.filter(c => c.parentId === id);
  const byId = new Map(categories.map(c => [c.id, c]));
  const reload = () => render(el, ctx);

  const actionButtons = (c, { isTop = false, index = 0 } = {}) => `
    ${isTop ? `
      <button class="btn btn-ghost btn-sm" type="button" data-move="${index}" data-dir="-1" ${index === 0 ? "disabled" : ""} aria-label="Move ${esc(c.name)} up">↑</button>
      <button class="btn btn-ghost btn-sm" type="button" data-move="${index}" data-dir="1" ${index === tops.length - 1 ? "disabled" : ""} aria-label="Move ${esc(c.name)} down">↓</button>
      <button class="btn btn-outline btn-sm" type="button" data-sub="${esc(c.id)}">+ Sub</button>
    ` : ""}
    <button class="btn btn-outline btn-sm" type="button" data-edit="${esc(c.id)}">Edit</button>
    ${c.archived
      ? `<button class="btn btn-outline btn-sm" type="button" data-restore="${esc(c.id)}">Restore</button>`
      : `<button class="btn btn-outline btn-sm" type="button" data-archive="${esc(c.id)}">Archive</button>`}
    ${isOwner ? `<button class="btn btn-danger btn-sm" type="button" data-delete="${esc(c.id)}">Delete</button>` : ""}`;

  const renderRow = (c, { isTop = false, index = 0 } = {}) => {
    const parent = c.parentId ? byId.get(c.parentId) : null;
    return `
      <tr class="${isTop ? "" : "cat-sub-row"}">
        <td class="cell-main">
          <div style="${isTop ? "" : "padding-left:16px"}">
            ${isTop ? "" : '<span class="muted" aria-hidden="true">↳ </span>'}<strong class="name">${esc(c.name)}</strong>
            ${c.description ? `<div class="muted small">${esc(c.description)}</div>` : ""}
          </div>
        </td>
        <td data-label="Parent">${parent ? esc(parent.name) : '<span class="muted">Top-level</span>'}</td>
        <td data-label="Products" class="right num">${c.productCount}</td>
        <td data-label="Status">${c.archived ? '<span class="badge red">Archived</span>' : '<span class="badge green">Active</span>'}</td>
        <td data-label="Actions" class="right">
          <div style="display:inline-flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
            ${actionButtons(c, { isTop, index })}
          </div>
        </td>
      </tr>`;
  };

  const rowsHtml = tops.flatMap((c, i) => [
    renderRow(c, { isTop: true, index: i }),
    ...childrenOf(c.id).map(s => renderRow(s))
  ]).join("");

  // Also show any orphaned subcategories defensively if parent was somehow missing.
  const orphans = categories.filter(c => c.parentId && !byId.has(c.parentId));
  const allRowsHtml = rowsHtml + orphans.map(c => renderRow(c)).join("");

  el.innerHTML = `<div id="cat-root">
    <div class="page-head">
      <div><h1>Categories</h1><p>Order here controls the order on the website. Archived categories are hidden from customers and new products.</p></div>
      <div class="page-actions"><button class="btn btn-primary" type="button" data-create>+ New category</button></div>
    </div>
    <section class="card">
      <div class="table-wrap"><table class="table responsive">
        <thead><tr><th>Category</th><th>Parent</th><th class="right">Products</th><th>Status</th><th class="right">Actions</th></tr></thead>
        <tbody>${allRowsHtml || '<tr><td colspan="5"><div class="empty">No categories yet.</div></td></tr>'}</tbody>
      </table></div>
    </section></div>`;

  const formModal = ({ title, category = null, parentId = null }) => {
    const hasChildren = category ? childrenOf(category.id).length > 0 : false;
    const eligibleParents = tops.filter(c => (!category || c.id !== category.id) && (!c.archived || c.id === (category?.parentId || parentId)));
    const initialParentId = category ? (category.parentId || "") : (parentId || "");
    const initialSort = category && category.sortOrder !== 9999 ? String(category.sortOrder) : "";
    const initialArchived = String(Boolean(category?.archived));

    const modal = openModal({
      title,
      size: "narrow",
      body: `<form id="cat-form" novalidate><div class="form-grid">
        ${field({ name: "name", label: "Name", value: category?.name || "", required: true, full: true, attrs: 'maxlength="80"' })}
        ${field({ name: "description", label: "Description", value: category?.description || "", type: "textarea", full: true, attrs: 'maxlength="500" rows="3"' })}
        ${selectField({
          name: "parentId",
          label: "Parent category",
          value: initialParentId,
          full: true,
          options: [["", "None (top-level category)"], ...eligibleParents.map(c => [c.id, c.name])],
          attrs: hasChildren ? "disabled" : "",
          hint: hasChildren ? "Move or delete subcategories before changing this category's parent." : "Leave as None for a top-level category."
        })}
        ${field({
          name: "sortOrder",
          label: "Display order",
          value: initialSort,
          type: "number",
          attrs: 'min="0" step="1" placeholder="Auto"',
          hint: "Lower numbers appear first."
        })}
        ${selectField({
          name: "archived",
          label: "Status",
          value: initialArchived,
          options: [["false", "Active — shown on website"], ["true", "Archived — hidden"]]
        })}
        </div><div class="notice error" id="cat-error" hidden style="margin-top:12px"></div></form>`,
      foot: '<button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-primary" type="submit" form="cat-form" id="cat-save">Save</button>'
    });
    modal.$("#cat-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = e.target.elements;
      const button = modal.$("#cat-save");
      setBusy(button, true);
      const payload = {
        name: f.name.value,
        description: f.description.value,
        parentId: hasChildren ? null : (f.parentId.value || null),
        sortOrder: f.sortOrder.value === "" ? null : f.sortOrder.value,
        archived: f.archived.value === "true"
      };
      try {
        if (category) await api.patch(`/admin/categories/${encodeURIComponent(category.id)}`, payload);
        else await api.post("/admin/categories", payload);
        toast("Category saved.", "success");
        modal.close();
        reload();
      } catch (error) {
        showFormErrors(e.target, error);
        modal.$("#cat-error").textContent = error.message;
        modal.$("#cat-error").hidden = false;
        setBusy(button, false);
      }
    });
    modal.$('[name="name"]').focus();
  };

  const archive = async category => {
    const sameLevel = categories.filter(c => !c.archived && c.id !== category.id && Boolean(c.parentId) === Boolean(category.parentId) && (!category.parentId || c.parentId === category.parentId));
    const modal = openModal({
      title: `Archive “${category.name}”?`,
      size: "narrow",
      body: `<form id="arch-form">
        <p style="margin-top:0">${category.productCount ? `<strong>${category.productCount}</strong> product(s) use this category. Choose where to move them. Products are never deleted.` : "No products use this category. It will be hidden from the website."}</p>
        ${category.productCount ? selectField({ name: "reassignTo", label: "Move products to", full: true, options: [["", "Choose a category"], ...sameLevel.map(c => [c.id, c.name])] }) : ""}
        <div class="notice error" id="arch-error" hidden style="margin-top:12px"></div></form>`,
      foot: '<button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-danger" type="submit" form="arch-form" id="arch-save">Archive</button>'
    });
    modal.$("#arch-form").addEventListener("submit", async e => {
      e.preventDefault();
      const reassignTo = e.target.elements.reassignTo?.value || null;
      if (category.productCount && !reassignTo) {
        modal.$("#arch-error").textContent = "Choose a category to move the products into.";
        modal.$("#arch-error").hidden = false;
        return;
      }
      setBusy(modal.$("#arch-save"), true);
      try {
        const result = await api.post(`/admin/categories/${encodeURIComponent(category.id)}/archive`, { reassignTo });
        toast(`Category archived${result.moved ? `; ${result.moved} product(s) moved` : ""}.`, "success");
        modal.close();
        reload();
      } catch (error) {
        modal.$("#arch-error").textContent = error.message;
        modal.$("#arch-error").hidden = false;
        setBusy(modal.$("#arch-save"), false);
      }
    });
  };

  const remove = async category => {
    const subs = childrenOf(category.id);
    const sameLevel = categories.filter(c => !c.archived && c.id !== category.id && Boolean(c.parentId) === Boolean(category.parentId));

    if (subs.length > 0) {
      const modal = openModal({
        title: `Cannot delete “${category.name}”`,
        size: "narrow",
        body: `<p style="margin-top:0">This category has <strong>${subs.length}</strong> subcategory(ies). Delete or move its subcategories first, or archive it instead.</p>`,
        foot: `<button class="btn btn-outline" type="button" data-close>Close</button>${!category.archived ? '<button class="btn btn-primary" type="button" id="del-arch">Archive instead</button>' : ""}`
      });
      modal.$("#del-arch")?.addEventListener("click", () => { modal.close(); archive(category); });
      return;
    }

    const hasProducts = category.productCount > 0;
    const modal = openModal({
      title: `Delete “${category.name}”?`,
      size: "narrow",
      body: `<form id="del-form" novalidate>
        <p style="margin-top:0">${hasProducts
          ? `<strong>${category.productCount}</strong> product(s) are assigned to this category. To avoid orphaning products, choose another category to move them into before deleting — or archive this category instead.`
          : "No products are assigned to this category. Historical order and invoice records are preserved. This action cannot be undone."}</p>
        ${hasProducts ? (sameLevel.length
          ? selectField({ name: "reassignTo", label: "Move products to", full: true, options: [["", "Choose a category"], ...sameLevel.map(c => [c.id, c.parentId ? `${byId.get(c.parentId)?.name || ""} / ${c.name}` : c.name])] })
          : '<div class="notice warn">No other active category at this level is available to move products into. Create another category or archive this one instead.</div>') : ""}
        <label class="check full" style="margin-top:12px"><input type="checkbox" name="confirmDelete"> I understand this permanently deletes “${esc(category.name)}”.</label>
        <div class="notice error" id="del-error" hidden style="margin-top:12px"></div></form>`,
      foot: `<button class="btn btn-outline" type="button" data-close>Cancel</button>
        ${!category.archived ? '<button class="btn btn-outline" type="button" id="del-arch">Archive instead</button>' : ""}
        <button class="btn btn-danger" type="submit" form="del-form" id="del-save" ${hasProducts && !sameLevel.length ? "disabled" : ""}>Delete permanently</button>`
    });

    modal.$("#del-arch")?.addEventListener("click", () => { modal.close(); archive(category); });
    modal.$("#del-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = e.target.elements;
      const errBox = modal.$("#del-error");
      const reassignTo = f.reassignTo?.value || null;
      if (hasProducts && !reassignTo) {
        errBox.textContent = "Choose a category to move the products into.";
        errBox.hidden = false;
        return;
      }
      if (!f.confirmDelete.checked) {
        errBox.textContent = "Please confirm permanent deletion.";
        errBox.hidden = false;
        return;
      }
      errBox.hidden = true;
      setBusy(modal.$("#del-save"), true);
      try {
        const result = await api.del(`/admin/categories/${encodeURIComponent(category.id)}`, reassignTo ? { reassignTo } : {});
        toast(`Category deleted${result.moved ? `; ${result.moved} product(s) moved` : ""}.`, "success");
        modal.close();
        reload();
      } catch (error) {
        errBox.textContent = error.message;
        errBox.hidden = false;
        setBusy(modal.$("#del-save"), false);
      }
    });
  };

  el.querySelector("#cat-root").addEventListener("click", async e => {
    const t = e.target.closest("button");
    if (!t) return;
    const find = id => categories.find(c => c.id === id);
    if (t.matches("[data-create]")) formModal({ title: "New category" });
    else if (t.dataset.sub) formModal({ title: `New subcategory in ${find(t.dataset.sub).name}`, parentId: t.dataset.sub });
    else if (t.dataset.edit) formModal({ title: "Edit category", category: find(t.dataset.edit) });
    else if (t.dataset.archive) archive(find(t.dataset.archive));
    else if (t.dataset.delete) remove(find(t.dataset.delete));
    else if (t.dataset.restore) {
      try { await api.post(`/admin/categories/${encodeURIComponent(t.dataset.restore)}/restore`); toast("Category restored."); reload(); }
      catch (error) { toastError(error); }
    } else if (t.dataset.move !== undefined) {
      const ids = tops.map(c => c.id);
      const i = Number(t.dataset.move);
      const j = i + Number(t.dataset.dir);
      [ids[i], ids[j]] = [ids[j], ids[i]];
      t.disabled = true;
      try { await api.post("/admin/categories/reorder", { ids }); reload(); }
      catch (error) { toastError(error); t.disabled = false; }
    }
  });
}
