'use strict';
/* ---------- map ---------- */
const view = (() => {
  const TINT = ['#8CC3A4', '#7DB897', '#9BCCB0', '#84BD9D', '#93C8AA', '#76B291', '#A3D1B7'],
    NONE = '#C9CFD2',
    HOVER = '#4F9674'; // close shades of one green, so neighbours differ without extra meaning
  const HOME = [15, 18],
    PLACES = {
      Africa: [18, 2, 0.75],
      Americas: [-82, 8, 0.2],
      Asia: [88, 30, 0.55],
      Europe: [15, 52, 1.7],
      Oceania: [152, -22, 0.75],
    };
  let map = null,
    ok = false,
    globe = store.get('flat') !== '1',
    spin = !calm.matches,
    hover = null,
    shapes = new Map(),
    byId = [];
  const note = $('note'),
    tip = $('tip'),
    stage = $('stage');
  const say = (t, retry) => {
    note.hidden = !t;
    note.firstChild.textContent = t || '';
    note.lastChild.hidden = !retry;
  };
  const script = (src) =>
    new Promise((ok, no) => {
      const s = el('script');
      s.src = src;
      s.onload = ok;
      s.onerror = () => {
        s.remove();
        no(new Error('script'));
      };
      document.head.append(s);
    });
  const homeZoom = (lat = HOME[1]) => {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    return globe
      ? Math.log2((0.9 * Math.min(w, h) * Math.PI * Math.cos((lat * Math.PI) / 180)) / 512)
      : Math.max(Math.log2(w / 512), Math.log2(h / 512) - 0.6);
  };
  const largest = (g) => {
    // bounds of the biggest part, so overseas islands and the date line don't stretch the view
    let best = null,
      size = -1;
    for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
      let a = 1e9,
        b = 1e9,
        c = -1e9,
        d = -1e9;
      for (const [x, y] of poly[0]) {
        a = Math.min(a, x);
        b = Math.min(b, y);
        c = Math.max(c, x);
        d = Math.max(d, y);
      }
      if ((c - a) * (d - b) > size) {
        size = (c - a) * (d - b);
        best = [
          [a, b],
          [c, d],
        ];
      }
    }
    return { box: best, size };
  };
  const keyOf = (p) => {
    if (['CYN', 'SOL'].includes(p.ADM0_A3)) return p.ADM0_A3;
    if (['KAS', 'ATC', 'IOA'].includes(p.ADM0_A3)) return null; // uninhabited or shared-code areas
    return [p.ISO_A2, p.ISO_A2_EH].find((v) => v && /^[A-Z]{2}$/.test(v)) || null;
  };
  async function boot() {
    say('Loading the map…');
    try {
      const lib = window.maplibregl ? null : script(LIB);
      const geo = await fetch(GEO).then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
      await lib;
      await build(geo);
    } catch (e) {
      console.error(e);
      if (map) {
        map.remove();
        map = null;
      }
      say('The map could not load. The list and player still work.', true);
    }
  }
  note.lastChild.onclick = boot;
  async function build(geo) {
    shapes.clear();
    byId = [];
    const pts = [];
    const features = geo.features.map((f, id) => {
      const p = f.properties,
        c = byKey.get(keyOf(p)),
        { box, size } = largest(f.geometry),
        at = [p.LABEL_X, p.LABEL_Y];
      byId[id] = c;
      if (c) {
        shapes.set(c.key, { id, box, at });
        pts.push({
          type: 'Feature',
          id,
          geometry: { type: 'Point', coordinates: at },
          properties: { name: c.name, audio: !!c.src, tiny: size < 1.2, rank: p.LABELRANK, min: p.MIN_LABEL },
        });
      }
      return {
        type: 'Feature',
        id,
        geometry: f.geometry,
        properties: { tint: p.MAPCOLOR7, audio: !!(c && c.src) },
      };
    });
    await Promise.race([
      Promise.allSettled([document.fonts.load('500 16px "Hanken Grotesk"')]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
    const drawn = globe;
    map = new maplibregl.Map({
      container: 'map',
      center: HOME,
      zoom: homeZoom(),
      minZoom: -1,
      maxZoom: 8,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      keyboard: false,
      style: {
        version: 8,
        projection: { type: globe ? 'globe' : 'mercator' },
        sources: {},
        layers: [{ id: 'sea', type: 'background', paint: { 'background-color': '#CFE2ED' } }],
      },
    });
    map.touchZoomRotate.disableRotation();
    await new Promise((res, rej) => {
      map.once('load', res);
      setTimeout(() => rej(new Error('map timeout')), 20000);
    });
    map.addSource('land', { type: 'geojson', data: { type: 'FeatureCollection', features } });
    map.addSource('pts', { type: 'geojson', data: { type: 'FeatureCollection', features: pts } });
    const st = (k, yes, no) => ['case', ['boolean', ['feature-state', k], false], yes, no];
    const base = [
      'case',
      ['get', 'audio'],
      ['match', ['get', 'tint'], ...TINT.flatMap((t, i) => (i < 6 ? [i + 1, t] : [])), TINT[6]],
      NONE,
    ];
    map.addLayer({
      id: 'land',
      type: 'fill',
      source: 'land',
      paint: {
        'fill-color': st(
          'on',
          '#D2351E',
          st('miss', '#E9A23B', st('hover', ['case', ['get', 'audio'], HOVER, '#AEB6BA'], base)),
        ),
      },
    });
    map.addLayer({
      id: 'edge',
      type: 'line',
      source: 'land',
      paint: {
        'line-color': st('on', '#7E1B0E', '#FFFFFF'),
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.6, 6, 1.8],
      },
    });
    map.addLayer({
      id: 'dots',
      type: 'circle',
      source: 'pts',
      filter: ['get', 'tiny'],
      maxzoom: 7,
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          0,
          st('on', 5, 2.2),
          3,
          st('on', 7, 4),
          6,
          st('on', 9, 6),
        ],
        'circle-color': st(
          'on',
          '#D2351E',
          st('miss', '#E9A23B', st('hover', HOVER, ['case', ['get', 'audio'], '#8CC3A4', NONE])),
        ),
        'circle-stroke-color': '#2F6B50',
        'circle-stroke-width': 1,
      },
    });
    map.addLayer({
      id: 'names',
      type: 'symbol',
      source: 'pts',
      filter: ['>=', ['zoom'], ['-', ['get', 'min'], 1]],
      layout: {
        'text-field': ['get', 'name'],
        'text-font': ['Hanken Grotesk', 'Medium'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 1, 12, 5, 17],
        'text-max-width': 7,
        'symbol-sort-key': ['get', 'rank'],
        'text-offset': ['case', ['get', 'tiny'], ['literal', [0, 1]], ['literal', [0, 0]]],
        'text-padding': 4,
      },
      paint: { 'text-color': '#14181C', 'text-halo-color': 'rgba(255,255,255,.85)', 'text-halo-width': 1.4 },
    });
    await new Promise((res) => {
      const t = setTimeout(done, 15000);
      function done() {
        clearTimeout(t);
        map.off('sourcedata', see);
        res();
      }
      function see() {
        if (map.isSourceLoaded('land') && map.isSourceLoaded('pts')) done();
      }
      map.on('sourcedata', see);
      see();
    });
    wire();
    ok = true;
    say('');
    performance.mark('map-ready');
    if (drawn !== globe) {
      map.setProjection({ type: globe ? 'globe' : 'mercator' });
      map.jumpTo({ center: HOME, zoom: homeZoom() });
    } // switched while loading
    if (game.on) game.remark();
    else if (current) {
      mark(null, current);
      go(current);
    } else if (continent !== 'All') region(continent);
    else turn();
  }
  function hit(pt, r) {
    const box = (d) => [
        [pt.x - d, pt.y - d],
        [pt.x + d, pt.y + d],
      ],
      first = (g, l) =>
        map
          .queryRenderedFeatures(g, { layers: [l] })
          .map((f) => f.id)
          .find((id) => byId[id]);
    return first(box(r), 'dots') ?? first(pt, 'land') ?? first(box(r), 'land') ?? null;
  }
  function setHover(id) {
    if (id === hover) return;
    if (hover !== null) flag(hover, { hover: false });
    hover = id;
    if (id !== null) flag(id, { hover: true });
    map.getCanvas().style.cursor = id === null ? '' : 'pointer';
  }
  const flag = (id, s) => {
    for (const source of ['land', 'pts']) map.setFeatureState({ source, id }, s);
  };
  const leave = () => {
    setHover(null);
    tip.hidden = true;
  };
  function wire() {
    map.on('mousemove', (e) => {
      spin = false;
      const id = hit(e.point, 4);
      setHover(id);
      tip.hidden = id === null;
      if (id === null) return;
      const c = byId[id];
      tip.replaceChildren(c.name);
      if (!c.src) tip.append(el('small', '', 'No recording yet'));
      const w = tip.offsetWidth,
        h = tip.offsetHeight;
      tip.style.transform = `translate(${Math.min(e.point.x + 14, stage.clientWidth - w - 6)}px,${e.point.y + h + 22 > stage.clientHeight ? e.point.y - h - 10 : e.point.y + 18}px)`;
    });
    map.on('mouseout', leave);
    map.on('dragstart', leave);
    map.on('click', (e) => {
      const id = hit(e.point, small.matches ? 10 : 5);
      tip.hidden = true;
      if (id !== null) tapped(byId[id], { move: false });
    });
    for (const e of ['mousedown', 'touchstart', 'wheel']) map.on(e, () => (spin = false));
    const zoomState = () => {
      $('zin').disabled = map.getZoom() >= map.getMaxZoom() - 0.01;
      $('zout').disabled = map.getZoom() <= map.getMinZoom() + 0.01;
    };
    map.on('zoom', zoomState);
    zoomState();
  }
  function turn() {
    let last = performance.now();
    requestAnimationFrame(function f(t) {
      if (!spin || !ok || !globe || current || game.on) return;
      const c = map.getCenter();
      map.jumpTo({ center: [c.lng + Math.min(t - last, 100) * 0.0025, c.lat] });
      last = t;
      requestAnimationFrame(f);
    });
  }
  function mark(old, c) {
    if (!ok) return; // build() marks the current country once the map is ready
    for (const [x, on] of [
      [old, false],
      [c, true],
    ]) {
      const s = x && shapes.get(x.key);
      if (s) flag(s.id, { on });
    }
  }
  const miss = (c, on) => {
      const s = ok && shapes.get(c.key);
      if (s) flag(s.id, { miss: on });
    },
    at = (c) => shapes.get(c.key)?.at;
  const fly = (o) => {
    spin = false;
    map.flyTo({ duration: 1300, bearing: 0, pitch: 0, ...o });
  };
  function go(c) {
    const s = ok && shapes.get(c.key);
    if (!s) return;
    spin = false;
    if (c.key === 'AQ') return fly({ center: [0, -82], zoom: homeZoom(82) + 0.4 });
    const wide = !small.matches,
      w = stage.clientWidth,
      h = stage.clientHeight,
      card = $('card');
    const padding = wide
      ? { top: 70, bottom: 40, left: 70, right: w > 560 ? card.offsetWidth + 40 : 40 }
      : { top: 60, bottom: Math.min(card.offsetHeight + 24, h * 0.5), left: 30, right: 62 };
    const cam = map.cameraForBounds(s.box, { padding, maxZoom: 5 });
    if (cam) fly({ center: cam.center, zoom: Math.max(cam.zoom - 0.2, homeZoom()) });
    else fly({ center: s.at, zoom: 4 });
  }
  function region(name) {
    if (!ok) return;
    const p = PLACES[name];
    if (!p) return world();
    fly({ center: [p[0], p[1]], zoom: homeZoom(p[1]) + p[2] });
  }
  const world = () => {
    if (ok) fly({ center: HOME, zoom: homeZoom() });
  };
  function shape(g) {
    globe = g;
    store.set('flat', g ? '0' : '1');
    $('globe').setAttribute('aria-pressed', String(g));
    $('flat').setAttribute('aria-pressed', String(!g));
    if (ok) {
      spin = false;
      map.setProjection({ type: g ? 'globe' : 'mercator' });
      if (current) go(current);
      else world();
    }
  }
  $('globe').onclick = () => shape(true);
  $('flat').onclick = () => shape(false);
  shape(globe);
  $('world').onclick = world;
  const zoom = (d) => {
    if (ok) {
      spin = false;
      map.easeTo({ zoom: map.getZoom() + d, duration: 250 });
    }
  };
  $('zin').onclick = () => zoom(1);
  $('zout').onclick = () => zoom(-1);
  return {
    start: boot,
    mark,
    miss,
    at,
    go,
    region,
    zoom,
    get map() {
      return map;
    },
  };
})();
$('now').onclick = () => {
  if (!current) return;
  openList(false);
  if ($('card').hidden) $('card').hidden = false;
  view.go(current);
};
