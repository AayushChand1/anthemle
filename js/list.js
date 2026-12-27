'use strict';
/* ---------- list, filter, search ---------- */
const list = $('list'),
  q = $('q'),
  side = $('side');
let continent = 'All',
  shown = [],
  active = -1,
  current = null;
const keys = (s) => s.split(' ').map((k) => byKey.get(k)),
  byLength = (d) =>
    all
      .filter((c) => c.src)
      .sort((a, b) => d * (a.secs - b.secs))
      .slice(0, 20);
const MIX = {
  all: ['All anthems', () => all.filter((c) => c.src)],
  unheard: ['Not heard yet', () => all.filter((c) => c.src && !passport.has(c))],
  cup: [
    'World Cup 2026',
    () =>
      keys(
        'DZ AR AU AT BE BA BR CA CV CO HR CW CZ CD EC EG FR DE GH HT IR IQ CI JP JO MX MA NL NZ NO PA PY PT QA SA SN ZA KR ES SE CH TN TR GB US UY UZ',
      ).sort((a, b) => all.indexOf(a) - all.indexOf(b)),
  ], // GB stands for England and Scotland
  short: ['20 shortest recordings', () => byLength(1)],
  long: ['20 longest recordings', () => byLength(-1)],
  tunes: ['Shared tunes', () => keys('GB LI EE FI GR CY TZ ZM ZA')],
  leaders: ['Words by a leader', () => keys('BF CF CO LR MH SN')],
  new: ['New since 2000', () => keys('XK KZ MR ME MZ NP NE RU RW RS SO GE')],
  none: ['No recording yet', () => all.filter((c) => !c.src)],
};
let mix = 'all';
const inContinent = (l = MIX[mix][1]()) => {
  return continent === 'All' ? l : l.filter((c) => c.continent === continent);
};
all.forEach((c, i) => {
  const li = el('li', c.src ? '' : 'none');
  li.id = 'o' + i;
  li.setAttribute('role', 'option');
  li.setAttribute('aria-selected', 'false');
  const f = c.iso2 ? el('img', 'fl') : el('span', 'fl');
  if (c.iso2) {
    f.loading = 'lazy';
    f.alt = '';
    f.width = 36;
    f.height = 24;
    f.src = flagURL(c, 80);
    f.onerror = () => (f.style.visibility = 'hidden');
  }
  const mid = el('div');
  mid.style.minWidth = 0;
  mid.append(el('div', 'nm', c.name), el('div', 'an', c.src ? c.anthem : 'No recording yet'));
  const end = el('div');
  const eq = el('span', 'eq');
  eq.append(el('i'), el('i'), el('i'));
  end.append(el('span', 'tm', c.src ? fmt(c.secs) : ''), eq);
  li.append(f, mid, end);
  li.onclick = () => pick(c);
  c.li = li;
});
function score(c, t) {
  if (c.nameF === t || (' ' + c.aliasF + ' ').includes(' ' + t + ' ')) return 0;
  if (c.codes.includes(t)) return 1;
  if (c.nameF.startsWith(t)) return 2;
  if ((' ' + c.nameF).includes(' ' + t)) return 3;
  if ((' ' + c.wordsF).includes(' ' + t)) return 4;
  if ((' ' + c.restF).includes(' ' + t)) return 5;
  if (t.length > 2 && c.nameF.includes(t)) return 6;
  return 9;
}
function refresh() {
  const t = fold(q.value).replace(/^st (?=.)/, 'saint '),
    pool = t && mix === 'all' ? inContinent(all) : inContinent(); // search also finds places without a recording
  $('clear').hidden = !q.value;
  shown = t
    ? pool
        .map((c) => [score(c, t), c])
        .filter((x) => x[0] < 9)
        .sort((a, b) => a[0] - b[0])
        .map((x) => x[1])
    : pool;
  list.replaceChildren(...shown.map((c) => c.li));
  list.scrollTop = 0;
  if (!t && current && shown.includes(current)) reveal(current.li, true);
  setActive(t && shown.length ? 0 : -1);
  const n = shown.filter((c) => c.src).length;
  $('count').textContent = t
    ? `${shown.length} ${shown.length === 1 ? 'match' : 'matches'}`
    : !n
      ? `${shown.length} places`
      : n === shown.length
        ? `${n} ${n === 1 ? 'anthem' : 'anthems'}`
        : `${shown.length} places, ${n} anthems`;
  list.hidden = !shown.length;
  $('empty').hidden = !!shown.length;
  $('count').hidden = !shown.length;
  if (!shown.length) {
    $('empty').firstChild.textContent = !t
      ? 'No countries here with this playlist and continent.'
      : mix !== 'all'
        ? `Nothing matches “${q.value.trim()}” in this playlist.`
        : `Nothing matches “${q.value.trim()}”${continent === 'All' ? '. Try a country, capital or two-letter code.' : ` in ${continent}.`}`;
    $('empty').lastChild.hidden = continent === 'All' && mix === 'all';
  }
}
function reveal(li, centre) {
  // scroll only the list, never the page
  const top = li.offsetTop - 0,
    h = list.clientHeight;
  if (centre) {
    const to = top - (h - li.offsetHeight) / 2;
    list.scrollTo({
      top: to,
      behavior: calm.matches || Math.abs(to - list.scrollTop) > h ? 'auto' : 'smooth',
    });
  } else if (top < list.scrollTop) list.scrollTop = top - 6;
  else if (top + li.offsetHeight > list.scrollTop + h) list.scrollTop = top + li.offsetHeight - h + 6;
}
function setActive(i) {
  if (shown[active]) shown[active].li.classList.remove('act');
  all.forEach((c) => c.li.classList.remove('act'));
  active = i;
  const c = shown[i];
  if (c) {
    c.li.classList.add('act');
    reveal(c.li);
    q.setAttribute('aria-activedescendant', c.li.id);
  } else q.removeAttribute('aria-activedescendant');
}
function openList(o) {
  side.classList.toggle('open', o);
  q.setAttribute('aria-expanded', String(o || !small.matches));
}
small.addEventListener('change', () => openList(false));
openList(false);
function pick(c) {
  q.value = '';
  refresh();
  q.blur();
  openList(false);
  tapped(c);
}
function tapped(c, o) {
  if (game.on && !game.over) game.choose(c);
  else select(c, o);
}
for (const name of ['All', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania']) {
  const b = el('button', '', name);
  b.setAttribute('aria-pressed', String(name === 'All'));
  b.onclick = () => setContinent(name);
  $('chips').append(b);
}
function setMix(m) {
  mix = $('mix').value = m;
}
for (const m in MIX) {
  const o = el('option', '', MIX[m][0]);
  o.value = m;
  $('mix').append(o);
}
$('mix').onchange = () => {
  mix = $('mix').value;
  refresh();
};
function setContinent(name, still) {
  continent = name;
  [...$('chips').children].forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === name)));
  refresh();
  if (!still) view.region(name);
}
$('empty').lastChild.onclick = () => {
  setMix('all');
  setContinent('All');
  q.focus();
};
$('clear').onclick = () => {
  q.value = '';
  refresh();
  q.focus();
};
$('close').onclick = () => {
  q.value = '';
  refresh();
  q.blur();
  openList(false);
};
q.oninput = refresh;
q.onblur = () => setActive(-1);
q.onfocus = () => {
  openList(true);
  if (fold(q.value) && shown.length) setActive(0);
  if (!q.value && current && shown.includes(current)) reveal(current.li, true);
};
q.onkeydown = (e) => {
  if (e.isComposing) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!shown.length) return;
    const d = e.key === 'ArrowDown' ? 1 : -1,
      from = active < 0 ? (current ? shown.indexOf(current) : -1) : active;
    setActive(from < 0 ? (d > 0 ? 0 : shown.length - 1) : (from + d + shown.length) % shown.length);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (shown[active]) pick(shown[active]);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    if (q.value) {
      q.value = '';
      refresh();
    } else {
      setActive(-1);
      q.blur();
      openList(false);
    }
  }
};
