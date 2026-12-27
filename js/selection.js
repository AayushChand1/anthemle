'use strict';
/* ---------- selection ---------- */
function select(c, { move = true } = {}) {
  if (game.on) game.quit(true);
  const old = current;
  current = c;
  if (old) {
    old.li.classList.remove('on');
    old.li.setAttribute('aria-selected', 'false');
  }
  c.li.classList.add('on');
  c.li.setAttribute('aria-selected', 'true');
  if (c.li.isConnected && !small.matches) reveal(c.li, true);
  document.title = c.name + ' · Anthemle';
  if (location.hash.slice(1) !== c.key) history.replaceState(null, '', '#' + c.key);
  showCard(c);
  view.mark(old, c);
  if (move) view.go(c);
  player.load(c);
}
function showCard(c) {
  const card = $('card');
  card.className = 'float card';
  card.hidden = false;
  card.replaceChildren();
  card.scrollTop = 0;
  const x = el('button', 'icon');
  x.id = 'hide';
  x.setAttribute('aria-label', 'Hide country details');
  x.innerHTML = '<svg class="i"><use href="#i-x"/></svg>';
  x.onclick = () => (card.hidden = true);
  card.append(x);
  const head = el('header'),
    names = el('div');
  if (c.iso2) {
    const f = el('img', 'big');
    f.alt = 'Flag of ' + c.name;
    f.src = flagURL(c, 320);
    f.onerror = () => f.remove();
    head.append(f);
  }
  names.append(el('h2', '', c.name));
  if (c.official !== c.name) names.append(el('p', 'off', c.official));
  head.append(names);

  // the anthem comes first, the country facts after it
  const song = el('section', 'song');
  song.append(el('p', 'k', 'National anthem'), el('h3', '', c.anthem || 'Title not listed'));
  if (c.story) song.append(el('p', '', c.story));
  const acts = el('div', 'acts'),
    sh = btn(
      '',
      () => share(c.src ? `National anthem: ${c.name}` : c.name + ' on Anthemle', link(c.key)),
      '',
    );
  sh.append(icon('i-share'), 'Share');
  if (c.wiki) {
    const a = el('a');
    a.href = 'https://en.wikipedia.org/wiki/' + encodeURIComponent(c.wiki.replace(/ /g, '_'));
    a.target = '_blank';
    a.rel = 'noopener';
    a.title = c.lyrics ? 'Read the lyrics on Wikipedia' : 'Read about the anthem on Wikipedia';
    a.append(icon('i-text'), c.lyrics ? 'Lyrics' : 'About');
    acts.append(a);
  }
  acts.append(sh);
  song.append(acts);

  const dl = el('dl');
  const row = (k, v) => {
    if (v) dl.append(add(el('div'), el('dt', '', k), el('dd', '', v)));
  };
  row('Capital', c.capital);
  row('Region', c.sub || c.continent);
  row(c.lang.includes(',') ? 'Languages' : 'Language', c.lang);
  row(
    'Population',
    c.pop
      ? new Intl.NumberFormat('en', {
          notation: 'compact',
          compactDisplay: 'long',
          maximumSignificantDigits: 3,
        }).format(c.pop) + ` (${c.popYear})`
      : '',
  );
  if (c.day) row('National day', dayText(c.day) + ', ' + c.dayName);
  card.append(head, song, dl);
  const p = el('p', 'credit');
  if (c.src) {
    const a = el('a', '', 'Recording');
    a.href = sourcePage(c);
    a.target = '_blank';
    a.rel = 'noopener';
    p.append(a, `: ${c.licence || 'public domain'}${c.by ? ', ' + c.by : ''}`);
  } else p.textContent = 'No openly licensed recording has been found for this one yet.';
  card.append(p);
}
const playable = () => {
  const l = inContinent().filter((c) => c.src);
  return l.length ? l : all.filter((c) => c.src);
};
function step(d) {
  if (game.on) return;
  const l = playable();
  let i = current ? l.indexOf(current) : -1;
  if (i < 0) {
    // current country is not in this list: continue from its place in the alphabet
    if (current) {
      const at = all.indexOf(current);
      i = l.findIndex((c) => all.indexOf(c) > at);
      if (i < 0) i = l.length;
      i = d > 0 ? i - 1 : i;
    } else i = d > 0 ? -1 : 0;
  }
  if (l.length) select(l[(i + d + l.length) % l.length]);
}
function random() {
  if (game.on) return;
  const l = playable().filter((c) => c !== current);
  if (l.length) select(l[(Math.random() * l.length) | 0]);
}
