# SF2e Store

When the party goes shopping, the game stops while everyone looks up prices and edits credits by hand.

SF2e Store opens a shop window on the players' screens with the official Starfinder 2e equipment. They search, buy and sell from their own character, and the credits and items change on the sheet.

![The store as a player sees it, with weapons, grades, prices, items on sale and the character's credits](docs/images/player-store.webp)

[![Buy Me a Coffee](https://img.shields.io/badge/Buy_Me_a_Coffee-Donate-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/mestredigital) [![More Modules](https://img.shields.io/badge/Foundry%20VTT-More%20Modules-red?style=for-the-badge&logo=gamepad)](https://mestredigital.online/pages/projetos-en)

**[Read the user guide](docs/WIKI.md)**

## What it does

### For the players

Players browse the equipment by category, search it by name, and filter it by level or by what their character can afford. An item with several grades takes one row, with a selector that updates the level, price and stats. Clicking an item's image opens its sheet.

When they buy, the credits leave the character and the item goes into the inventory. They can also sell what they own, at half price by default. Each trade is recorded in the chat.

### For the GM

The GM chooses which store is open and shows it to everyone or to a single player. Changes to a store reach the players' windows right away.

![The store as the GM sees it, with a price field and buttons to put each item on sale or hide it](docs/images/gm-store.webp)

In each store, the GM can:

- hide an item, put it on sale or type a new price for it
- choose the categories, rarities and maximum level it sells
- raise or lower all prices with a multiplier
- set how much it pays for the characters' items

Stores can also be created, duplicated and deleted.

### The ready-made stores

- General Store: common items of every category.
- Arms Dealer: weapons, grenades, ammunition, armor, shields and upgrades.
- Augmentation Clinic: augmentations and medical items.
- Magic Shop: magic items, spell gems and amps.
- Black Market: uncommon and rare items of every category, at 1.5 times the normal price.

## Quick start

1. Assign a character to each player who will buy or sell.
2. Open the **Items** tab in the sidebar and click **Store**.
3. Pick a store in the list at the top.
4. Choose who sees it in **Show to** and click **Show**.
5. Click **Close** when the shopping is over.

The [user guide](docs/WIKI.md) explains every control, how prices are worked out and how to open a store from a macro.

## Installation

Install it with this manifest link:

```
https://github.com/brunocalado/sf2e-store/releases/latest/download/module.json
```

It needs Foundry VTT v14, the Starfinder 2e system 1.7.2 or later and the [SF2e Toolkit](https://github.com/brunocalado/sf2e-toolkit) module, which holds the colors, fonts and chat card of the SF2e modules.

## For developers

- Macros and other modules can open and close a store. See [Macros](docs/WIKI.md#macros).
- [Changelog](CHANGELOG.md).

## License and credits

The module's code is licensed under the GNU General Public License version 3. See [LICENSE](LICENSE).

The module ships no fonts, art or sounds. [docs/ASSETS.md](docs/ASSETS.md) says where what you see comes from.

It also ships no rules text: the items, their prices and their descriptions are read from the Starfinder 2e system installed in your world, and stay under that system's own licenses.

SF2e Store uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo's Community Use Policy ([paizo.com/licenses/communityuse](https://paizo.com/licenses/communityuse)). We are expressly prohibited from charging you to use or access this content. SF2e Store is not published, endorsed, or specifically approved by Paizo. For more information about Paizo Inc. and Paizo products, visit [paizo.com](https://paizo.com).

To contact the author, open an issue at [github.com/brunocalado/sf2e-store](https://github.com/brunocalado/sf2e-store/issues).

## 🧰 My Starfinder 2e Modules

| Module | Description |
| :--- | :--- |
| 🧑‍🚀 [**Character Builder**](https://github.com/brunocalado/sf2e-builder) | Creates a character in one window, from ancestry to equipment, and plans levels 2 to 20. |
| ⚔️ [**Combater**](https://github.com/brunocalado/sf2e-combater) | Counts actions and reactions, suggests full turns, and records what the party knows about each enemy. |
| ☢️ [**Hazarder**](https://github.com/brunocalado/sf2e-hazarder) | Runs hazards: their turns, their actions, and the checks that disable them. |
| 📜 [**Quick Rules**](https://github.com/brunocalado/sf2e-quickrules) | One search for every rule, condition, action, trait, spell and item. |
| 🚀 [**Starship Battle**](https://github.com/brunocalado/sf2e-sbattle) | Tactical starship combat, with the crew at their stations and a sensor map. |
| 🎲 [**Stellar Rolls**](https://github.com/brunocalado/sf2e-stellar-rolls) | The GM asks for a check, and everyone watches the dice land on a 3D table made from the map. |
| 🛒 [**Store**](https://github.com/brunocalado/sf2e-store) | A shop window where players search, buy and sell the official equipment. |
| 🐾 [**Summons**](https://github.com/brunocalado/sf2e-summons) | Puts summoned creatures on the map and removes them when the spell ends. |
| 🎨 [**Toolkit**](https://github.com/brunocalado/sf2e-toolkit) | The look shared by these modules. It does nothing alone; the others require it. |
| 👁️ [**Visioner**](https://github.com/brunocalado/sf2e-visioner) | Tracks who can see whom, and how much cover each target has. |
