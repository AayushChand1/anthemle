'use strict';
/* ---------- player ---------- */
const player = (() => {
  const audio = new Audio();
  audio.preload = 'auto';
  let c = null,
    urls = [],
    n = 0,
    run = 0,
    busy = false,
    blocked = false,
    failed = false,
    tour = false,
    fails = 0,
    skip = 0,
    stall = 0,
    dragging = false,
    secret = false,
    heard = 0,
    at = 0;
  const bar = $('bar'),
    seek = $('seek'),
    vol = $('vol');
  const ready = () => audio.readyState > 0 && isFinite(audio.duration) && audio.duration > 0;
  function start() {
    const my = run;
    blocked = false;
    busy = audio.readyState < 3;
    watch();
    paint();
    audio.play().then(
      () => {
        if (my === run) paint();
      },
      (e) => {
        if (my !== run || e.name === 'AbortError' || e.name === 'NotSupportedError') return; // bad sources are handled by the error event
        busy = false;
        blocked = e.name === 'NotAllowedError';
        paint();
      },
    );
  }
  function load(next, o = {}) {
    secret = !!o.secret;
    heard = at = 0;
    if (secret) tour = false;
    run++;
    clearTimeout(skip);
    clearTimeout(stall);
    c = next;
    urls = c.src ? audioURLs(c) : [];
    n = 0;
    busy = blocked = failed = dragging = false;
    audio.pause();
    if (urls.length) {
      audio.src = urls[0];
      start();
    } else {
      audio.removeAttribute('src');
      audio.load();
      paint();
    }
    media();
    $('live').textContent = secret
      ? 'Mystery anthem'
      : c.src
        ? `${c.name}: ${c.anthem}`
        : `${c.name}: no recording yet`;
  }
  function toggle() {
    if (!c) return random();
    if (!c.src) return;
    clearTimeout(skip);
    if (failed) {
      fails = 0;
      return load(c, { secret });
    }
    if (audio.paused) start();
    else audio.pause();
  }
  /* no data for 20 s counts as a failure, so a dead connection never leaves the spinner running */
  const watch = () => {
    clearTimeout(stall);
    stall = setTimeout(() => {
      if (busy && !audio.paused && audio.readyState < 3) fail();
    }, 20000);
  };
  audio.addEventListener('progress', watch);
  audio.addEventListener('error', () => {
    if (audio.getAttribute('src')) fail();
  });
  function fail() {
    clearTimeout(stall);
    if (++n < urls.length) {
      audio.src = urls[n];
      return start();
    }
    busy = false;
    failed = true;
    fails++;
    audio.pause();
    if (tour && fails < 3) skip = setTimeout(() => step(1), 2500);
    else if (tour) tour = false;
    paint();
  }
  audio.addEventListener('ended', () => {
    if (tour) step(1);
    else paint();
  });
  audio.addEventListener('playing', () => {
    busy = false;
    fails = 0;
    paint();
  });
  audio.addEventListener('waiting', () => {
    busy = true;
    paint();
  });
  audio.addEventListener('canplay', () => {
    busy = false;
    paint();
  });
  for (const e of ['pause', 'loadedmetadata', 'durationchange', 'volumechange', 'seeked', 'emptied'])
    audio.addEventListener(e, () => paint());
  audio.addEventListener('timeupdate', () => {
    const d = audio.currentTime - at;
    at = audio.currentTime;
    if (d > 0 && d < 1.5) heard += d;
    if (c && heard >= 10) passport.stamp(c, secret);
    clock();
  });
  const reveal = () => {
    secret = false;
    media();
    paint();
  };
  function clear() {
    run++;
    clearTimeout(skip);
    clearTimeout(stall);
    c = null;
    urls = [];
    n = 0;
    busy = blocked = failed = dragging = tour = secret = false;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
    paint();
  }
  function clock() {
    const d = ready() ? audio.duration : c && c.src ? c.secs : 0,
      t = dragging ? +seek.value : audio.currentTime;
    seek.disabled = !ready();
    seek.max = Math.max(1, Math.round(d));
    if (!dragging) seek.value = t;
    seek.style.setProperty('--p', (d ? Math.min(100, (t / d) * 100) : 0) + '%');
    seek.setAttribute('aria-valuetext', `${fmt(t)} of ${fmt(d)}`);
    $('cur').textContent = fmt(Math.min(t, d || 0));
    $('dur').textContent = fmt(d);
  }
  function paint() {
    const on = !audio.paused && !audio.ended && !failed,
      loading = on && busy;
    document.body.classList.toggle('playing', on && !loading);
    const b = $('play');
    b.dataset.s = loading ? 'load' : on ? 'pause' : 'play';
    b.disabled = !!c && !c.src;
    b.setAttribute('aria-label', !c ? 'Play a random anthem' : failed ? 'Try again' : on ? 'Pause' : 'Play');
    b.title = c ? (on ? 'Pause (Space)' : 'Play (Space)') : 'Play a random anthem';
    document.querySelectorAll('[data-mirror]').forEach((m) => {
      m.querySelector('use').setAttribute('href', loading ? '#i-load' : on ? '#i-pause' : '#i-play');
      m.setAttribute('aria-label', on ? 'Pause' : 'Play');
    });
    if (!c) {
      $('nt').textContent = 'Nothing playing';
      $('ns').textContent = 'Press play for a random anthem';
      $('now').disabled = true;
      $('now').title = '';
      $('nflag').hidden = true;
      $('nflag').removeAttribute('src');
    } else if (secret) {
      $('nt').textContent = 'Mystery anthem';
      $('now').disabled = true;
      $('now').title = '';
      $('nflag').hidden = true;
      $('nflag').removeAttribute('src');
      $('ns').textContent = failed
        ? 'Could not load. Press play to try again.'
        : blocked
          ? 'Press play to listen'
          : loading
            ? 'Loading…'
            : 'Which country is it?';
    } else {
      $('nt').textContent = c.src ? c.anthem : c.name;
      $('ns').textContent = failed
        ? tour
          ? 'Could not load. Skipping to the next…'
          : 'Could not load. Check your connection and press play.'
        : blocked
          ? `${c.name}. Press play to listen`
          : !c.src
            ? 'No recording yet'
            : loading
              ? `${c.name}. Loading…`
              : c.name;
      const now = $('now'),
        f = $('nflag');
      now.disabled = false;
      now.title = 'Show ' + c.name + ' on the map';
      if (c.iso2) {
        const u = flagURL(c, 160);
        if (f.getAttribute('src') !== u) {
          f.style.opacity = 0;
          f.hidden = false;
          f.src = u;
        }
      } else {
        f.hidden = true;
        f.removeAttribute('src');
      }
    }
    bar.classList.toggle('bad', failed);
    $('tour').setAttribute('aria-pressed', String(tour));
    const quiet = audio.muted || audio.volume === 0,
      m = $('mute'),
      v = quiet ? 0 : audio.volume;
    m.firstChild.firstChild.setAttribute('href', quiet ? '#i-mute' : '#i-vol');
    m.setAttribute('aria-label', quiet ? 'Unmute' : 'Mute');
    m.title = (quiet ? 'Unmute' : 'Mute') + ' (M)';
    vol.value = v;
    vol.style.setProperty('--p', v * 100 + '%');
    vol.setAttribute('aria-valuetext', Math.round(v * 100) + '%');
    if ('mediaSession' in navigator)
      navigator.mediaSession.playbackState = !c ? 'none' : on ? 'playing' : 'paused';
    clock();
  }
  /* seeking: follow the thumb while dragging, jump on release */
  seek.oninput = () => {
    dragging = true;
    clock();
  };
  seek.onchange = () => {
    dragging = false;
    if (ready()) audio.currentTime = Math.min(+seek.value, audio.duration - 0.1);
    clock();
  };
  seek.onblur = seek.onpointercancel = () => {
    dragging = false;
    clock();
  };
  /* volume */
  const saved = parseFloat(store.get('vol'));
  let last = saved > 0 && saved <= 1 ? saved : 0.8;
  audio.volume = last;
  audio.muted = store.get('mute') === '1';
  if (Math.abs(audio.volume - last) > 0.01) vol.hidden = true; // iOS only allows the hardware buttons
  const keep = () => {
    store.set('vol', last);
    store.set('mute', audio.muted ? '1' : '0');
  };
  vol.oninput = () => {
    const v = +vol.value;
    audio.volume = v;
    audio.muted = v === 0;
    if (v > 0) last = v;
    keep();
  };
  function mute() {
    if (audio.muted || audio.volume === 0) {
      audio.volume = last;
      audio.muted = false;
    } else audio.muted = true;
    keep();
  }
  function setTour() {
    tour = !tour;
    fails = 0;
    clearTimeout(skip);
    if (tour) {
      if (!c || !c.src || failed || audio.ended) step(1);
      else if (audio.paused) start();
    }
    paint();
  }
  function media() {
    if (!('mediaSession' in navigator) || !window.MediaMetadata) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: secret ? 'Mystery anthem' : c.anthem || 'No recording',
      artist: secret ? 'Which country is it?' : c.name,
      album: 'Anthemle',
      artwork: c.iso2 && !secret ? [{ src: flagURL(c, 320), type: 'image/png' }] : [],
    });
  }
  if ('mediaSession' in navigator)
    for (const [k, f] of [
      ['play', toggle],
      ['pause', () => audio.pause()],
      ['previoustrack', () => step(-1)],
      ['nexttrack', () => step(1)],
      [
        'seekto',
        (e) => {
          if (ready()) audio.currentTime = e.seekTime;
        },
      ],
    ])
      try {
        navigator.mediaSession.setActionHandler(k, f);
      } catch {}
  $('play').onclick = toggle;
  $('mute').onclick = mute;
  $('tour').onclick = setTour;
  paint();
  return { load, toggle, mute, reveal, clear };
})();
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);
$('rand').onclick = random;
$('nflag').onload = (e) => (e.target.style.opacity = 1); // never show the previous country's flag
$('nflag').onerror = (e) => (e.target.hidden = true);
