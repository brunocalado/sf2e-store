/*!
 * SF2e Store
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

export const MODULE_ID = "sf2e-store";

// The module that carries the shared SF2e look. Its class goes on every root beside this module's own.
export const TOOLKIT_ID = "sf2e-toolkit";

export const PACK_ID = "sf2e.equipment";

export const SETTINGS = { stores: "stores", active: "active", showing: "showing" };

// Who the store is shown to, when it is not a single user.
export const EVERYONE = "all";

export const GRADES = ["base", "commercial", "tactical", "advanced", "superior", "elite", "ultimate", "paragon"];

export const TABS = {
  weapons: "Weapons",
  grenades: "Grenades & Ammo",
  armor: "Armor & Shields",
  upgrades: "Upgrades",
  augmentations: "Augmentations",
  consumables: "Consumables",
  magic: "Magic",
  gear: "Gear"
};

// The tab of what the character owns. It holds no category of the catalog.
export const INVENTORY_TAB = "inventory";

// In display order: a tab lists its categories in the order they have here.
export const CATEGORIES = {
  melee: { tab: "weapons", label: "Melee Weapons" },
  ranged: { tab: "weapons", label: "Ranged Weapons" },
  grenades: { tab: "grenades", label: "Grenades" },
  ammo: { tab: "grenades", label: "Ammunition" },
  armor: { tab: "armor", label: "Armor" },
  shields: { tab: "armor", label: "Shields" },
  "armor-upgrades": { tab: "upgrades", label: "Armor Upgrades" },
  "weapon-upgrades": { tab: "upgrades", label: "Weapon Upgrades" },
  cybertech: { tab: "augmentations", label: "Cybertech" },
  biotech: { tab: "augmentations", label: "Biotech" },
  magitech: { tab: "augmentations", label: "Magitech" },
  necrograft: { tab: "augmentations", label: "Necrografts" },
  medical: { tab: "consumables", label: "Medical Items" },
  spell: { tab: "consumables", label: "Spell Gems & Amps" },
  other: { tab: "consumables", label: "Other Consumables" },
  magic: { tab: "magic", label: "Magic Items" },
  gear: { tab: "gear", label: "Adventuring Gear" }
};

export const RARITIES = ["common", "uncommon", "rare", "unique"];

// Option key -> credits. Player Core prices the system's data is missing (foundryvtt/pf2e#23925); each
// applies only while the compendium price is empty, so it stops mattering once the system has it.
export const BOOK_PRICES = {
  "genetic-backup:base": 25000,
  "motion-sensors-microwave:base": 1200,
  "mnemonic-editor:advanced": 1000
};
