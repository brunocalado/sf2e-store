/*!
 * SF2e Store
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { BOOK_PRICES, GRADES, PACK_ID } from "./constants.js";

const FIELDS = [
  "system.slug", "system.level", "system.traits", "system.price", "system.usage", "system.category",
  "system.group", "system.range", "system.grade", "system.specific", "system.quantity", "system.damage",
  "system.acBonus", "system.dexCap", "system.hardness", "system.uses", "system.subitems"
];

// Families are grouped by slug and not by name, because translation modules change names.
const GRADE_IN_SLUG = /-(commercial|tactical|advanced|superior|elite|ultimate|paragon)(?=$|-)/;

const MEDICAL_FOLDER = "aGUZspQIi3yNxIOu";
const SPELL_FOLDERS = ["xufbk3JaZawfTzj8", "HRcg3kaDspIJNQ2Z"];

let catalog = null;

/**
 * The official equipment, one row per family of items, built once per client.
 * @returns {Promise<Map<string, object>>} Row key -> row
 */
export function getCatalog() {
  catalog ??= buildCatalog().catch((error) => {
    catalog = null;
    throw error;
  });
  return catalog;
}

/** The row and option an owned item came from, or undefined for an item from anywhere else. */
export function findOwned(item, rows) {
  const id = foundry.utils.parseUuid(item._stats.compendiumSource)?.id;
  if (!id) return undefined;
  for (const row of rows.values()) {
    const options = row.options.filter((option) => option.id === id);
    // The grades generated from one entry share its id.
    if (options.length) return { row, option: options.find((o) => o.grade === item.system.grade) ?? options[0] };
  }
}

/** The category of an item someone owns. */
export function categoryOfOwned(item, rows) {
  // An owned item has no compendium folder, and the folder is what tells the consumables apart, so its
  // category is the one of the entry it came from.
  return findOwned(item, rows)?.row.category ?? categoryOf(item);
}

/** The compendium document of an option, or an unsaved copy of it in the option's grade. */
export async function getOptionDocument(option) {
  const document = await game.packs.get(PACK_ID).getDocument(option.id);
  return option.generated ? document.clone({ "system.grade": option.grade }) : document;
}

async function buildCatalog() {
  // The index and not the documents: loading 1164 documents takes a client minutes.
  const index = await game.packs.get(PACK_ID).getIndex({ fields: FIELDS });

  const families = new Map();
  for (const entry of index) {
    const key = entry.system.slug.replace(GRADE_IN_SLUG, "");
    if (!families.has(key)) families.set(key, []);
    families.get(key).push({ entry, grade: gradeOf(entry) });
  }

  const rows = new Map();
  for (const [key, members] of families) rows.set(key, buildRow(key, members));
  return rows;
}

function buildRow(key, members) {
  // By grade and not by level: the levels of a few necrografts do not rise with the grade.
  members.sort((a, b) => GRADES.indexOf(a.grade) - GRADES.indexOf(b.grade));

  const options = members.map(({ entry, grade }) => buildOption(key, entry, grade));
  if (members.length === 1 && hasOtherGrades(members[0].entry)) {
    const { entry, grade } = members[0];
    for (const higher of GRADES.slice(GRADES.indexOf(grade) + 1)) {
      options.push(buildOption(key, entry, higher, { generated: true }));
    }
  }

  // The lowest grade speaks for the family: a few families change traits between grades and would
  // otherwise land in two categories.
  const { entry, grade } = members[0];
  return {
    key,
    name: GRADE_IN_SLUG.test(entry.system.slug) ? familyName(entry.name, grade) : entry.name,
    img: entry.img,
    category: categoryOf(entry),
    names: members.map((member) => member.entry.name),
    // What a search finds besides the name, over every grade of the row.
    tags: tagsOf(members.map((member) => member.entry)),
    options
  };
}

/** "Musical Instrument (Handheld, Commercial)" becomes "Musical Instrument (Handheld)", the name of its row. */
function familyName(name, grade) {
  const label = game.i18n.localize(CONFIG.PF2E.grades[grade]);
  return name.replace(/ \(([^)]*)\)$/, (parenthesis, inside) => {
    // A translation may write the grade in another way. The whole parenthesis goes then.
    if (!inside.includes(label)) return "";
    const rest = inside.replace(label, "").replace(/\s+/g, " ").replace(/^[\s,]+|[\s,]+$/g, "");
    return rest && ` (${rest})`;
  });
}

function gradeOf(entry) {
  const inSlug = entry.system.slug.match(GRADE_IN_SLUG)?.[1];
  return inSlug ?? (improvementsOf(entry) ? entry.system.grade : null) ?? "base";
}

/**
 * Whether the compendium has one grade of an item that the rules sell in all of them. The missing ones are
 * generated: left out, a laser rifle could only ever be bought as commercial.
 */
function hasOtherGrades(entry) {
  return !!improvementsOf(entry) && !!entry.system.grade && !entry.system.specific && !isGrenade(entry);
}

function buildOption(rowKey, entry, grade, { generated = false } = {}) {
  const key = `${rowKey}:${grade}`;
  // The price and level in the index leave out what the system adds for the item's own grade, which is not
  // always the one in the slug: a tactical grenade is a commercial weapon with its full price written on it.
  const improvement = improvementsOf(entry)?.[generated ? grade : entry.system.grade] ?? null;
  const step = entry.system.specific ? null : improvement;
  // Prices come as { sp } or as { cp, sp, gp, pp }.
  const base = new game.pf2e.Coins(entry.system.price.value).copperValue / 10;
  return {
    key,
    grade,
    id: entry._id,
    generated,
    level: Math.max(entry.system.level.value, step?.level ?? 0),
    rarity: entry.system.traits.rarity,
    // An unpriced item stays unpriced in every grade: the grade's price alone is not the item's.
    price: base ? base + (step?.credits ?? 0) : BOOK_PRICES[key] ?? null,
    unpriced: !base,
    gradeCredits: step?.credits ?? 0,
    per: entry.system.price.per ?? 1,
    // Credits of the upgrades the item ships with, which its price already covers.
    included: (entry.system.subitems ?? []).reduce((total, { system }) => {
      return total + game.pf2e.Coins.fromPrice(system.price, system.quantity ?? 1).copperValue / 10;
    }, 0),
    stats: statsOf(entry, improvement)
  };
}

/**
 * What each grade adds to an item, or undefined for the types that have no grades of their own.
 * The ultimate shield costs 800,000 here and 80,000 in Player Core. It is not corrected: the system would
 * still value the shield at 800,000, so one bought for 80,000 could be sold back for 400,000.
 */
function improvementsOf(entry) {
  return {
    weapon: CONFIG.PF2E.weaponImprovements,
    armor: CONFIG.PF2E.armorImprovements,
    shield: CONFIG.PF2E.shieldImprovements
  }[entry.type];
}

function isGrenade(entry) {
  return entry.system.traits.value.includes("grenade") || entry.system.group === "grenade";
}

function categoryOf(entry) {
  const { system, type } = entry;
  const traits = system.traits.value;
  const usage = system.usage?.value ?? "";
  if (isGrenade(entry)) return "grenades";
  if (type === "weapon") return system.range ? "ranged" : "melee";
  if (type === "armor") return "armor";
  if (type === "shield") return "shields";
  if (type === "ammo") return "ammo";
  if (usage === "implanted") {
    return ["biotech", "necrograft", "magitech"].find((trait) => traits.includes(trait)) ?? "cybertech";
  }
  if (usage.startsWith("installed-in-armor")) return "armor-upgrades";
  if (usage.startsWith("installed")) return "weapon-upgrades";
  if (type === "consumable") {
    if (entry.folder === MEDICAL_FOLDER) return "medical";
    return SPELL_FOLDERS.includes(entry.folder) ? "spell" : "other";
  }
  return traits.includes("magical") || traits.includes("magitech") ? "magic" : "gear";
}

/** Trait slug -> the key of its label. */
function traitLabels() {
  const { equipmentTraits, consumableTraits, armorTraits, shieldTraits, weaponTraits } = CONFIG.PF2E;
  return { ...armorTraits, ...shieldTraits, ...equipmentTraits, ...consumableTraits, ...weaponTraits };
}

/** The localized traits and damage types of some entries, each one once. */
function tagsOf(entries) {
  const labels = traitLabels();
  const tags = new Set();
  for (const { system } of entries) {
    for (const trait of system.traits.value) tags.add(labels[trait] ?? trait);
    const damageType = system.damage?.damageType;
    if (damageType) tags.add(CONFIG.PF2E.damageTypes[damageType]);
  }
  return [...tags].map((tag) => game.i18n.localize(tag));
}

function statsOf(entry, improvement) {
  const { system, type } = entry;
  const stats = [];
  if (type === "weapon") {
    const { dice, die, damageType } = system.damage;
    if (die) {
      // The system raises the dice of a weapon only when it starts with one.
      const count = dice === 1 ? Math.max(1, improvement?.dice ?? 1) : dice;
      stats.push(`${count}${die} ${game.i18n.localize(CONFIG.PF2E.damageTypes[damageType])}`);
    }
    if (system.range) stats.push(`${system.range} ft.`);
  } else if (type === "armor") {
    stats.push(`AC +${system.acBonus + (improvement?.bonus ?? 0)}`);
    if (Number.isInteger(system.dexCap)) stats.push(`Dex cap +${system.dexCap}`);
  } else if (type === "shield") {
    stats.push(`Hardness ${system.hardness + (improvement?.hardness ?? 0)}`);
  } else if (type === "ammo" && system.uses?.max > 1) {
    stats.push(`Magazine ${system.uses.max}`);
  }
  if (!stats.length) {
    const labels = traitLabels();
    stats.push(...system.traits.value.slice(0, 3).map((trait) => game.i18n.localize(labels[trait] ?? trait)));
  }
  return stats.join(", ");
}
