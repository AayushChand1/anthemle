'use strict';
/* ---------- opening card: national days and the daily game ---------- */
const MONTHS = 'January February March April May June July August September October November December'.split(
  ' ',
);
const dayText = (d) => +d.slice(3) + ' ' + MONTHS[+d.slice(0, 2) - 1];
function home() {
  const card = $('card');
  card.className = 'float card hint';
  card.hidden = false;
  card.scrollTop = 0;
  card.replaceChildren(
    el('h2', '', 'Hear the world’s anthems'),
    el('p', 'x', 'Choose a country on the map or in the list. Or test yourself: five mystery anthems a day.'),
    btn(game.dailyLabel(), () => game.daily()),
  );
  const now = new Date(),
    today = String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const withDay = all.filter((c) => c.day && c.src),
    next = [...new Set(withDay.map((c) => c.day))].sort(),
    date = next.find((d) => d >= today) || next[0];
  const box = el('div', 'day');
  box.append(el('p', '', date === today ? 'Today' : 'Next national day'));
  withDay
    .filter((c) => c.day === date)
    .sort((a, b) => b.pop - a.pop)
    .slice(0, 3)
    .forEach((c) => {
      const t = el('span');
      t.append(
        el('b', '', c.name),
        el('span', '', date === today ? c.dayName : `${dayText(date)}, ${c.dayName}`),
      );
      box.append(
        add(
          btn('', () => pick(c), ''),
          flagImg(c),
          t,
        ),
      );
    });
  card.append(box);
}
function deselect() {
  if (current) {
    current.li.classList.remove('on');
    current.li.setAttribute('aria-selected', 'false');
    view.mark(current, null);
    current = null;
  }
  player.clear();
  document.title = 'Anthemle';
  history.replaceState(null, '', location.pathname + location.search);
}
