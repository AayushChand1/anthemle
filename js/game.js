'use strict';
/* ---------- game: hear an anthem, find its country ---------- */
const WELL =
  'US GB FR DE IT ES PT BR AR MX CA AU NZ JP CN KR IN RU TR GR NL BE SE NO DK FI IE CH AT PL UA EG ZA NG KE MA IL SA ID TH VN PK CO CL PE CU JM'.split(
    ' ',
  );
const TUNES = [
  ['GB', 'LI'],
  ['EE', 'FI'],
  ['GR', 'CY'],
  ['TZ', 'ZM'],
]; // same melody, so either country is a right answer
const same = (a, b) => a === b || TUNES.some((t) => t.includes(a.key) && t.includes(b.key));
const guessable = (c) => c.src && c.iso2 && c.key !== 'AF'; // Afghanistan's recording is a former anthem
const game = (() => {
  const TRIES = 4,
    ROUNDS = 5,
    wellKnown = WELL.map((k) => byKey.get(k)).filter(guessable);
  const others = (lo, hi) =>
    all
      .filter((c) => guessable(c) && !WELL.includes(c.key) && c.pop >= lo && c.pop < hi)
      .sort((a, b) => (a.key < b.key ? -1 : 1));
  const d = $('gdlg');
  let g = null;
  /* the daily set depends only on the date, so everybody gets the same five */
  const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const dayNo = () => {
    const t = new Date();
    return (
      Math.round((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.UTC(2026, 11, 27)) / 864e5) + 1
    );
  };
  const POOLS = [
    [wellKnown, 2],
    [others(8e6, 1e12), 2],
    [others(1e6, 8e6), 1],
  ];
  function drawSet(n, avoid) {
    // two well-known, two larger and one smaller country, at most two from any continent
    const rnd = rng(n * 7919 + 17),
      set = [];
    for (const [pool, k] of POOLS) {
      let left = k;
      for (const c of shuffle(pool, rnd))
        if (
          left &&
          !avoid.includes(c) &&
          !set.some((s) => same(s, c)) &&
          set.filter((s) => s.continent === c.continent).length < 2
        ) {
          set.push(c);
          left--;
        }
    }
    return set;
  }
  const past = []; // worked out in order from day 1, so a country never returns within a week
  function dailySet(n) {
    if (n < 1) return drawSet(n, []);
    while (past.length < n) past.push(drawSet(past.length + 1, past.slice(-7).flat()));
    return past[n - 1];
  }
  const right = (k, a) => k !== '-' && same(byKey.get(k), a);
  const points = (tries, a) => {
    const i = tries.findIndex((k) => right(k, a));
    return i < 0 ? 0 : TRIES - i;
  };
  const done = (tries, a) => tries.length >= TRIES || tries.some((k) => k === '-' || right(k, a));
  const savedDaily = () => {
    const s = json('daily', null);
    return s && s.n === dayNo() && Array.isArray(s.tries) ? s : null;
  };
  const finished = (s) =>
    !!s && s.tries.length === ROUNDS && done(s.tries[ROUNDS - 1], dailySet(s.n)[ROUNDS - 1]);
  const total = (s, set) => s.reduce((n, t, i) => n + points(t, set[i]), 0);
  function dailyLabel() {
    const s = savedDaily();
    return finished(s)
      ? `Today’s score: ${total(s.tries, dailySet(s.n))} of ${ROUNDS * TRIES}`
      : s
        ? 'Continue today’s challenge'
        : 'Play today’s challenge';
  }

  function begin(state) {
    if (g) clearMap();
    if (d.open) d.close();
    if ($('cls').open) $('cls').close();
    deselect();
    q.value = '';
    setMix('all');
    document.body.classList.add('gaming');
    openList(false);
    q.placeholder = 'Search for a country to guess';
    g = state;
    document.title = 'Guess the anthem · Anthemle';
  }
  function daily() {
    const n = dayNo(),
      s = savedDaily(),
      set = dailySet(n);
    begin({ daily: true, n, set, tries: s ? s.tries : [[]], i: 0, pick: null });
    setContinent('All');
    g.i = g.tries.length - 1;
    if (finished(s)) summary();
    else if (done(g.tries[g.i], set[g.i])) {
      g.i++;
      g.tries.push([]);
      round();
    } else round();
  }
  function practice(where, level) {
    let pool = (level === 'all' ? all.filter(guessable) : wellKnown).filter(
      (c) => where === 'All' || c.continent === where,
    );
    begin({ daily: false, where, level, pool, queue: [], set: [], tries: [[]], i: 0, pick: null, won: 0 });
    setContinent(where);
    deal();
    round();
  }
  function deal() {
    if (!g.queue.length) {
      const fresh = all.filter(
        (c) => guessable(c) && (g.where === 'All' || c.continent === g.where) && !g.set.includes(c),
      );
      g.queue = shuffle(!g.set.length ? g.pool : fresh.length ? fresh : g.pool);
      if (g.queue.length > 1 && g.queue[0] === g.set[g.i - 1]) g.queue.push(g.queue.shift());
    }
    g.set[g.i] = g.queue.shift();
  }
  const answer = () => g.set[g.i],
    tries = () => g.tries[g.i];
  function clearMap() {
    all.forEach((c) => view.miss(c, false));
    if (g.pick) view.mark(g.pick, null);
    if (g.shown) view.mark(g.shown, null);
    g.pick = g.shown = null;
  }
  function round() {
    clearMap();
    g.msg = '';
    tries()
      .filter((k) => k !== '-')
      .forEach((k) => view.miss(byKey.get(k), true));
    if (g.i) view.region(g.daily ? 'All' : g.where);
    player.load(answer(), { secret: true });
    draw();
  }
  function choose(c) {
    if (!g || g.end || done(tries(), answer())) return;
    if (!guessable(c)) {
      g.msg = `${c.name} is not in the game.`;
      return draw();
    }
    if (tries().includes(c.key)) {
      g.msg = `You have already tried ${c.name}.`;
      return draw();
    }
    view.mark(g.pick, c);
    g.pick = c;
    g.msg = '';
    draw(true);
  }
  function guess() {
    const c = g.pick;
    if (!c) return;
    g.pick = null;
    view.mark(c, null);
    tries().push(c.key);
    if (!same(c, answer())) view.miss(c, true);
    save();
    if (done(tries(), answer())) reveal();
    else draw();
  }
  function giveUp() {
    if (g.pick) {
      view.mark(g.pick, null);
      g.pick = null;
    }
    tries().push('-');
    save();
    reveal();
  }
  function reveal() {
    const a = answer();
    if (points(tries(), a)) g.won++;
    g.shown = a;
    player.reveal();
    draw(true);
    view.mark(null, a);
    view.go(a);
    $('live').textContent = `${points(tries(), a) ? 'Correct' : 'The answer'}: ${a.name}`;
  }
  function save() {
    if (!g.daily) return;
    store.set('daily', JSON.stringify({ n: g.n, tries: g.tries }));
    if (g.i === ROUNDS - 1 && done(tries(), answer())) {
      const s = json('stats', { last: 0, streak: 0, best: 0 });
      if (s.last !== g.n) {
        s.streak = s.last === g.n - 1 ? s.streak + 1 : 1;
        s.best = Math.max(s.best, s.streak);
        s.last = g.n;
        store.set('stats', JSON.stringify(s));
      }
    }
  }
  function next() {
    if (g.daily && g.i === ROUNDS - 1) return summary();
    g.i++;
    g.tries[g.i] = [];
    if (g.daily) save();
    else deal();
    round();
  }
  /* distance and direction between the middles of two countries */
  function far(a, b) {
    const p = view.at(a),
      t = view.at(b);
    if (!p || !t) return null;
    const R = Math.PI / 180,
      [x1, y1] = [p[0] * R, p[1] * R],
      [x2, y2] = [t[0] * R, t[1] * R],
      dx = x2 - x1;
    const km =
      12742 *
      Math.asin(
        Math.sqrt(Math.sin((y2 - y1) / 2) ** 2 + Math.cos(y1) * Math.cos(y2) * Math.sin(dx / 2) ** 2),
      );
    const deg =
      (Math.atan2(
        Math.sin(dx) * Math.cos(y2),
        Math.cos(y1) * Math.sin(y2) - Math.sin(y1) * Math.cos(y2) * Math.cos(dx),
      ) /
        R +
        360) %
      360;
    return {
      km: Math.max(50, Math.round(km / 50) * 50).toLocaleString('en') + ' km',
      deg,
      way: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][
        Math.round(deg / 45) % 8
      ],
    };
  }
  function panel(title) {
    const card = $('card');
    card.className = 'float card game';
    card.hidden = false;
    card.replaceChildren();
    card.scrollTop = 0;
    const x = btn('', () => quit(), 'icon');
    x.setAttribute('aria-label', 'Leave the game');
    x.title = 'Leave the game';
    x.append(icon('i-x'));
    card.append(add(el('div', 'gh'), el('span', '', title), x));
    return card;
  }
  function draw(focus) {
    const a = answer(),
      t = tries(),
      over = done(t, a),
      n = points(t, a);
    const card = panel(
      g.daily
        ? `Daily challenge, ${g.i + 1} of ${ROUNDS}`
        : `Practice, ${g.won} of ${g.i + (over ? 1 : 0)} right`,
    );
    let main;
    if (over) {
      card.append(el('h2', '', n === TRIES ? 'Right first time' : n ? 'You found it' : 'Not this time'));
      const s = el('span');
      s.append(el('b', '', a.name), el('span', '', a.anthem));
      card.append(add(el('div', 'ans'), flagImg(a, 160), s));
      const twin = t.map((k) => byKey.get(k)).find((c) => c && c !== a && same(c, a));
      if (twin) card.append(el('p', 'sub', `${twin.name} uses the same tune, so your guess counts.`));
      else if (a.story) card.append(el('p', 'sub', a.story));
      main = btn(g.daily && g.i === ROUNDS - 1 ? 'See your score' : 'Next anthem', next);
      card.append(add(el('div', 'row'), main));
    } else {
      card.append(el('h2', '', g.pick ? `Guess ${g.pick.name}?` : 'Which country is this?'));
      if (g.msg) card.append(el('p', 'sub', g.msg));
      else if (t.length >= 2) card.append(el('p', 'sub', `Hint, the region: ${a.sub || a.continent}`));
      else if (!t.length && !g.pick)
        card.append(el('p', 'sub', 'Listen, then choose a country on the map or search for it.'));
      if (t.length) {
        const ul = el('ol', 'tries');
        t.forEach((k) => {
          const c = byKey.get(k),
            f = far(c, a),
            li = add(el('li'), flagImg(c), el('span', '', c.name));
          if (f) {
            const s = el('span', 'far', f.km),
              i = icon('i-up');
            i.style.transform = `rotate(${f.deg}deg)`;
            s.append(i);
            s.title = `The answer is ${f.km} to the ${f.way}`;
            s.setAttribute('role', 'img');
            s.setAttribute('aria-label', s.title);
            li.append(s);
          }
          ul.append(li);
        });
        card.append(ul);
      }
      main = g.pick ? btn('Confirm guess', guess) : null;
      const left = TRIES - t.length,
        row = el('div', 'row');
      if (main) row.append(main);
      row.append(btn('Show answer', giveUp, 'btn alt'));
      card.append(row, el('p', 'sub', `${left} ${left === 1 ? 'guess' : 'guesses'} left`));
    }
    if (focus && main) main.focus({ preventScroll: true });
  }
  function summary() {
    clearMap();
    g.end = true;
    player.clear();
    view.region('All');
    const set = g.set,
      pts = g.tries.map((t, i) => points(t, set[i])),
      sum = pts.reduce((a, b) => a + b, 0),
      s = json('stats', { streak: 1 });
    const card = panel(`Daily challenge ${g.n}`),
      sc = el('p', 'score', String(sum));
    sc.append(el('small', '', ` of ${ROUNDS * TRIES}`));
    card.append(
      sc,
      el('p', 'sub', `${s.streak > 1 ? `${s.streak} days in a row. ` : ''}Five new anthems tomorrow.`),
    );
    const ul = el('ul', 'rounds');
    set.forEach((c, i) => {
      const b = btn('', () => pick(c), '');
      const q = el('i', 'sq s' + pts[i]);
      q.title = pts[i] ? `Found on guess ${TRIES + 1 - pts[i]}` : 'Not found';
      ul.append(add(el('li'), add(b, q, flagImg(c), el('span', '', c.name))));
    });
    const main = btn('Share result', () =>
      share(
        `Anthemle ${g ? g.n : dayNo()}: ${sum}/${ROUNDS * TRIES}\n${pts.map((p) => ['⬜', '🟧', '🟧', '🟨', '🟩'][p]).join('')}`,
        link('daily'),
      ),
    );
    card.append(
      ul,
      add(
        el('div', 'row'),
        main,
        btn('Practise', () => open(), 'btn alt'),
      ),
    );
  }
  function quit(quiet) {
    if (!g) return;
    clearMap();
    g = null;
    document.body.classList.remove('gaming');
    q.placeholder = 'Search countries, anthems';
    q.value = '';
    deselect();
    setContinent('All', quiet);
    if (!quiet) home();
  }
  function open() {
    const s = savedDaily(),
      st = json('stats', { streak: 0, last: 0 });
    $('gdaily').textContent = dailyLabel();
    $('gstreak').textContent =
      st.last >= dayNo() - 1 && st.streak > 1
        ? `You have played ${st.streak} days in a row.`
        : 'Five anthems, the same for everyone. New ones every day.';
    d.showModal();
  }
  $('play1').onclick = open;
  $('gx').onclick = () => d.close();
  backdropClose(d);
  $('gdaily').onclick = daily;
  $('gprac').onclick = () => practice($('gwhere').value, $('glevel').value);
  return {
    get on() {
      return !!g;
    },
    get over() {
      return !!g && !!g.end;
    },
    choose,
    quit,
    daily,
    dailyLabel,
    remark() {
      if (g && !g.end) {
        tries()
          .filter((k) => k !== '-')
          .forEach((k) => view.miss(byKey.get(k), true));
        if (g.shown || g.pick) view.mark(null, g.shown || g.pick);
        draw();
      }
    },
  };
})();
