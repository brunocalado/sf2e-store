/*!
 * SF2e Store
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { CATEGORIES, EVERYONE, MODULE_ID, SETTINGS } from "./constants.js";

const fields = foundry.data.fields;

const required = { required: true, nullable: false };

// Arrays and not sets, which JSON turns into {}: a store is read, changed and written back whole.
const storesField = new fields.TypedObjectField(new fields.SchemaField({
  name: new fields.StringField({ ...required, blank: false }),
  categories: new fields.ArrayField(new fields.StringField()),
  maxLevel: new fields.NumberField({ ...required, integer: true, min: 0, max: 20, initial: 20 }),
  rarities: new fields.ArrayField(new fields.StringField(), { initial: ["common"] }),
  multiplier: new fields.NumberField({ ...required, min: 0, initial: 1 }),
  // Half the price is the rule (Player Core, Equipment chapter).
  sellRate: new fields.NumberField({ ...required, min: 0, max: 1, initial: 0.5 }),
  saleDiscount: new fields.NumberField({ ...required, min: 0, max: 1, initial: 0.2 }),
  // The exceptions of this store. Rows are named by their key and prices by the key of an option.
  hidden: new fields.ArrayField(new fields.StringField()),
  sales: new fields.ArrayField(new fields.StringField()),
  prices: new fields.TypedObjectField(new fields.NumberField({ ...required, min: 0 }))
}));

const READY_MADE = {
  "general-store": { name: "General Store", categories: Object.keys(CATEGORIES) },
  "arms-dealer": {
    name: "Arms Dealer",
    categories: ["melee", "ranged", "grenades", "ammo", "armor", "shields", "armor-upgrades", "weapon-upgrades"]
  },
  "augmentation-clinic": {
    name: "Augmentation Clinic",
    categories: ["cybertech", "biotech", "magitech", "necrograft", "medical"]
  },
  "magic-shop": { name: "Magic Shop", categories: ["magic", "spell"] },
  "black-market": {
    name: "Black Market",
    categories: Object.keys(CATEGORIES),
    rarities: ["uncommon", "rare"],
    multiplier: 1.5
  }
};

/**
 * @param {object} callbacks
 * @param {() => void} callbacks.onStoreChange    The open store is another one, or was edited
 * @param {() => void} callbacks.onShowingChange  The GM showed or closed the store
 */
export function registerSettings({ onStoreChange, onShowingChange }) {
  game.settings.register(MODULE_ID, SETTINGS.stores, {
    scope: "world",
    config: false,
    type: storesField,
    default: READY_MADE,
    onChange: onStoreChange
  });
  game.settings.register(MODULE_ID, SETTINGS.active, {
    scope: "world",
    config: false,
    type: String,
    default: Object.keys(READY_MADE)[0],
    onChange: onStoreChange
  });
  game.settings.register(MODULE_ID, SETTINGS.showing, {
    scope: "world",
    config: false,
    type: new fields.SchemaField({
      // Nobody (""), EVERYONE or the id of a user.
      target: new fields.StringField(),
      // Makes a second Show a change, so that it reaches a player who had closed the window.
      time: new fields.NumberField()
    }),
    onChange: onShowingChange
  });
}

/** Store id -> store. Not to be changed in place: it is the object the setting holds. */
export function getStores() {
  return game.settings.get(MODULE_ID, SETTINGS.stores);
}

export function getActiveId() {
  const stores = getStores();
  const id = game.settings.get(MODULE_ID, SETTINGS.active);
  return id in stores ? id : Object.keys(stores)[0];
}

export function getActiveStore() {
  return getStores()[getActiveId()];
}

let lastWrite = Promise.resolve();

/**
 * Changes the stores. Every write is made here: the setting is written whole, so each change has to start
 * from the result of the one before, or two quick clicks would keep only the second.
 * @param {(stores: Record<string, object>) => void} change  Receives a copy to change in place
 */
function updateStores(change) {
  const write = lastWrite.then(async () => {
    const stores = foundry.utils.deepClone(getStores());
    change(stores);
    // Setting it would pull a number out of range into it without a word. This refuses it and says why.
    const failure = storesField.validate(stores);
    if (failure) {
      const reasons = Object.entries(failure.getAllFailures())
        .map(([path, { message }]) => `${path.split(".").slice(1).join(".")} ${message}`);
      throw new Error(`The store was not saved: ${reasons.join("; ")}.`);
    }
    await game.settings.set(MODULE_ID, SETTINGS.stores, stores);
  });
  // A change that was refused does not stop the ones after it.
  lastWrite = write.catch(() => {});
  return write;
}

/** Changes one store in place. */
export function updateStore(id, change) {
  return updateStores((stores) => {
    if (!stores[id]) throw new Error("This store no longer exists.");
    change(stores[id]);
  });
}

/** @returns {Promise<string>} The id of the new store, a copy of another or of the General Store as shipped */
export async function createStore({ copyOf } = {}) {
  const id = foundry.utils.randomID();
  await updateStores((stores) => {
    stores[id] = copyOf
      ? { ...foundry.utils.deepClone(stores[copyOf]), name: `${stores[copyOf].name} (Copy)` }
      : { ...shipped()["general-store"], name: "New Store" };
  });
  return id;
}

export async function deleteStore(id) {
  const wasActive = id === getActiveId();
  await updateStores((stores) => {
    if (Object.keys(stores).length === 1) throw new Error("The last store cannot be deleted.");
    delete stores[id];
  });
  if (wasActive) await game.settings.set(MODULE_ID, SETTINGS.active, getActiveId());
}

/** Puts the ready-made stores back as shipped. The GM's own stay as they are. */
export function restoreStores() {
  return updateStores((stores) => Object.assign(stores, shipped()));
}

/** A new copy of the ready-made stores with every field filled in. */
function shipped() {
  return storesField.clean(foundry.utils.deepClone(READY_MADE));
}

/**
 * What a store sells of a catalog row, at the price it asks. The one place that decides it, for the window
 * and for the purchase.
 * @param {object} row
 * @param {object} store
 * @param {object} [options]
 * @param {boolean} [options.gm]  Keep hidden rows and options without a price, which only the GM sees
 * @returns {object[]} The options of the row with their final `price`, `fullPrice` before the sale, and `worth`,
 *   what the item is worth by itself
 */
export function offer(row, store, { gm = false } = {}) {
  if (!store.categories.includes(row.category)) return [];
  if (store.hidden.includes(row.key) && !gm) return [];
  const isOnSale = store.sales.includes(row.key);
  const discount = isOnSale ? store.saleDiscount : 0;
  const options = [];
  for (const option of row.options) {
    if (option.level > store.maxLevel || !store.rarities.includes(option.rarity)) continue;
    const typed = store.prices[option.key];
    const worth = option.price ?? typed ?? null;
    if (worth === null && !gm) continue;
    const asked = typed ?? option.price * store.multiplier;
    const inCredits = (amount) => (worth === null ? null : Math.max(1, Math.round(amount)));
    options.push({
      ...option,
      price: inCredits(asked * (1 - discount)),
      fullPrice: inCredits(asked),
      worth,
      isTyped: typed !== undefined,
      isOnSale
    });
  }
  return options;
}

/** Whether the GM is showing the store to the player of this client. */
export function isShown() {
  const { target } = game.settings.get(MODULE_ID, SETTINGS.showing);
  return target === EVERYONE || target === game.user.id;
}

/** Who sees the store: EVERYONE, the id of a user who exists, or "" for nobody. */
export function getTarget() {
  const { target } = game.settings.get(MODULE_ID, SETTINGS.showing);
  return target === EVERYONE || game.users.has(target) ? target : "";
}

/** The name of whoever sees the store, or null when nobody does. */
export function getAudience() {
  const target = getTarget();
  return target === EVERYONE ? "Everyone" : game.users.get(target)?.name ?? null;
}

/**
 * Opens the store for the players, or brings it to their front.
 * @param {object} [options]
 * @param {string} [options.store]  Id or name of the store to switch to first
 * @param {string} [options.user]   Id or name of the one user to show it to
 */
export async function showStore({ store, user = EVERYONE } = {}) {
  if (!game.user.isGM) return ui.notifications.warn("Only the GM can show the store.");
  const id = store && Object.entries(getStores()).find(([key, { name }]) => key === store || name === store)?.[0];
  if (store && !id) return ui.notifications.error(`There is no store called "${store}".`);
  const target = user === EVERYONE ? EVERYONE : (game.users.get(user) ?? game.users.getName(user))?.id;
  if (!target) return ui.notifications.error(`There is no user called "${user}".`);

  // The store first, so that the window opens on it.
  if (id) await game.settings.set(MODULE_ID, SETTINGS.active, id);
  await game.settings.set(MODULE_ID, SETTINGS.showing, { target, time: Date.now() });
}

/** Closes the store on the players' clients. */
export async function closeStore() {
  if (!game.user.isGM) return ui.notifications.warn("Only the GM can close the store.");
  await game.settings.set(MODULE_ID, SETTINGS.showing, { target: "", time: Date.now() });
}
