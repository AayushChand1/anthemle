# Contributing to Anthemle

Thank you for helping. Small fixes can go straight to a pull request. For a new feature, open an issue first so we can agree on it before you spend time.

## Set up

Fork and clone the repository, then run this in its folder and open the address it prints:

```bash
python3 -m http.server
```

There is nothing to install. The data check needs [Node.js](https://nodejs.org/) 20 or later.

## Add or change a recording

1. Find a recording with a licence that allows reuse. Wikimedia Commons is a good place to look.
2. Listen to all of it and check that it is the current anthem of that country. The Open Assets Hub collection files the wrong anthem under six countries (United States, United Arab Emirates, Angola, Mauritania, Oman and Dominica), so this project uses Wikimedia Commons for those.
3. Edit the country's row in `data/countries.js`. The comment at the top explains every column. Fill in the title, recording, length in seconds, licence and performer. Leave the licence empty only if the recording is in the public domain.
4. Link to the source in your pull request.

## Add or change a fact or national day

Edit the country's row in `data/extras.js`. Keep facts to one or two short sentences, in your own words, and link to a source in the pull request. Do not paste in lyrics.

## Change the daily challenge

The five daily anthems are worked out from the date and the country data (`drawSet` in `js/game.js`). Adding a recording or editing the well-known list can change today's anthems for everyone, which is fine, but mention it in the pull request.

## Change the code

- No frameworks and no build step.
- The scripts share one scope and load in the order listed in `index.html`. Add a new file to that list.
- Format with `npx prettier@3 --write js css scripts`.
- Check that it works with the keyboard and at phone width (375 pixels).

## Before you open a pull request

```bash
node scripts/check-data.mjs
```

The same check runs on GitHub. By contributing, you agree that your code is shared under the MIT licence, and your data under the licences in [data/LICENSE.md](data/LICENSE.md).
