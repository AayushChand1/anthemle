<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="logo/logo-dark.svg">
    <img src="logo/logo.svg" alt="Anthemle" height="72">
  </picture>
</h1>

Hear the world's national anthems on a map, then guess which country they belong to.

![Anthemle showing a country on the map with its flag, facts and anthem](docs/screenshot.jpg)

- **Map and list:** choose any of 239 countries and territories on a globe or flat map. 193 have a recording.
- **Daily challenge:** five mystery anthems, the same for everyone each day, with four guesses each.
- **Practice and classroom quiz:** rounds by continent, or ten questions on anthems, flags, maps or capitals in large text for a projector.
- **Passport:** ten seconds of listening stamps a country.
- **Playlists, national days, anthem facts and links to lyrics.**

There are no accounts, API keys, tracking scripts or build step. Scores and stamps stay in your browser.

## Run it

```bash
python3 -m http.server
```

Open the address it prints. You need an internet connection for the map, flags, font and audio.

To put your own copy online, upload the folder to any static host. On GitHub: **Settings → Pages → Deploy from a branch → `main`, `/ (root)`**.

## How it is organised

| Path | What is in it |
|---|---|
| `index.html` | Page structure, icons and dialogs |
| `logo/` | Logo for light and dark backgrounds, app icons, picture for shared links |
| `css/style.css` | All styles |
| `data/countries.js` | One row per country: names, capital, languages, anthem, recording |
| `data/extras.js` | Anthem facts, national days and lyrics links |
| `js/util.js` | Shared helpers, addresses of outside services, sharing |
| `js/countries.js` | Turns the data rows into country objects |
| `js/list.js` | Country list, search, continent filter, playlists |
| `js/selection.js` | Selecting a country, the country card, previous, next, random |
| `js/player.js` | Audio player |
| `js/map.js` | Globe, flat map and the pictures in the map quiz |
| `js/home.js` | Opening card and national days |
| `js/passport.js` | Passport |
| `js/game.js` | Daily challenge and practice |
| `js/classroom.js` | Classroom quiz |
| `js/main.js` | Full screen, help, keyboard, start-up |
| `scripts/check-data.mjs` | Finds mistakes in the data; runs on every pull request |

The scripts are plain files that share one scope and load in the order listed in `index.html`.

## Links and shortcuts

`#NP` opens a country by its two-letter code, and `#daily` opens the daily challenge.

`/` search, `Space` play or pause, `←` `→` previous or next, `M` mute, `+` `-` zoom. In the classroom quiz, `1` to `4` answer and `→` moves on.

## Help out

Fixes, facts and recordings are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). These UN members still need an openly licensed recording: Bhutan, Bosnia and Herzegovina, Cameroon, DR Congo, Guinea-Bissau, Ivory Coast, Kiribati, Mongolia, North Korea, North Macedonia, Samoa, Solomon Islands, Togo, Tuvalu.

## Known limits

- Afghanistan's recording is the 2006–2021 anthem. It is labelled that way and left out of the game.
- National days that move each year have one fixed date.
- Lyrics are linked, not copied, because many texts and translations are still in copyright.
- Borders come from Natural Earth. They show who controls an area and do not endorse any claim.

## Licence

The code is under the [MIT licence](LICENSE). The data comes from other projects and keeps their terms (ODbL and CC BY-SA); see [data/LICENSE.md](data/LICENSE.md). Each country card links to its recording and that recording's licence.

## Author

Tool by [Aayush Chand](https://aayush-chand.com.np/).
