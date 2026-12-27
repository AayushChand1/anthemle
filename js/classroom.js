'use strict';
/* ---------- classroom quiz ---------- */
const classroom = (() => {
  const d = $('cls'),
    ask = $('cask'),
    opts = $('copts'),
    nextB = $('cnext');
  let queue = [],
    pool = [],
    now = null,
    kind = 'anthem',
    open = false,
    over = false,
    n = 0;
  const capitalOK = (c) => c.capital && !(' ' + fold(c.capital) + ' ').includes(' ' + c.nameF + ' ');
  function fill() {
    kind = $('ckind').value;
    const where = $('cwhere').value,
      known = $('clevel').value === 'known';
    pool = all.filter(
      (c) =>
        c.iso2 &&
        c.pop > 3e5 &&
        (where === 'All' || c.continent === where) &&
        (kind === 'flag' || (kind === 'anthem' ? guessable(c) : capitalOK(c))),
    );
    const first = known ? pool.filter((c) => WELL.includes(c.key)) : pool;
    queue = shuffle(first);
    n = 0;
    ask2();
  }
  function ask2() {
    if (!queue.length)
      queue = shuffle($('clevel').value === 'known' ? pool.filter((c) => WELL.includes(c.key)) : pool);
    now = queue.shift();
    over = false;
    n++;
    const near = shuffle(pool.filter((c) => !same(c, now)))
      .sort((a, b) => (b.continent === now.continent) - (a.continent === now.continent))
      .slice(0, 3);
    ask.replaceChildren();
    player.clear();
    if (kind === 'anthem') {
      ask.append(el('h2', '', 'Whose anthem is this?'), playButton());
      player.load(now, { secret: true });
    } else if (kind === 'flag') {
      const f = flagImg(now, 640);
      f.alt = 'Flag to identify';
      f.onerror = () =>
        f.replaceWith(
          el('p', '', 'The flag could not load. Check your connection, or move on to the next question.'),
        );
      ask.append(el('h2', '', 'Whose flag is this?'), f);
    } else
      ask.append(
        el(
          'h2',
          '',
          `${now.capital} ${now.capital.includes(',') ? 'are the capitals' : 'is the capital'} of which country?`,
        ),
      );
    opts.replaceChildren(
      ...shuffle([now, ...near]).map((c) => {
        const b = btn(c.name, () => show(b), '');
        b.c = c;
        return b;
      }),
    );
    nextB.textContent = 'Show answer';
    $('cn').textContent = `Question ${n}`;
  }
  const playButton = () => {
    const b = btn('', () => player.toggle(), 'big1');
    b.dataset.mirror = '1';
    b.append(icon('i-play'));
    return b;
  };
  function show(b) {
    if (over) return;
    over = true;
    [...opts.children].forEach((x) => {
      x.disabled = true;
      if (x.c === now) x.className = 'yes';
      else if (x === b) x.className = 'no';
    });
    ask.replaceChildren(flagImg(now, 640), el('h2', '', now.name));
    if (now.story && now.src) ask.append(el('p', '', now.story));
    else if (now.capital) ask.append(el('p', '', `Capital: ${now.capital}`));
    if (kind === 'anthem') {
      player.reveal();
    } else if (now.src) {
      const c = now,
        h = btn(
          'Hear the anthem',
          () => {
            h.replaceWith(playButton());
            player.load(c);
          },
          'btn',
        );
      ask.append(h);
    }
    $('live2').textContent =
      (b ? (b.c === now ? 'Correct. ' : 'Not right. ') : '') + `The answer is ${now.name}`;
    nextB.textContent = 'Next question';
    nextB.focus({ preventScroll: true });
  }
  nextB.onclick = () => (over ? ask2() : show());
  function start() {
    $('gdlg').close();
    if (game.on) game.quit(true);
    deselect();
    home();
    open = true;
    d.showModal();
    fill();
  }
  d.onclose = () => {
    if (!open) return;
    open = false;
    player.clear();
  };
  $('cx').onclick = () => d.close();
  $('gclass').onclick = start;
  for (const k of ['ckind', 'cwhere', 'clevel']) $(k).onchange = fill;
  $('cfs').onclick = () => $('fs').onclick();
  if (!document.fullscreenEnabled) $('cfs').hidden = true;
  d.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-4]$/.test(e.key) && !over) opts.children[e.key - 1]?.click();
    else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextB.click();
    }
  });
  return { start };
})();
