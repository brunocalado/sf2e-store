/*!
 * SF2e Store
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { CATEGORIES, MODULE_ID, RARITIES, TABS, TOOLKIT_ID } from "./constants.js";
import { confirm } from "./helpers.js";
import { createStore, deleteStore, getActiveId, getStores, restoreStores, updateStore } from "./stores.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Edits everything about a store except its exceptions, which are made on the rows of the store itself. */
export class StoreEditor extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-editor`,
    classes: [MODULE_ID, TOOLKIT_ID, "sf-window", "themed", "theme-dark", "store-editor"],
    tag: "form",
    window: { title: "Store Editor", icon: "fa-solid fa-store" },
    // Wide enough for the five buttons of the footer in one line.
    position: { width: 720 },
    form: { handler: this.prototype._onSave, closeOnSubmit: true },
    actions: {
      newStore: this.prototype._onNew,
      duplicateStore: this.prototype._onDuplicate,
      deleteStore: this.prototype._onDelete,
      restoreStores: this.prototype._onRestore
    }
  };

  static PARTS = {
    form: { template: `modules/${MODULE_ID}/templates/store-editor/form.hbs` }
  };

  static #instance = null;

  /** Opens the client's one editor on the active store. */
  static open() {
    this.#instance ??= new this();
    return this.#instance.#edit(getActiveId());
  }

  #id = null;

  #edit(id) {
    this.#id = id;
    return this.render({ force: true });
  }

  /** @override */
  async _prepareContext(options) {
    const stores = getStores();
    const store = stores[this.#id];
    return Object.assign(await super._prepareContext(options), {
      store,
      sellPercent: Math.round(store.sellRate * 100),
      salePercent: Math.round(store.saleDiscount * 100),
      tabs: Object.entries(TABS).map(([tab, label]) => ({
        label,
        categories: Object.entries(CATEGORIES)
          .filter(([, category]) => category.tab === tab)
          .map(([id, category]) => ({ id, label: category.label, checked: store.categories.includes(id) }))
      })),
      rarities: RARITIES.map((id) => ({
        id,
        label: game.i18n.localize(CONFIG.PF2E.rarityTraits[id]),
        checked: store.rarities.includes(id)
      })),
      isLast: Object.keys(stores).length === 1
    });
  }

  /** An error thrown here is shown by the core, which then keeps the window open. */
  async _onSave(event, form) {
    const { name, maxLevel, multiplier, sellPercent, salePercent } = form.elements;
    const checked = (group) => [...form.querySelectorAll(`[name="${group}"]:checked`)].map((input) => input.value);
    const edited = {
      name: name.value.trim(),
      categories: checked("categories"),
      rarities: checked("rarities"),
      maxLevel: maxLevel.valueAsNumber,
      multiplier: multiplier.valueAsNumber,
      sellRate: sellPercent.valueAsNumber / 100,
      saleDiscount: salePercent.valueAsNumber / 100
    };
    await updateStore(this.#id, (store) => Object.assign(store, edited));
  }

  async _onNew() {
    this.#edit(await createStore());
  }

  async _onDuplicate() {
    this.#edit(await createStore({ copyOf: this.#id }));
  }

  async _onDelete() {
    const { name } = getStores()[this.#id];
    const lost = `"${name}" is deleted with its prices, sales and hidden items.`;
    if (!(await confirm("Delete store", "Delete store", lost))) return;
    await deleteStore(this.#id);
    this.#edit(getActiveId());
  }

  async _onRestore() {
    const lost = "The five ready-made stores go back to how they came, and everything you changed in them is lost. "
      + "The stores you created stay as they are.";
    if (!(await confirm("Restore ready-made stores", "Restore stores", lost))) return;
    await restoreStores();
    this.#edit(this.#id);
  }
}
