# Skerryhold

A free 3D hex trading game for the browser. Settle islands, trade goods, and send the storm to someone else.

**[Play it](https://skerryhold.com/play/)** · [Rules](https://skerryhold.com/how-to-play/) · [Report a bug](https://skerryhold.com/feedback/)

![A game in progress on Round Island](public/img/board.webp)

## Run it

You need Node 22 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:8800/play/. You get the full game against bots, the tutorial and the website. No account or key is needed. Online rooms and sign-in need the live server, so they do nothing here.

```sh
npm test
```

plays hundreds of whole games and checks the rules at every step. It takes about a minute.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/game` | Rules (`engine.js`), bots (`bots.js`), one table of players (`table.js`). No browser code, no dependencies |
| `src/client` | The 3D board (`scene.js`, `models.js`), the cards and wooden table (`hud3d.js`), menus, sound, tutorial |
| `site` | The website |
| `public` | Pictures and icons |
| `test` | The checks |

A few names in the code are older than the ones on screen: `trail` is a Road, `hamlet` a Hut, `town` a Castle, `warden` a Knight, `blaze` Road Builder, `windfall` Harvest and `levy` Monopoly.

## What is not here

The online server is private. It holds the rooms, accounts and reports, and keeping it closed protects players. This repository has no player data and no keys.

## Help out

Read [CONTRIBUTING.md](CONTRIBUTING.md). Small fixes are welcome without asking first.

## Licence

The code is [MIT](LICENSE). The pictures and the Skerryhold name are not: see [ART.md](ART.md).

Skerryhold is an independent game. It is not made, endorsed or licensed by CATAN GmbH, Catan Studio or Colonist.
