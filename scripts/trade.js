/*!
 * SF2e Store
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { findOwned, getCatalog, getOptionDocument } from "./catalog.js";
import { MODULE_ID, TOOLKIT_ID } from "./constants.js";
import { formatCredits } from "./helpers.js";
import { getActiveStore, isShown, offer } from "./stores.js";

const { renderTemplate } = foundry.applications.handlebars;

// Player Core, Equipment chapter: these sell for their full price.
const FULL_PRICE_TREASURE = ["gem", "art-object", "material"];

/**
 * Sells an option of a catalog row to an actor, on the client of the player who owns it. Nothing goes through
 * a GM: there is no stock to share, and players may already change the actors they own.
 * @param {ActorPF2e} actor
 * @param {object} row
 * @param {object} option  The option as the store offered it when the player was asked
 * @param {number} lots    How many lots: an ammunition's lot is 10 rounds, everything else comes one by one
 * @returns {Promise<boolean>} Whether it was bought
 */
export async function buy(actor, row, option, lots) {
  // The GM may have changed or closed the store while the player was deciding.
  const isOffered = () => isShown()
    && offer(row, getActiveStore()).find(({ key }) => key === option.key)?.price === option.price;
  if (!isOffered()) {
    ui.notifications.warn("The store has changed. Nothing was bought.");
    return false;
  }

  const total = option.price * lots;
  const item = await prepareItem(option, lots);
  const short = `${actor.name} does not have ${formatCredits(total)} credits.`;
  // removeCurrency completes what is missing in credits with UPBs, which are also crafting material. The
  // store spends credits only.
  const canPay = () => actor.inventory.currency.credits >= total;
  if (!canPay()) {
    ui.notifications.warn(short);
    return false;
  }

  // Delivered before it is paid for: the system may ask the player something first (which weapon a crystal
  // goes in), and a reload with that question open must not find the credits already gone. A reload between
  // the delivery and the charge keeps the item unpaid, and that side was chosen on purpose: nothing is asked
  // in between, and the mistake favours the player.
  let bought;
  try {
    [bought] = await actor.inventory.add(item, { stack: true });
  } catch (error) {
    console.error(error);
    ui.notifications.error(`The purchase failed and nothing was charged: ${error.message}`);
    return false;
  }

  // That question can stay open for minutes, so the store and the credits are looked at again.
  let refusal = isOffered() ? null : "The store has changed. Nothing was bought.";
  try {
    if (!refusal && !(canPay() && (await actor.inventory.removeCurrency({ credits: total })))) refusal = short;
  } catch (error) {
    console.error(error);
    refusal = `The purchase failed and nothing was charged: ${error.message}`;
  }
  if (refusal) {
    await takeBack(actor, bought.id, item.quantity);
    ui.notifications.warn(refusal);
    return false;
  }
  await postTrade(actor, { kind: "Purchase", name: bought.name, img: bought.img, quantity: item.quantity, credits: total });
  return true;
}

/** Undoes a delivery. The item may have joined a stack the character already had. */
async function takeBack(actor, itemId, quantity) {
  const item = actor.inventory.get(itemId);
  if (!item) return;
  if (item.quantity > quantity) await item.update({ "system.quantity": item.quantity - quantity });
  else await item.delete();
}

async function prepareItem(option, lots) {
  const document = await getOptionDocument(option);
  const changes = {
    "system.quantity": option.per * lots,
    // The server cleans the HTML it saves ("<hr />" becomes "<hr>") and the system only stacks items whose
    // data is equal, so the copy gets the text an owned item already has.
    "system.description.value": foundry.utils.cleanHTML(document._source.system.description.value ?? "")
  };
  if (option.unpriced) {
    // Without this the item would be worth nothing when it is sold. The system adds the grade's credits by
    // itself, so they are left out here.
    changes["system.price.value"] = { sp: Math.max(0, option.worth - option.gradeCredits) };
  }
  return document.clone(changes);
}

/**
 * Buys part or all of a stack from an actor.
 * @param {ActorPF2e} actor
 * @param {string} itemId
 * @param {number} quantity
 * @param {number} credits  What the player was told the store pays for that quantity
 * @returns {Promise<number | null>} The credits paid, or null when nothing was sold
 */
export async function sell(actor, itemId, quantity, credits) {
  // Awaited first, so that nothing changes between the check below and the sale.
  const rows = await getCatalog();
  const store = getActiveStore();
  const item = actor.inventory.get(itemId);
  const stack = item?.quantity ?? 0;
  // The store or the item may have changed while the player was deciding.
  const sellable = isShown() && item && canSell(item, store, rows) && !hasContents(item)
    && Number.isInteger(quantity) && quantity >= 1 && quantity <= stack;
  if (!sellable || credits < 1 || saleValue(item, quantity, sellRate(item, store), rows) !== credits) {
    ui.notifications.warn("The store or the item has changed. Nothing was sold.");
    return null;
  }

  const { name, img } = item;
  const source = item.toObject();
  if (quantity < stack) await item.update({ "system.quantity": stack - quantity });
  else await item.delete();
  // The system or another module can refuse the change without an error. Nothing is paid then.
  if ((actor.inventory.get(itemId)?.quantity ?? 0) !== stack - quantity) {
    ui.notifications.warn(`${name} could not be sold.`);
    return null;
  }

  try {
    await actor.inventory.addCurrency({ credits });
  } catch (error) {
    if (quantity < stack) await item.update({ "system.quantity": stack });
    else await actor.createEmbeddedDocuments("Item", [source], { keepId: true });
    console.error(error);
    ui.notifications.error(`The sale failed and the item was returned: ${error.message}`);
    return null;
  }
  await postTrade(actor, { kind: "Sale", name, img, quantity, credits });
  return credits;
}

/** What the store pays, in whole credits: addCurrency throws on anything smaller. */
export function saleValue(item, quantity, rate, rows) {
  const credits = (price, count) => game.pf2e.Coins.fromPrice(price, count).copperValue / 10;
  // The price covers the upgrades an item ships with (Tech Core p.89-90). One that was taken out is sold by
  // itself, so the item is worth that much less. The system's assetValue adds them on top of the price
  // instead, and ignores every upgrade of a specific item.
  const included = findOwned(item, rows)?.option.included ?? 0;
  const installed = item.subitems.reduce((total, upgrade) => total + credits(upgrade.price, upgrade.quantity), 0);
  let value = credits(item.price, quantity) - Math.max(0, included - installed) * quantity;
  // What the player added leaves with the last of the stack.
  if (quantity === item.quantity) value += Math.max(0, installed - included);
  // Rounded first because 1000 * 0.29 is 289.99999999999994.
  return Math.max(0, Math.floor(Number((value * rate).toFixed(4))));
}

/** The part of an item's price that a store pays. A store with a rate of 0 buys nothing, not even gems. */
export function sellRate(item, store) {
  const isFullPrice = item.type === "treasure" && FULL_PRICE_TREASURE.includes(item.system.category);
  return isFullPrice && store.sellRate > 0 ? 1 : store.sellRate;
}

/** The rules forbid selling a shoddy item, and the price of an unidentified one would reveal it. */
export function canSell(item, store, rows) {
  if (item.type === "treasure" && item.isCurrency) return false;
  if (item.isTemporary || item.isShoddy || !item.isIdentified) return false;
  return saleValue(item, item.quantity, sellRate(item, store), rows) > 0;
}

export function hasContents(item) {
  return item.actor.inventory.some((other) => other.system.containerId === item.id);
}

async function postTrade(actor, trade) {
  const ChatMessage = foundry.documents.ChatMessage.implementation;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: await renderTemplate(`modules/${TOOLKIT_ID}/templates/sf2e-design/chat-card.hbs`, {
      module: MODULE_ID,
      source: "SF2e Store",
      kind: trade.kind,
      img: trade.img,
      title: trade.name,
      rows: [
        ...(trade.quantity > 1 ? [{ label: "Quantity", value: String(trade.quantity) }] : []),
        { label: trade.kind === "Purchase" ? "Paid" : "Received", value: `${formatCredits(trade.credits)} credits` }
      ]
    })
  });
}
