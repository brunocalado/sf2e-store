# SF2e Store wiki

How to use SF2e Store, for the GM and for the players.

- [Install](#install)
- [Before you start](#before-you-start)
- [Showing a store to the players](#showing-a-store-to-the-players)
- [Finding an item](#finding-an-item)
- [Buying](#buying)
- [Selling](#selling)
- [The five ready-made stores](#the-five-ready-made-stores)
- [Changing one item](#changing-one-item)
- [Editing and creating stores](#editing-and-creating-stores)
- [How a price is worked out](#how-a-price-is-worked-out)
- [Settings](#settings)
- [Macros](#macros)
- [Common questions](#common-questions)

## Install

You need Foundry VTT v14, the Starfinder 2e system (`sf2e`) 1.7.2 or later and the [SF2e Toolkit](https://github.com/brunocalado/sf2e-toolkit) module, which holds the colors, fonts and chat card of the SF2e modules.

1. In Foundry's setup screen, open **Add-on Modules** and click **Install Module**.
2. Paste this manifest link:

   ```
   https://github.com/brunocalado/sf2e-store/releases/latest/download/module.json
   ```

3. Launch your world, open **Manage Modules** and enable **SF2e Store**.

## Before you start

Everything on sale comes from the system's equipment compendium, so there is nothing to import.

For a player to buy and sell, their user needs an assigned character that they own. Set it in the user configuration. Without one, the player can still look through the store, and the window says "Assign a character to buy".

## Showing a store to the players

1. Open the **Items** tab in the sidebar and click **Store**. The GM always has this button.
2. Pick a store in the list at the top left.
3. In **Show to**, choose **Everyone** or one player.
4. Click **Show**. The store opens on their screen.

While a store is showing, your header says who sees it, and those players also have the **Store** button in their Items tab. A player who closes the window can open it again there. Clicking **Show** again also brings it back.

Only one store is open at a time. If you pick another one in the list while the players are looking, their window changes to it.

**Show to** follows whoever is seeing the store, even when a macro showed it. If you pick someone else there, nothing changes for the players until you click **Show**.

The store stays open to them until you close it, even if you leave the game or reload the page. The players can keep buying and selling without you.

Click **Close** to end the visit. The window closes for the players and their button goes away. While nobody is seeing the store, **Close** is dimmed.

## Finding an item

Items are split into tabs: Weapons, Grenades & Ammo, Armor & Shields, Upgrades, Augmentations, Consumables, Magic and Gear. A tab only appears if the store has something in it.

- The search box looks in every tab at once. It ignores capital letters and accents. Type a whole trait or damage type, such as *agile* or *fire*, to find the items that have it.
- **Level** limits the list to a range of levels. It also applies to **My Inventory**.
- **Can afford** hides what the character cannot pay for. Only a player with a character sees it.
- Clicking an item's image opens its sheet.

An item sold in several grades takes a single row. Choose the grade in the row's selector, and the level, price and stats change with it.

## Buying

1. Choose the grade, if the item has more than one.
2. Click **Buy**. The button is disabled when the character does not have enough credits.
3. Set the quantity and check the total.
4. Click **Buy** to confirm.

![The purchase dialog, with the quantity and the total](images/buy-dialog.webp)

The item goes into the inventory, the credits leave the character and a chat message records the purchase. If the character already has the same item in the same grade, the new one adds to its quantity. An item held in hand is not added to, so the new one gets its own entry.

For a few items, the system asks a question first, such as which weapon a crystal goes in. Nothing is charged until the player answers. Closing the question without answering still buys the item, but without the choice.

Some items are sold in lots, and the price then says how many come in each, such as "for 10". The quantity you type is the number of lots.

The store takes credits only. It does not spend UPBs.

If the GM closes the store while the player is setting the quantity, that window closes too and nothing is bought. If the GM changes the price instead, nothing is bought when the player confirms, and a warning says so. The same goes for a change made while the system's question is open.

## Selling

The **My Inventory** tab lists what the character owns and the store buys.

![The My Inventory tab, with what the store pays for each item the character owns](images/my-inventory.webp)

1. Click **Sell** on the item.
2. Set the quantity and check the total.
3. Click **Sell** to confirm.

The store pays half of an item's price unless the GM changed that. Gems, art objects and materials sell for their full price. The total is rounded down to whole credits.

If the item is held, equipped, invested or implanted, the confirmation says so. By the rules an implanted augmentation cannot be resold. The confirmation says that too, and the player can still sell it if the GM allows it.

Upgrades you installed in an item are sold with it and count towards its value. Upgrades it came with are already part of its price.

A container with something inside shows **Empty it first** and cannot be sold until it is empty.

If the GM closes the store before the player confirms, nothing is sold.

These items are not listed:

- currency
- temporary items
- shoddy items
- unidentified items
- anything worth less than 1 credit to the store

The tab does not appear when the store buys nothing.

## The five ready-made stores

| Store | What it sells | Rarities | Prices |
|---|---|---|---|
| General Store | Every category | Common | Normal |
| Arms Dealer | Weapons, grenades, ammunition, armor, shields and upgrades | Common | Normal |
| Augmentation Clinic | Cybertech, biotech, magitech, necrografts and medical items | Common | Normal |
| Magic Shop | Magic items, spell gems and amps | Common | Normal |
| Black Market | Every category | Uncommon and rare | 1.5 times the normal price |

All of them sell items up to level 20, buy at half price and take 20% off items on sale. You can change any of this.

## Changing one item

The GM sees extra controls on each row. What you change is saved in the current store only, and players see it right away.

![The store as the GM sees it, with a price field and buttons to put each item on sale or hide it](images/gm-store.webp)

- To set a price, type it in the price field. It must be a whole number, 1 or more. It applies only to the grade selected in the row. Clear the field to go back to the normal price.
- The tag button puts the item on sale, or ends the sale. Players see the old price crossed out next to the new one.
- The eye button hides the item from players, or shows it again. You still see it in your list.
- The arrow button appears on an item you changed. It undoes the price, the sale and the hiding, in every grade.

A sale and hiding apply to every grade of the item.

To set up a small shop, list what you do not want with the tabs, the search and the level, and click **Hide everything listed** beside the filters. **Show everything listed** does the opposite.

An item marked **No price** has no price in the compendium. Players do not see it until you type one.

## Editing and creating stores

Click **Edit** next to the list of stores. The editor opens on the current store.

![The Store Editor, with the categories, rarities, maximum level and price settings of a store](images/store-editor.webp)

| Field | What it does |
|---|---|
| Name | The name players see at the top of the window |
| Categories | The kinds of item the store sells |
| Rarities | The rarities it sells |
| Maximum level | Items above this level are left out |
| Price multiplier | Multiplies every price. 1 is the normal price, 1.5 is 50% more |
| Pays for items (%) | How much of an item's price the store pays. At 0 it buys nothing |
| Sale discount (%) | How much is taken off items on sale |

Click **Save** to keep the changes and close the editor.

The other buttons act immediately. Save first, because they discard what you have not saved in the form.

- **New** creates a store that starts like the General Store.
- **Duplicate** copies the store as it was last saved, including its prices, sales and hidden items.
- **Delete** removes the store after asking. The last store cannot be deleted.
- **Restore ready-made stores** puts the five original stores back as they came, including deleted ones. Your changes to them are lost. Stores you created are not touched.

After **New** or **Duplicate**, the editor moves to the new store but the players' store stays the same. Pick the new one in the list of the store window when you want to use it.

## How a price is worked out

1. The store starts from the price of the item in the chosen grade.
2. It applies the price multiplier. A price you typed replaces this result, and the multiplier does not touch it.
3. If the item is on sale, it takes off the sale discount. This includes prices you typed.
4. It rounds to whole credits, with a minimum of 1.

For example, an item of 200 credits in the Black Market costs 300. On sale at 20% off, it costs 240.

What the store pays for a character's item depends on the item's own price. The multiplier, typed prices and sales do not change it. The exception is an item marked **No price**: once bought, it is worth the price you had typed for it.

## Settings

The module adds nothing to Foundry's **Configure Settings**. Everything is in the store window and in the editor, and only the GM can change it.

## Macros

The GM can open a store from a macro:

```js
const store = game.modules.get("sf2e-store").api;

// Show the current store to everyone.
await store.show();

// Switch to a store and show it to one user. Both take a name or an id.
await store.show({ store: "Black Market", user: "Player Name" });

// Close it for the players.
await store.close();
```

`open()` opens the window only for whoever runs the macro. A player can use it while the GM is showing them a store.

## Common questions

### A player does not see the Store button.

The store is not being shown to them. Click **Show**.

### A player has no Buy button.

Their user has no assigned character, or they do not own it.

### The GM has no Buy button.

The GM edits the store instead of buying from it.

### Something the character owns is not in My Inventory.

Check the level filter first. If it is not that, see the list of items the store does not buy in [Selling](#selling).

### Does the GM have to be connected for players to trade?

No. While the store is showing, each trade happens in the player's own Foundry.

### An item is missing for the players.

Check whether it is hidden or marked **No price**. If you do not see it either, check the store's categories, rarities and maximum level, and the level filter of the window.

### Does the store run out of items?

No. There is no stock to keep track of.
