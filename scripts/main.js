/*!
 * SF2e Store
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { MODULE_ID } from "./constants.js";
import { StoreApp } from "./store-app.js";
import { closeStore, isShown, registerSettings, showStore } from "./stores.js";

Hooks.once("init", () => {
  registerSettings({ onStoreChange: () => StoreApp.refresh(), onShowingChange });
  game.modules.get(MODULE_ID).api = { open, show: showStore, close: closeStore };
});

Hooks.on("renderItemDirectory", (app, html) => updateButton(html));

function onShowingChange() {
  if (game.user.isGM) return StoreApp.refresh();
  for (const directory of [ui.items, ui.items.popout]) {
    if (directory?.rendered) updateButton(directory.element);
  }
  return isShown() ? StoreApp.open() : StoreApp.close();
}

function canOpen() {
  return game.user.isGM || isShown();
}

/** Keeps one Store button in the Items tab while there is a store to open. */
function updateButton(html) {
  const actions = html.querySelector(".directory-header .header-actions");
  const current = actions?.querySelector(`.${MODULE_ID}-open`);
  // The directory renders again without rebuilding its header.
  if (!actions || !!current === canOpen()) return;
  if (current) return current.remove();
  const button = document.createElement("button");
  button.type = "button";
  button.className = `${MODULE_ID}-open`;
  button.innerHTML = '<i class="fa-solid fa-store" inert></i> <span>Store</span>';
  button.addEventListener("click", open);
  actions.append(button);
}

function open() {
  if (canOpen()) return StoreApp.open();
  ui.notifications.warn("The GM is not showing the store.");
}
