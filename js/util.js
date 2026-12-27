'use strict';
const CDN = 'https://cdn.jsdelivr.net/',
  LIB = CDN + 'npm/maplibre-gl@5.24.2/dist/maplibre-gl.js';
const GEO = CDN + 'gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_50m_admin_0_countries.geojson';
const SET = 'open-assets-hub/national-anthems',
  REV = 'eac7550d2cac432ee875aa442dc68895eaa2b4ee';
const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/';
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const fmt = (s) => {
  s = isFinite(s) ? Math.max(0, Math.round(s)) : 0;
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
const calm = matchMedia('(prefers-reduced-motion: reduce)'),
  small = matchMedia('(max-width:900px)');
const store = {
  get(k) {
    try {
      return localStorage.getItem('aa-' + k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('aa-' + k, v);
    } catch {}
  },
};
try {
  ['aa-geo', 'aa-rest', 'aa-anthems'].forEach((k) => localStorage.removeItem(k));
} catch {} // caches left by the previous version

/* ---------- small helpers ---------- */
const add = (p, ...kids) => {
  p.append(...kids);
  return p;
};
const icon = (id) => {
  const s = el('span');
  s.innerHTML = `<svg class="i"><use href="#${id}"/></svg>`;
  return s.firstChild;
};
const btn = (text, fn, cls = 'btn') => {
  const b = el('button', cls, text);
  b.onclick = fn;
  return b;
};
const flagImg = (c, w = 80) => {
  if (!c.iso2) return el('span');
  const f = el('img');
  f.alt = '';
  f.src = flagURL(c, w);
  f.onerror = () => (f.style.visibility = 'hidden');
  return f;
};
const shuffle = (a, rnd = Math.random) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = (rnd() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const json = (k, d) => {
  try {
    return JSON.parse(store.get(k)) ?? d;
  } catch {
    return d;
  }
};
let toastT = 0;
function toast(t) {
  const n = $('toast');
  n.textContent = t;
  n.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (n.hidden = true), 2600);
}
const link = (hash) => location.href.split('#')[0] + (hash ? '#' + hash : '');
async function share(text, url) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    try {
      await navigator.share(url ? { text, url } : { text });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  const all = url ? text + '\n' + url : text;
  try {
    await navigator.clipboard.writeText(all);
    toast('Copied. Paste it anywhere to share.');
  } catch {
    prompt('Copy this to share it:', all);
  }
}
const backdropClose = (d) =>
  d.addEventListener('click', (e) => {
    const b = d.getBoundingClientRect();
    if (
      e.target === d &&
      e.clientX &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      d.close();
  });
