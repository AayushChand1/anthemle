'use strict';
/* ---------- classroom quiz ---------- */
const classroom = (() => {
  const d = $('cls'),
    ask = $('cask'),
    opts = $('copts'),
    nextB = $('cnext');
  const LENGTH = 10,
    asked = new Map(); // how often each country was the answer in each kind of quiz
  let queue = [],
    pool = [],
    seen = new Map(), // countries already used in this round, as an answer (2) or a choice (1)
    now = null,
    kind = 'anthem',
    open = false,
    over = false,
    ended = false,
    n = 0,
    total = 0,
    missed = [];
  const alike = (a, b) => same(a, b) || (a.key + b.key).match(/^(TDRO|ROTD)$/); // same tune, or Chad and Romania's flags
  const times = (c) => asked.get(kind + c.key) || 0;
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
        (kind === 'anthem' ? guessable(c) : kind !== 'capital' || capitalOK(c)),
    );
    // countries not asked yet come first, and among those the well-known ones if chosen
    const rank = (c) => times(c) * 2 + (known && !WELL.includes(c.key) ? 1 : 0);
    queue = [];
    for (const c of shuffle(pool).sort((a, b) => rank(a) - rank(b)))
      if (queue.length < LENGTH && !queue.some((x) => alike(x, c))) queue.push(c);
    total = queue.length;
    seen = new Map();
    missed = [];
    n = 0;
    ask2();
  }
  /* wrong choices: new to this round if possible, never the answer to a coming question if avoidable, then neighbours */
  function choices() {
    const cost = (c) =>
      (queue.includes(c) ? 3 : seen.get(c) || 0) * 2 + (c.continent === now.continent ? 0 : 1);
    return shuffle(pool.filter((c) => !alike(c, now)))
      .sort((a, b) => cost(a) - cost(b))
      .slice(0, 3);
  }
  function ask2() {
    now = queue.shift();
    over = ended = false;
    n++;
    asked.set(kind + now.key, times(now) + 1);
    const near = choices();
    near.forEach((c) => seen.set(c, Math.max(1, seen.get(c) || 0)));
    seen.set(now, 2);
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
      listen();
    } else if (kind === 'map') {
      const c = now,
        spot = el('p', 'sketch', 'Loading the map…');
      ask.append(el('h2', '', 'Which country is red?'), spot);
      view.picture(c).then(
        (svg) => spot.replaceWith(svg),
        () =>
          (spot.textContent =
            'The map could not load. Check your connection, or move on to the next question.'),
      );
      listen();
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
    $('cn').textContent = `Question ${n} of ${total}`;
  }
  /* flags and maps: the country's anthem plays along */
  const plays = () => (kind === 'flag' || kind === 'map') && guessable(now);
  function listen() {
    if (!plays()) return void ask.append(el('p', 'quiet', 'No anthem recording for this one.'));
    ask.append(playButton(' mini'));
    player.load(now, { secret: true });
  }
  const playButton = (size = '') => {
    const b = btn('', () => player.toggle(), 'big1' + size);
    b.dataset.mirror = '1';
    b.append(icon('i-play'));
    return b;
  };
  function show(b) {
    if (over) return;
    over = true;
    if (!b || b.c !== now) missed.push(now);
    [...opts.children].forEach((x) => {
      x.disabled = true;
      if (x.c === now) x.className = 'yes';
      else if (x === b) x.className = 'no';
    });
    const pic = kind === 'map' && ask.querySelector('.sketch');
    ask.replaceChildren(pic || flagImg(now, 640), el('h2', '', now.name));
    if (now.story && now.src) ask.append(el('p', '', now.story));
    else if (now.capital) ask.append(el('p', '', `Capital: ${now.capital}`));
    if (kind === 'anthem' || plays()) {
      ask.append(playButton(' mini'));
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
    nextB.textContent = queue.length ? 'Next question' : 'See your score';
    nextB.focus({ preventScroll: true });
  }
  function finish() {
    ended = true;
    player.clear();
    const right = total - missed.length;
    ask.replaceChildren(
      el('h2', '', `${right} of ${total} right`),
      el(
        'p',
        '',
        missed.length ? `To remember: ${missed.map((c) => c.name).join(', ')}.` : 'A perfect round.',
      ),
    );
    opts.replaceChildren();
    $('cn').textContent = 'Round finished';
    $('live2').textContent = `${right} of ${total} right`;
    nextB.textContent = 'Play again';
  }
  nextB.onclick = () => (ended ? fill() : !over ? show() : queue.length ? ask2() : finish());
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
