'use strict';
/* ---------- map ---------- */
const view = (() => {
  // the logo as a map: near-black land cut by white borders, the chosen country in red
  const TINT = ['#2B333A', '#343D45', '#252C33', '#303840', '#3A444D', '#282F36', '#3F4A53'], // close shades, so neighbours differ without extra meaning
    INK = '#14181C',
    RED = '#D2351E',
    NONE = '#B9C1C7',
    HOVER = '#6B7780';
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
  const beat = document.querySelector('h1 svg').cloneNode(true); // the logo, moving while the map loads
  beat.setAttribute('class', 'beat');
  note.prepend(beat);
  const say = (t, retry) => {
    note.hidden = !t;
    note.querySelector('p').textContent = t || '';
    beat.toggleAttribute('hidden', !!retry);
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
  let loading = null;
  const borders = () =>
    (loading ??= fetch(GEO)
      .then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .catch((e) => {
        loading = null; // allow another try
        throw e;
      }));
  /* a still picture of one country among its neighbours, without names */
  async function picture(c) {
    const { features } = await borders(),
      W = 960,
      H = 540,
      flat = (lat) => {
        const a = (Math.max(-84, Math.min(84, lat)) * Math.PI) / 180;
        return (-Math.log(Math.tan(Math.PI / 4 + a / 2)) * 180) / Math.PI; // Mercator, in degrees, down is positive
      },
      [[x0, y0], [x1, y1]] = largest(features.find((f) => byKey.get(keyOf(f.properties)) === c).geometry).box,
      w = x1 - x0,
      top = flat(y1),
      h = flat(y0) - top,
      wide = Math.min(
        360,
        Math.max(
          w < 12 ? Math.max(c.continent === 'Oceania' ? 80 : 36, 5 * w) : Math.max(60, 2.6 * w),
          (h * 1.5 * W) / H,
        ),
      ),
      k = W / wide,
      left = (x0 + x1) / 2 - wide / 2,
      up = top + h / 2 - H / k / 2;
    const svg = (tag, o) => {
      const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const a in o) n.setAttribute(a, o[a]);
      return n;
    };
    const land = (f, fill) => {
      let d = '';
      for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
        for (const turn of [-360, 0, 360]) {
          const rings = poly.map((ring) => ring.map(([x, y]) => [(x + turn - left) * k, (flat(y) - up) * k]));
          const xs = rings[0].map((p) => p[0]),
            ys = rings[0].map((p) => p[1]);
          if (Math.max(...xs) < 0 || Math.min(...xs) > W || Math.max(...ys) < 0 || Math.min(...ys) > H)
            continue;
          for (const ring of rings) {
            let last = null;
            ring.forEach((p, i) => {
              if (last && i < ring.length - 1 && Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.7) return;
              d += (last ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
              last = p;
            });
            d += 'Z';
          }
        }
      return d && svg('path', { d, fill });
    };
    const box = svg('svg', {
        viewBox: `0 0 ${W} ${H}`,
        role: 'img',
        'aria-label': 'Map with one country in red',
      }),
      mine = [];
    box.classList.add('sketch');
    for (const f of features) {
      const its = byKey.get(keyOf(f.properties)) === c,
        p = land(f, its ? RED : TINT[(f.properties.MAPCOLOR7 - 1) % 7]);
      if (p) its ? mine.push(p) : box.append(p);
    }
    box.append(...mine);
    if (Math.max(w, h) * k < 46) box.append(svg('circle', { cx: W / 2, cy: H / 2, r: 38 })); // ring around small countries
    return box;
  }
  async function boot() {
    say('Loading the map…');
    try {
      const lib = window.maplibregl ? null : script(LIB);
      const geo = await borders();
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
          properties: {
            name: c.name,
            audio: !!c.src,
            tiny: size < 1.2,
            roomy: size >= 6,
            rank: p.LABELRANK,
            min: p.MIN_LABEL,
          },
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
        layers: [{ id: 'sea', type: 'background', paint: { 'background-color': '#E1E6E9' } }],
      },
    });
    map.touchZoomRotate.disableRotation();
    makeRoom();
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
    const onDark = (yes, no) => ['case', ['all', ['get', 'audio'], ['get', 'roomy']], yes, no];
    map.addLayer({
      id: 'land',
      type: 'fill',
      source: 'land',
      paint: {
        'fill-color': st(
          'on',
          RED,
          st('miss', '#E9A23B', st('hover', ['case', ['get', 'audio'], HOVER, '#9BA5AC'], base)),
        ),
      },
    });
    map.addLayer({
      id: 'edge',
      type: 'line',
      source: 'land',
      paint: {
        'line-color': st('on', '#FFFFFF', '#FFFFFF'),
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
          RED,
          st('miss', '#E9A23B', st('hover', HOVER, ['case', ['get', 'audio'], TINT[0], NONE])),
        ),
        'circle-stroke-color': ['case', ['get', 'audio'], '#FFFFFF', '#77828A'],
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
      paint: {
        // white where the label fits on dark land; dark on grey land and on small places, where it covers the sea
        'text-color': onDark('#FFFFFF', INK),
        'text-halo-color': onDark(INK, 'rgba(255,255,255,.9)'),
        'text-halo-width': 1.4,
      },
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
  // on small screens the card covers the bottom of the map: centre everything in the space above it
  const COVER = { top: 40, bottom: 170 };
  const makeRoom = () =>
    map &&
    map.setPadding(
      small.matches ? { ...COVER, left: 0, right: 0 } : { top: 0, bottom: 0, left: 0, right: 0 },
    );
  small.addEventListener('change', makeRoom);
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
      : {
          top: 60 - COVER.top,
          bottom: Math.max(Math.min(card.offsetHeight + 24, h * 0.5) - COVER.bottom, 0),
          left: 30,
          right: 62,
        };
    const cam = map.cameraForBounds(s.box, { padding, maxZoom: 4.6 });
    if (cam) fly({ center: cam.center, zoom: Math.max(cam.zoom - (wide ? 1 : 0.7), homeZoom()) });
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
    picture,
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
