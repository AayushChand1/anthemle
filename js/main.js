'use strict';
/* ---------- full screen, help, keyboard ---------- */
if (!document.fullscreenEnabled) $('fs').hidden = true;
$('fs').onclick = () =>
  (document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
  ).catch(() => {});
document.addEventListener('fullscreenchange', () => {
  const on = !!document.fullscreenElement,
    t = on ? 'Exit full screen' : 'Full screen';
  $('fs')
    .querySelector('use')
    .setAttribute('href', on ? '#i-unfull' : '#i-full');
  $('fs').setAttribute('aria-label', t);
  $('fs').title = t;
});
const dlg = $('dlg');
$('help').onclick = () => dlg.showModal();
$('dx').onclick = () => dlg.close();
dlg.onclick = (e) => {
  const b = dlg.getBoundingClientRect();
  if (e.clientX && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom))
    dlg.close();
};
document.addEventListener('keydown', (e) => {
  const t = e.target,
    typing = t === q,
    range = t.type === 'range';
  if (
    typing ||
    t.tagName === 'SELECT' ||
    document.querySelector('dialog[open]') ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey
  )
    return;
  if (e.key === '/') {
    e.preventDefault();
    q.focus();
  } else if (e.key === ' ') {
    if (t.closest && t.closest('button,a')) return;
    e.preventDefault();
    if (!e.repeat) player.toggle();
  } else if (e.key === 'ArrowRight' && !range) {
    e.preventDefault();
    step(1);
  } else if (e.key === 'ArrowLeft' && !range) {
    e.preventDefault();
    step(-1);
  } else if (e.key === 'm' || e.key === 'M') player.mute();
  else if (e.key === '+' || e.key === '=') view.zoom(1);
  else if (e.key === '-') view.zoom(-1);
  else if (e.key === 'Escape') openList(false);
});
new ResizeObserver(() =>
  document.documentElement.style.setProperty('--barh', $('bar').offsetHeight + 'px'),
).observe($('bar'));

/* ---------- start ---------- */
view.start();
refresh();
if (!/^#./.test(location.hash)) home();
const fromHash = () => {
  if (location.hash === '#daily') return game.daily();
  const c = byKey.get(location.hash.slice(1).toUpperCase());
  if (c && c !== current) select(c);
  else if (!c && !current && !game.on) home();
};
addEventListener('hashchange', fromHash);
fromHash();
