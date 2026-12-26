/*!
 * SF2e Store
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { MODULE_ID, TOOLKIT_ID } from "./constants.js";

/** "1,045", in the language of the client. */
export function formatCredits(credits) {
  return credits.toLocaleString(game.i18n.lang);
}

/** Asks before something is lost. Anything but the button that does it is a no. */
export function confirm(title, verb, lost) {
  return game.modules.get(TOOLKIT_ID).api.confirm({ module: MODULE_ID, title, text: lost, yes: verb, no: "Cancel", modal: true });
}
