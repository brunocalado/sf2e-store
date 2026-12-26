/*!
 * SF2e Store
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { MODULE_ID, TOOLKIT_ID } from "./constants.js";

const { DialogV2 } = foundry.applications.api;

/** "1,045", in the language of the client. */
export function formatCredits(credits) {
  return credits.toLocaleString(game.i18n.lang);
}

/** Asks before something is lost. Anything but the button that does it is a no. */
export function confirm(title, verb, lost) {
  const content = document.createElement("p");
  // A store's name is typed by a person, so it goes in as text.
  content.textContent = lost;
  return DialogV2.confirm({
    classes: [MODULE_ID, TOOLKIT_ID, "sf-window", "themed", "theme-dark"],
    window: { title },
    content: content.outerHTML,
    modal: true,
    yes: { label: verb, icon: "", class: "sf-btn is-primary" },
    no: { label: "Cancel", icon: "", class: "sf-btn" }
  });
}
