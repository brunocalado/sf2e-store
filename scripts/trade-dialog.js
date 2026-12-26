/*!
 * SF2e Store
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { MODULE_ID, TOOLKIT_ID } from "./constants.js";
import { formatCredits } from "./helpers.js";

/** The dialog on screen, if any. */
let open = null;

/** Gives up the trade being asked about, as Cancel does. */
export function closeTradeDialog() {
  return open?.close();
}

/**
 * Asks how many to buy or sell, showing the total as it changes.
 * @param {object} trade
 * @param {string} trade.verb      "Buy" or "Sell"
 * @param {string} trade.name
 * @param {string} trade.img
 * @param {string} [trade.note]    Something to know before confirming
 * @param {number} [trade.per]     Items in each unit asked for
 * @param {number} trade.max
 * @param {number} [trade.initial]
 * @param {(quantity: number) => number} trade.totalOf  Credits for a quantity
 * @returns {Promise<{ quantity: number, credits: number } | null>} The quantity and the total shown for it, or
 *   null when the player gave up
 */
export async function askQuantity({ verb, name, img, note, per = 1, max, initial = 1, totalOf }) {
  const content = await foundry.applications.handlebars.renderTemplate(
    `modules/${MODULE_ID}/templates/trade/dialog.hbs`,
    { name, img, note, per: per > 1 ? per : null, max, initial }
  );
  let shown = 0;
  const answer = await foundry.applications.api.DialogV2.wait({
    classes: [MODULE_ID, TOOLKIT_ID, "sf-window", "themed", "theme-dark", "trade-dialog"],
    window: { title: `${verb} ${name}` },
    position: { width: 380 },
    modal: true,
    content,
    buttons: [
      {
        action: "trade",
        label: verb,
        icon: "",
        class: "sf-btn is-primary",
        default: true,
        callback: (event, button) => ({ quantity: button.form.elements.quantity.valueAsNumber, credits: shown })
      },
      { action: "cancel", label: "Cancel", icon: "", class: "sf-btn", type: "button" }
    ],
    render: (event, dialog) => {
      open = dialog;
      const input = dialog.element.querySelector("[name='quantity']");
      const confirm = dialog.element.querySelector("[data-action='trade']");
      const total = dialog.element.querySelector("[name='total']");
      const update = () => {
        const quantity = input.valueAsNumber;
        shown = Number.isInteger(quantity) && quantity > 0 ? totalOf(quantity) : 0;
        total.value = formatCredits(shown);
        confirm.disabled = shown < 1 || quantity > max;
      };
      input.addEventListener("input", update);
      update();
    }
  });
  open = null;
  // The other button answers with its name.
  return typeof answer === "object" ? answer : null;
}
