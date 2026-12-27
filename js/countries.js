'use strict';
/* ---------- countries ---------- */
const FOLD = { ł: 'l', ı: 'i', ø: 'o', đ: 'd', ß: 'ss', æ: 'ae', ə: 'e', ð: 'd', þ: 'th' };
const fold = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[łıøđßæəðþ]/g, (c) => FOLD[c])
    .replace(/['’.]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const all = CATALOGUE.map((r) => {
  const [
    iso2,
    iso3,
    name,
    official,
    capital,
    continent,
    sub,
    lang,
    pop,
    popYear,
    anthem,
    src,
    secs,
    licence,
    by,
    words,
  ] = r;
  const [wiki = '', lyrics = 0, day = '', dayName = '', story = ''] = MORE[iso2] || [];
  return {
    wiki,
    lyrics,
    day,
    dayName,
    story,
    iso2,
    iso3,
    name,
    official,
    capital,
    continent,
    sub,
    lang,
    pop,
    popYear,
    anthem,
    src,
    secs,
    licence,
    by,
    key: iso2 || iso3,
    codes: [iso2, iso3].filter(Boolean).map(fold),
    nameF: fold(name),
    aliasF: fold(words),
    wordsF: fold(official + ' ' + words),
    restF: fold(capital + ' ' + anthem),
  };
});
const byKey = new Map(all.map((c) => [c.key, c]));
const flagURL = (c, w) => `https://flagcdn.com/w${w}/${c.iso2.toLowerCase()}.png`;
function audioURLs(c) {
  if (/^https?:/.test(c.src)) return [c.src];
  if (/^.\/..\//.test(c.src)) {
    const p = c.src.split('/').map(encodeURIComponent).join('/');
    return [`${COMMONS}transcoded/${p}/${p.split('/')[2]}.mp3`, COMMONS + p];
  }
  const p = `anthems/${c.key.toLowerCase()}/anthem.mp3`;
  return [`${CDN}gh/${SET}@${REV}/${p}`, `https://raw.githubusercontent.com/${SET}/${REV}/${p}`];
}
const sourcePage = (c) =>
  /^https?:/.test(c.src)
    ? c.src
    : 'https://commons.wikimedia.org/wiki/File:' +
      encodeURIComponent(c.src.replace(/^.\/..\//, '').replace(/ /g, '_'));
