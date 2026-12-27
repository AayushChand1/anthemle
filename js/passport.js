'use strict';
/* ---------- passport: countries whose anthem has been played for ten seconds ---------- */
const passport = (() => {
  const total = all.filter((c) => c.src).length,
    have = new Set(json('heard', []).filter((k) => byKey.get(k)?.src)),
    d = $('pass');
  const save = () => {
    store.set('heard', JSON.stringify([...have]));
    $('passn').textContent = `${have.size}/${total}`;
    $('passb').setAttribute('aria-label', `Passport, ${have.size} of ${total} anthems heard`);
  };
  function stamp(c, quiet) {
    if (have.has(c.key)) return;
    have.add(c.key);
    save();
    if (!quiet && [1, 10, 25, 50, 75, 100, 125, 150, 175, total].includes(have.size))
      toast(
        have.size === total
          ? 'You have heard every anthem on Anthemle!'
          : have.size === 1
            ? 'First stamp in your passport'
            : `${have.size} anthems in your passport`,
      );
  }
  const meter = (n, of) => {
    const m = el('div', 'meter'),
      i = el('i');
    i.style.width = (of ? (n / of) * 100 : 0) + '%';
    m.append(i);
    return m;
  };
  function open() {
    const b = $('passbody'),
      yes = all.filter((c) => c.src);
    b.replaceChildren();
    b.append(
      el(
        'p',
        '',
        have.size
          ? `You have heard ${have.size} of ${total} anthems.`
          : 'Listen to an anthem for ten seconds to stamp its country.',
      ),
      meter(have.size, total),
    );
    const parts = el('div', 'parts');
    for (const k of ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania']) {
      const l = yes.filter((c) => c.continent === k),
        n = l.filter((c) => have.has(c.key)).length;
      parts.append(add(el('div'), el('b', '', k), `${n} of ${l.length}`, meter(n, l.length)));
    }
    b.append(parts);
    const g = el('div', 'stamps');
    yes.forEach((c) => {
      const x = btn(
        '',
        () => {
          d.close();
          pick(c);
        },
        have.has(c.key) ? 'got' : '',
      );
      x.title = c.name;
      x.setAttribute('aria-label', c.name + (have.has(c.key) ? ', heard' : ', not heard yet'));
      const f = flagImg(c);
      if (f.tagName === 'IMG') f.loading = 'lazy';
      g.append(add(x, f, el('span', '', c.name)));
    });
    b.append(g);
    if (have.size) {
      const r = el('div', 'row');
      r.style.marginTop = '18px';
      r.append(
        btn('Share progress', () =>
          share(`I have heard ${have.size} of ${total} national anthems on Anthemle.`, link('')),
        ),
      );
      const clear = btn(
        'Clear passport',
        () => {
          if (clear.dataset.sure) {
            have.clear();
            save();
            open();
          } else {
            clear.dataset.sure = 1;
            clear.textContent = 'Clear all stamps?';
          }
        },
        'btn alt',
      );
      r.append(clear);
      b.append(r);
    }
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }
  $('passb').onclick = open;
  $('passx').onclick = () => d.close();
  backdropClose(d);
  save();
  return { stamp, has: (c) => have.has(c.key) };
})();
