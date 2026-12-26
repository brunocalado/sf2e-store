/*!
 * SF2e Store
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { categoryOfOwned, getCatalog, getOptionDocument } from "./catalog.js";
import { CATEGORIES, EVERYONE, INVENTORY_TAB, MODULE_ID, SETTINGS, TABS, TOOLKIT_ID } from "./constants.js";
import { confirm, formatCredits } from "./helpers.js";
import { StoreEditor } from "./store-editor.js";
import {
  closeStore, getActiveId, getActiveStore, getAudience, getStores, getTarget, offer, showStore, updateStore
} from "./stores.js";
import { buy, canSell, hasContents, saleValue, sell, sellRate } from "./trade.js";
import { askQuantity, closeTradeDialog } from "./trade-dialog.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const { renderTemplate } = foundry.applications.handlebars;

const TEMPLATES = `modules/${MODULE_ID}/templates/store`;
const ROW_TEMPLATE = `${TEMPLATES}/row.hbs`;
const INVENTORY_LABEL = "My Inventory";

export class StoreApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: MODULE_ID,
    classes: [MODULE_ID, TOOLKIT_ID, "sf-window", "themed", "theme-dark", "store-app"],
    window: { title: "SF2e Store", icon: "fa-solid fa-store", resizable: true },
    position: { width: 950, height: 700 },
    actions: {
      showTab: this.prototype._onShowTab,
      clearSearch: this.prototype._onClearSearch,
      openItem: this.prototype._onOpenItem,
      buy: this.prototype._onBuy,
      sell: this.prototype._onSell,
      showStore: this.prototype._onShowStore,
      closeStore: this.prototype._onCloseStore,
      editStore: () => StoreEditor.open(),
      toggleSale: this.prototype._onToggleSale,
      toggleHidden: this.prototype._onToggleHidden,
      resetRow: this.prototype._onResetRow,
      hideListed: this.prototype._onHideListed,
      showListed: this.prototype._onShowListed
    }
  };

  static PARTS = {
    header: { template: `${TEMPLATES}/header.hbs` },
    tabs: { template: `${TEMPLATES}/tabs.hbs` },
    filters: { template: `${TEMPLATES}/filters.hbs` },
    rows: { template: `${TEMPLATES}/rows.hbs`, templates: [ROW_TEMPLATE], scrollable: [""] }
  };

  static #instance = null;

  /** Opens the client's one store window, or brings it to the front. */
  static open() {
    this.#instance ??= new this();
    return this.#instance.render({ force: true });
  }

  static close() {
    return this.#instance?.close();
  }

  /** Shows what changed in the store, without touching the filters the user may be typing in. */
  static refresh() {
    if (this.#instance?.rendered) this.#instance.render({ parts: ["header", "tabs", "rows"] });
  }

  /** @type {Map<string, object> | null} Null while the index is being fetched. */
  #catalog = null;

  #tab = "weapons";
  #search = "";
  #levels = { min: null, max: null };
  #affordable = false;

  /** Who the GM's Show button shows the store to. */
  #target = EVERYONE;

  /** Whether the GM chose a target and has not shown the store to it yet. */
  #picked = false;

  /** Row key -> the grade picked in its selector. */
  #grades = new Map();

  /** Option key -> the unsaved document of a generated grade, so that a second click reuses its sheet. */
  #previews = new Map();

  /** Whether a purchase or a sale is running. Each one ends before the next starts. */
  #trading = false;

  /** Hook name -> id, while the window is open. */
  #hooks = new Map();

  #renderRows = foundry.utils.debounce(() => this.rendered && this.render({ parts: ["rows"] }), 100);
  #renderTrader = foundry.utils.debounce(() => this.rendered && this.render({ parts: ["header", "rows"] }), 100);

  /** Who buys and sells: the character of a player. The GM edits the store instead of buying from it. */
  get actor() {
    const actor = game.user.isGM ? null : game.user.character;
    return actor?.isOwner && actor.inventory ? actor : null;
  }

  /** @override */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    if (!this.#catalog) this.#load();
    for (const hook of ["createItem", "updateItem", "deleteItem"]) {
      this.#hooks.set(hook, Hooks.on(hook, (item) => {
        if (item.actor && item.actor === this.actor) this.#renderTrader();
      }));
    }
    this.#hooks.set("updateUser", Hooks.on("updateUser", (user, changes) => {
      if (user.isSelf && "character" in changes) this.render();
    }));
  }

  /** @override */
  _onClose(options) {
    super._onClose(options);
    closeTradeDialog();
    for (const [hook, id] of this.#hooks) Hooks.off(hook, id);
    this.#hooks.clear();
  }

  /** Not awaited by the render, so that the window shows up at once with its loading line. */
  async #load() {
    try {
      this.#catalog = await getCatalog();
    } catch (error) {
      console.error(error);
      ui.notifications.error("SF2e Store: the equipment compendium could not be loaded. Reopen the store to retry.");
      return;
    }
    if (this.rendered) this.render({ parts: ["tabs", "rows"] });
  }

  /** @override */
  async _prepareContext(options) {
    const { actor } = this;
    const tabs = this.#prepareTabs();
    if (tabs.length && !tabs.some(([id]) => id === this.#tab)) this.#tab = tabs[0][0];
    return Object.assign(await super._prepareContext(options), {
      gm: game.user.isGM ? this.#prepareGMHeader() : null,
      storeName: getActiveStore().name,
      trader: actor && { name: actor.name, credits: formatCredits(actor.inventory.currency.credits) },
      search: this.#search,
      levels: this.#levels,
      affordable: this.#affordable,
      tabs: tabs.map(([id, label]) => ({ id, label, active: id === this.#tab }))
    });
  }

  /** @override */
  async _preparePartContext(partId, context, options) {
    await super._preparePartContext(partId, context, options);
    if (partId === "rows") {
      context.loading = !this.#catalog;
      context.sections = this.#catalog ? this.#prepareSections() : [];
      context.empty = !this.#search && this.#tab === INVENTORY_TAB ? "Nothing here that the store buys." : "No item matches.";
    }
    return context;
  }

  #prepareGMHeader() {
    // The store may have been shown by a macro or by another GM. A choice still waiting for its Show stays.
    if (!this.#picked) this.#target = getTarget() || this.#target;
    const players = game.users.filter((user) => !user.isGM).map(({ id, name }) => ({ id, name }));
    const active = getActiveId();
    return {
      stores: Object.entries(getStores()).map(([id, { name }]) => ({ id, name, selected: id === active })),
      targets: [{ id: EVERYONE, name: "Everyone" }, ...players].map((target) => {
        return { ...target, selected: target.id === this.#target };
      }),
      audience: getAudience()
    };
  }

  /** The tabs with something in them. While the catalog loads, those of the categories the store has. */
  #prepareTabs() {
    const store = getActiveStore();
    const categories = this.#catalog
      ? [...this.#catalog.values()].filter((row) => this.#offer(row).length).map((row) => row.category)
      : store.categories;
    const filled = new Set(categories.map((category) => CATEGORIES[category].tab));
    const tabs = Object.entries(TABS).filter(([id]) => filled.has(id));
    if (this.#canTrade) tabs.push([INVENTORY_TAB, INVENTORY_LABEL]);
    return tabs;
  }

  #offer(row) {
    return offer(row, getActiveStore(), { gm: game.user.isGM });
  }

  /** Whether the store buys from this user. */
  get #canTrade() {
    return !!this.actor && getActiveStore().sellRate > 0;
  }

  /** The open tab, or every tab with something found, each with its rows under their category. */
  #prepareSections() {
    const query = normalize(this.#search);
    // A trait or damage type counts only when typed whole: part of one would flood the list on the way to a name.
    const isFound = (row) => matches([row.name, ...row.names], query) || row.tags.some((tag) => normalize(tag) === query);
    const sections = [];
    for (const [tab, title] of Object.entries(TABS)) {
      if (!query && tab !== this.#tab) continue;
      const found = [];
      for (const row of this.#catalog.values()) {
        if (CATEGORIES[row.category].tab !== tab || (query && !isFound(row))) continue;
        const options = this.#visibleOptions(row);
        if (options.length) found.push({ category: row.category, ...this.#prepareRow(row, options), order: options[0].level });
      }
      if (found.length) sections.push({ title: query && title, groups: group(found) });
    }
    if (this.#canTrade && (query || this.#tab === INVENTORY_TAB)) {
      const found = this.#prepareInventory().filter((row) => !query || matches([row.name], query));
      if (found.length) sections.push({ title: query && INVENTORY_LABEL, groups: group(found) });
    }
    return sections;
  }

  #isLevelVisible(level) {
    return level >= (this.#levels.min ?? -Infinity) && level <= (this.#levels.max ?? Infinity);
  }

  /**
   * The options a row offers now. A row with none is not shown. With "Can afford", an option out of reach
   * stays as long as another one of the same row is within it.
   */
  #visibleOptions(row) {
    const options = this.#offer(row).filter((option) => this.#isLevelVisible(option.level));
    return !this.#affordable || options.some((option) => this.#canAfford(option)) ? options : [];
  }

  #canAfford(option) {
    return !this.actor || option.price <= this.actor.inventory.currency.credits;
  }

  #prepareRow(row, options) {
    const picked = this.#grades.get(row.key);
    const option = options.find((o) => o.grade === picked) ?? options[0];
    const store = getActiveStore();
    const isHidden = store.hidden.includes(row.key);
    return {
      key: row.key,
      optionKey: option.key,
      name: row.name,
      img: row.img,
      level: option.level,
      stats: option.stats,
      rarity: option.rarity === "common" ? null : option.rarity,
      rarityLabel: game.i18n.localize(CONFIG.PF2E.rarityTraits[option.rarity]),
      price: option.price === null ? null : formatCredits(option.price),
      fullPrice: option.fullPrice === null ? null : formatCredits(option.fullPrice),
      isOnSale: option.isOnSale && option.price !== null,
      per: option.per > 1 ? option.per : null,
      grades: options.length === 1 ? null : options.map(({ grade }) => ({
        value: grade,
        label: gradeLabel(grade),
        selected: grade === option.grade
      })),
      isHidden,
      gm: game.user.isGM && {
        fullPrice: option.fullPrice,
        isTyped: option.isTyped,
        canReset: isHidden || option.isOnSale || row.options.some(({ key }) => key in store.prices)
      },
      canBuy: !!this.actor,
      tooDear: !this.#canAfford(option)
    };
  }

  /** What the character owns and the store buys. */
  #prepareInventory() {
    const store = getActiveStore();
    return this.actor.inventory.filter((item) => canSell(item, store, this.#catalog) && this.#isLevelVisible(item.level)).map((item) => ({
      category: categoryOfOwned(item, this.#catalog),
      itemId: item.id,
      name: item.name,
      img: item.img,
      level: item.level,
      order: item.level,
      stats: stateOf(item),
      price: formatCredits(saleValue(item, item.quantity, sellRate(item, store), this.#catalog)),
      per: item.quantity > 1 ? item.quantity : null,
      canSell: true,
      hasContents: hasContents(item)
    }));
  }

  /** @override */
  _attachPartListeners(partId, htmlElement, options) {
    super._attachPartListeners(partId, htmlElement, options);
    if (partId === "header") htmlElement.addEventListener("change", (event) => this.#onHeaderChange(event));
    if (partId === "filters") htmlElement.addEventListener("input", (event) => this.#onFilter(event));
    if (partId === "rows") htmlElement.addEventListener("change", (event) => this.#onRowChange(event));
  }

  #onHeaderChange({ target }) {
    if (target.name === "target") {
      this.#target = target.value;
      this.#picked = true;
    } else game.settings.set(MODULE_ID, SETTINGS.active, target.value);
  }

  async _onShowStore() {
    await showStore({ user: this.#target });
    this.#picked = false;
  }

  _onCloseStore() {
    return closeStore();
  }

  #onFilter({ target }) {
    if (target.name === "search") this.#search = target.value;
    else if (target.name === "affordable") this.#affordable = target.checked;
    else this.#levels[target.name] = Number.isNaN(target.valueAsNumber) ? null : target.valueAsNumber;
    this.#scrollToTop();
    this.#renderRows();
  }

  async #onRowChange({ target }) {
    const { key, option } = target.closest("[data-row]").dataset;
    if (target.name === "price") return this.#onPriceChange(target, key, option);
    this.#grades.set(key, target.value);
    await this.#replaceRow(key);
  }

  /** A blank price goes back to what the store asks by itself. */
  #onPriceChange({ value, valueAsNumber, validity }, key, optionKey) {
    if (!validity.valid) {
      ui.notifications.warn("A price is a whole number of credits, 1 or more.");
      return this.#replaceRow(key);
    }
    return updateStore(getActiveId(), ({ prices }) => {
      if (value === "") delete prices[optionKey];
      else prices[optionKey] = valueAsNumber;
    });
  }

  _onToggleSale(event, target) {
    return this.#toggle("sales", target);
  }

  _onToggleHidden(event, target) {
    return this.#toggle("hidden", target);
  }

  /** Puts a row in one of the active store's lists, or takes it out. */
  #toggle(list, target) {
    const { key } = target.closest("[data-row]").dataset;
    return updateStore(getActiveId(), (store) => {
      if (store[list].includes(key)) store[list] = store[list].filter((other) => other !== key);
      else store[list].push(key);
    });
  }

  _onResetRow(event, target) {
    const { row } = this.#optionOf(target);
    return updateStore(getActiveId(), (store) => {
      store.hidden = store.hidden.filter((key) => key !== row.key);
      store.sales = store.sales.filter((key) => key !== row.key);
      for (const { key } of row.options) delete store.prices[key];
    });
  }

  _onHideListed() {
    return this.#setListedHidden(true);
  }

  _onShowListed() {
    return this.#setListedHidden(false);
  }

  /** Hides or shows every row on the list, in one write. */
  async #setListedHidden(isHidden) {
    // The filters are there before the catalog is.
    if (!this.#catalog) return;
    // Both read before the question: the list and the open store can change while it is on screen.
    const id = getActiveId();
    const keys = this.#prepareSections().flatMap(({ groups }) => groups).flatMap(({ rows }) => rows).map(({ key }) => key);
    if (!keys.length) return;
    const listed = keys.length === 1 ? "The one item on the list is" : `The ${keys.length} items on the list are`;
    const lost = `${listed} hidden from the players in this store.`;
    if (isHidden && !(await confirm("Hide listed items", "Hide items", lost))) return;
    await updateStore(id, (store) => {
      const others = store.hidden.filter((key) => !keys.includes(key));
      store.hidden = isHidden ? [...others, ...keys] : others;
    });
  }

  /** Renders one row again. The rest of the list, and the focus on the row's own selector, stay as they were. */
  async #replaceRow(key) {
    const row = this.#catalog.get(key);
    const template = document.createElement("template");
    template.innerHTML = await renderTemplate(ROW_TEMPLATE, this.#prepareRow(row, this.#visibleOptions(row)));
    const current = this.element.querySelector(`[data-row][data-key="${CSS.escape(key)}"]`);
    if (!current) return;
    const focused = current.contains(document.activeElement) ? document.activeElement.name : null;
    const replacement = template.content.firstElementChild;
    current.replaceWith(replacement);
    if (focused) replacement.querySelector(`[name="${focused}"]`)?.focus();
  }

  // A part keeps its scroll position when it is rendered again, which is wrong when its content is another one.
  #scrollToTop() {
    this.parts.rows.scrollTop = 0;
  }

  _onShowTab(event, target) {
    this.#tab = target.dataset.tab;
    this.#search = "";
    this.#scrollToTop();
    this.render({ parts: ["tabs", "filters", "rows"] });
  }

  _onClearSearch() {
    this.#search = "";
    this.#scrollToTop();
    this.render({ parts: ["filters", "rows"] });
  }

  /** The catalog's row and option of the list row an element is in. */
  #optionOf(element) {
    const { key, option: optionKey } = element.closest("[data-row]").dataset;
    const row = this.#catalog.get(key);
    return { row, option: row.options.find((option) => option.key === optionKey) };
  }

  #itemOf(element) {
    return this.actor?.inventory.get(element.closest("[data-row]").dataset.item);
  }

  async _onOpenItem(event, target) {
    const owned = this.#itemOf(target);
    if (owned) return owned.sheet.render(true);
    const { option } = this.#optionOf(target);
    const item = this.#previews.get(option.key) ?? (await getOptionDocument(option));
    if (option.generated) this.#previews.set(option.key, item);
    item.sheet.render(true);
  }

  async _onBuy(event, target) {
    const { actor } = this;
    const { row, option: { key } } = this.#optionOf(target);
    const option = this.#offer(row).find((offered) => offered.key === key);
    if (!option) return ui.notifications.warn("The store no longer sells this item.");
    await this.#trade(async () => {
      const answer = await askQuantity({
        verb: "Buy",
        name: row.options.length > 1 ? `${row.name} (${gradeLabel(option.grade)})` : row.name,
        img: row.img,
        per: option.per,
        max: Math.max(1, Math.floor(actor.inventory.currency.credits / option.price)),
        totalOf: (quantity) => quantity * option.price
      });
      if (answer) await buy(actor, row, option, answer.quantity);
    });
  }

  async _onSell(event, target) {
    const item = this.#itemOf(target);
    if (!item) return;
    const { actor } = this;
    const rate = sellRate(item, getActiveStore());
    const totalOf = (quantity) => (quantity > item.quantity ? 0 : saleValue(item, quantity, rate, this.#catalog));
    await this.#trade(async () => {
      const answer = await askQuantity({
        verb: "Sell",
        name: item.name,
        img: item.img,
        note: saleNote(item),
        max: item.quantity,
        // One round of cheap ammunition is worth nothing by itself.
        initial: totalOf(1) ? 1 : item.quantity,
        totalOf
      });
      if (answer) await sell(actor, item.id, answer.quantity, answer.credits);
    });
  }

  /** Runs one trade at a time: the clicks that come before it ends do nothing. */
  async #trade(run) {
    if (this.#trading) return;
    this.#trading = true;
    this.element.classList.add("trading");
    try {
      await run();
    } finally {
      this.#trading = false;
      this.element?.classList.remove("trading");
    }
  }
}

/** Rows under the heading of their category, by level and then by name. */
function group(rows) {
  rows.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, game.i18n.lang));
  return Object.entries(CATEGORIES)
    .map(([category, { label }]) => ({ label, rows: rows.filter((row) => row.category === category) }))
    .filter((heading) => heading.rows.length);
}

function gradeLabel(grade) {
  return grade === "base" ? "Base" : game.i18n.localize(CONFIG.PF2E.grades[grade]);
}

/** How the character is using an item, or nothing. */
function stateOf(item) {
  if (item.isInvested) return "Invested";
  if (item.isHeld) return "Held";
  // The system counts anything that is only carried as equipped.
  if (!item.isEquipped || item.system.usage.type === "carried") return "";
  return item.system.usage.type === "implanted" ? "Implanted" : "Equipped";
}

/** What to know before selling an item: how it is in use, and the rule on augmentations. */
function saleNote(item) {
  const state = stateOf(item);
  // The store says the rule and leaves the decision to the table.
  if (state === "Implanted") {
    return "This augmentation is implanted. By the rules it is coded to one body and cannot be resold "
      + "(Player Core p.288). Sell it only if your GM allows it.";
  }
  return state && `This item is ${state.toLowerCase()}.`;
}

/** Case and accents do not matter in a search. */
function normalize(text) {
  return text.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function matches(names, query) {
  return names.some((name) => normalize(name).includes(query));
}
