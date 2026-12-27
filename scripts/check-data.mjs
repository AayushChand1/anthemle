// Checks data/countries.js and data/extras.js for mistakes. No packages needed.
// Run from the project folder: node scripts/check-data.mjs
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const problems = [];
const check = (ok, message) => ok || problems.push(message);

const { CATALOGUE, MORE } = vm.runInNewContext(
  `${read('data/countries.js')}\n${read('data/extras.js')}\n;({ CATALOGUE, MORE })`,
);

const CONTINENTS = ['Africa', 'Americas', 'Antarctic', 'Asia', 'Europe', 'Oceania'];
const TEXT = [0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 13, 14, 15];
const NUMBER = [8, 9, 12];
const keys = new Set();

for (const row of CATALOGUE) {
  const [iso2, iso3, name, , , continent, , , , , anthem, recording, seconds] = row;
  const who = name || JSON.stringify(row).slice(0, 60);
  check(row.length === 16, `${who}: has ${row.length} columns, expected 16`);
  check(
    TEXT.every((i) => typeof row[i] === 'string'),
    `${who}: a text column is not text`,
  );
  check(
    NUMBER.every((i) => Number.isFinite(row[i])),
    `${who}: a number column is not a number`,
  );
  check(iso2 === '' || /^[A-Z]{2}$/.test(iso2), `${who}: bad two-letter code "${iso2}"`);
  check(/^[A-Z]{3}$/.test(iso3), `${who}: bad three-letter code "${iso3}"`);
  check(CONTINENTS.includes(continent), `${who}: unknown continent "${continent}"`);
  check(
    !recording || (anthem && seconds > 0),
    `${who}: a recording needs an anthem title and a length in seconds`,
  );
  check(!/^http:/.test(recording), `${who}: the recording must use https`);
  const key = iso2 || iso3;
  check(!keys.has(key), `${who}: code ${key} is used twice`);
  keys.add(key);
}

for (const [key, row] of Object.entries(MORE)) {
  check(keys.has(key), `extras: ${key} is not in data/countries.js`);
  check(row.length === 5, `extras: ${key} has ${row.length} columns, expected 5`);
  const [, lyrics, day, dayName] = row;
  check(lyrics === 0 || lyrics === 1, `extras: ${key} lyrics flag must be 0 or 1`);
  check(Boolean(day) === Boolean(dayName), `extras: ${key} needs both a national day and its name`);
  if (day) {
    const [month, date] = day.split('-').map(Number);
    const real =
      /^\d\d-\d\d$/.test(day) &&
      new Date(Date.UTC(2024, month - 1, date)).getUTCMonth() === month - 1 &&
      date > 0;
    check(real, `extras: ${key} has an impossible date "${day}", use month-day such as 07-14`);
  }
}

// country codes written by hand in the scripts must exist too
const codes = (text) => text.split(' ').filter(Boolean);
const used = [
  ...[...read('js/list.js').matchAll(/keys\(\s*'([A-Z ]+)'/g)].flatMap((m) => codes(m[1])),
  ...codes(read('js/game.js').match(/WELL\s*=\s*'([A-Z ]+)'/)?.[1] ?? ''),
];
check(used.length > 50, 'could not find the playlists in js/list.js and js/game.js');
for (const code of used) check(keys.has(code), `playlists: unknown country code ${code}`);

// every script must be loaded by the page, and every loaded file must exist
const page = read('index.html');
const loaded = [...page.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
for (const folder of ['data', 'js'])
  for (const file of readdirSync(new URL(`${folder}/`, root)).filter((f) => f.endsWith('.js')))
    check(loaded.includes(`${folder}/${file}`), `${folder}/${file} is not loaded by index.html`);
for (const file of loaded) {
  try {
    new vm.Script(read(file), { filename: file });
  } catch (error) {
    problems.push(`${file}: ${error.message}`);
  }
}

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join('\n'));
  process.exit(1);
}
console.log(
  `✓ ${CATALOGUE.length} places, ${CATALOGUE.filter((r) => r[11]).length} recordings, no problems found`,
);
