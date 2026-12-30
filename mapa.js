// Mapa 3D del recorrido. Foto: contiene datos Copernicus Sentinel 2026 modificados. Relieve: Mapterhorn. Senderos: OpenStreetMap.
import { LUGARES } from './datos.js';
import { MAPA } from './tramos.js';

const BASE = new URL('.', import.meta.url).href, GUARDADO = 'cumbre-mapa-1';
const DEM = { 11: [624, 627], 12: [1249, 1254] };                    // columnas con relieve fino; afuera se agranda el relieve general
const CERCA = [-70.16, -32.90, -69.72, -32.54], LEJOS = [-70.7, -33.2, -69.2, -32.2];
const EXAG = 1.15, LUZ = { 'raster-contrast': .02, 'raster-saturation': .14, 'raster-brightness-min': .04, 'raster-brightness-max': .95 };
const fila = (l, z) => Math.floor((1 - Math.asinh(Math.tan(l * Math.PI / 180)) / Math.PI) / 2 * 2 ** z);
const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const num = n => Math.round(n).toLocaleString('es-AR');
const $ = s => document.querySelector(s);

/* ---------- Trazado de cada día ---------- */
function tramo(a, b) { const d = MAPA.tramos[a + '>' + b]; if (d) return { ...d }; const r = MAPA.tramos[b + '>' + a]; return r && { km: r.km, sube: r.baja, baja: r.sube, p: [...r.p].reverse() }; }
function camino(a, b) {
  if (a === b) return [];
  const cola = [[a]], vistos = new Set([a]);
  while (cola.length) { const c = cola.shift(); for (const k of Object.keys(MAPA.tramos)) { const [x, y] = k.split('>'), u = c.at(-1), v = x === u ? y : y === u ? x : null; if (!v || vistos.has(v)) continue; const n = [...c, v]; if (v === b) return n.slice(1).map((q, i) => tramo(n[i], q)); vistos.add(v); cola.push(n); } }
  return [];
}
const llego = x => x.r || x.l, duerme = x => x.r || x.s || x.l;
export function detalle(plan, i, ruta) {
  const x = plan[i], de = i ? duerme(plan[i - 1]) : ruta === 'r360' ? 'puntavacas' : 'horcones', a = llego(x), ida = camino(de, a), vuelta = camino(a, duerme(x)), todos = [...ida, ...vuelta];
  return { de, a, puntos: todos.flatMap((t, k) => k ? t.p.slice(1) : t.p), km: todos.reduce((s, t) => s + t.km, 0), sube: todos.reduce((s, t) => s + t.sube, 0), baja: todos.reduce((s, t) => s + t.baja, 0) };
}
export const resumen = d => d.puntos.length ? `Unos ${Math.round(d.km)} km. ${[d.sube >= 20 && `${num(d.sube)} m de subida`, d.baja >= 20 && `${num(d.baja)} m de bajada`].filter(Boolean).join(' y ')}.` : 'Hoy no se camina. El cuerpo descansa y se adapta.';

/* ---------- Mapa ---------- */
let map, listo, S, dia = 0, marcas = [], punto, vuelo = 0;
function cargarLib() {
  if (window.maplibregl) return Promise.resolve();
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = BASE + 'lib/maplibre-gl.css'; document.head.append(css);
  return new Promise((ok, mal) => { const s = document.createElement('script'); s.src = BASE + 'lib/maplibre-gl.js'; s.onload = ok; s.onerror = () => { s.remove(); mal(new Error('red')); }; document.head.append(s); });
}
async function relieve({ url }, corte) {
  let [z, x, y] = url.replace('relieve://', '').split('/').map(Number), z0 = z, x0 = x, y0 = y;
  while (z0 > 10 && (x0 < DEM[z0][0] || x0 > DEM[z0][1] || y0 < fila(CERCA[3], z0) || y0 > fila(CERCA[1], z0))) { z0--; x0 >>= 1; y0 >>= 1; }
  let r;
  for (let n = 0; ; n++) try { r = await fetch(`${BASE}mapa/dem/${z0}/${x0}/${y0}.webp`, { signal: corte.signal }); if (!r.ok) throw new Error('relieve'); break; }
  catch (e) { corte.signal.throwIfAborted(); if (n > 2) throw e; await new Promise(ok => setTimeout(ok, 300 * 2 ** n)); }
  if (z0 === z) return { data: await r.arrayBuffer() };
  const k = 2 ** (z - z0), t = 512 / k, c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), b = await createImageBitmap(await r.blob()); g.imageSmoothingEnabled = false; g.drawImage(b, (x % k) * t, (y % k) * t, t, t, 0, 0, 512, 512);
  return { data: await (await new Promise(ok => c.toBlob(ok))).arrayBuffer() };
}
async function crear() {
  await cargarLib();
  maplibregl.addProtocol('relieve', relieve);
  const foto = (min, max, bounds) => ({ type: 'raster', tiles: [BASE + 'mapa/sat/{z}/{x}/{y}.webp'], tileSize: 512, minzoom: min, maxzoom: max, bounds });
  map = new maplibregl.Map({
    container: 'lienzo', center: [-70.012, -32.653], zoom: 11.2, pitch: 62, bearing: -20, minZoom: 9.6, maxZoom: 15.6, maxPitch: 78, maxBounds: [[-70.55, -33.08], [-69.35, -32.33]], attributionControl: false, centerClampedToGround: false, elevation: 5000 * EXAG, fadeDuration: 0,
    style: { version: 8, sources: { lejos: foto(8, 10, LEJOS), cerca: foto(11, 13, CERCA), dem: { type: 'raster-dem', tiles: ['relieve://{z}/{x}/{y}'], tileSize: 512, minzoom: 8, maxzoom: 12, bounds: LEJOS, encoding: 'terrarium' }, sendero: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } } },
      sky: { 'sky-color': '#8fb6d6', 'horizon-color': '#e6dcd2', 'fog-color': '#dcd3ca', 'fog-ground-blend': .75, 'horizon-fog-blend': .7, 'sky-horizon-blend': .8 },
      terrain: { source: 'dem', exaggeration: EXAG },
      layers: [{ id: 'fondo', type: 'background', paint: { 'background-color': '#8b7666' } }, { id: 'lejos', type: 'raster', source: 'lejos', paint: LUZ }, { id: 'cerca', type: 'raster', source: 'cerca', minzoom: 11, paint: LUZ },
        { id: 'falta', type: 'line', source: 'sendero', filter: ['==', 'e', 'falta'], paint: { 'line-color': '#fff6ec', 'line-width': 2.5, 'line-opacity': .8, 'line-dasharray': [1.5, 1.5] } },
        { id: 'vivido', type: 'line', source: 'sendero', filter: ['==', 'e', 'vivido'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffd08a', 'line-width': 4 } },
        { id: 'hoy-b', type: 'line', source: 'sendero', filter: ['==', 'e', 'hoy'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#3a1409', 'line-width': 9, 'line-opacity': .75 } },
        { id: 'hoy', type: 'line', source: 'sendero', filter: ['==', 'e', 'hoy'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ff8a4c', 'line-width': 5 } }] } });
  const e = document.createElement('div'); e.className = 'caminante'; e.setAttribute('aria-hidden', 'true'); punto = new maplibregl.Marker({ element: e });
  map.on('zoom', () => $('#mapa').classList.toggle('de-lejos', map.getZoom() < 12));
  for (const e of ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart']) map.on(e, q => { if (q.originalEvent) { frenar(); map.setCenterClampedToGround(true); } }); map.on('error', () => {}); if (location.hostname === 'localhost') window.__mapa = map;
  await new Promise((ok, mal) => { map.once('load', ok); setTimeout(() => mal(new Error('demora')), 40000); });
}
const caja = ps => ps.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(ps[0], ps[0]));
const rumbo = (a, b) => Math.atan2((b[0] - a[0]) * .842, b[1] - a[1]) * 180 / Math.PI;

function dibujar() {
  const vivos = S.fase === 'volvi' ? S.plan.length : S.fase === 'montana' ? S.pos + (S.cerrado ? 1 : 0) : 0, d = detalle(S.plan, dia, S.prog.ruta), f = [];
  S.plan.forEach((x, i) => { if (i === dia) return; const p = detalle(S.plan, i, S.prog.ruta).puntos; if (p.length) f.push({ type: 'Feature', properties: { e: i < vivos ? 'vivido' : 'falta' }, geometry: { type: 'LineString', coordinates: p } }); });
  if (d.puntos.length) f.push({ type: 'Feature', properties: { e: 'hoy' }, geometry: { type: 'LineString', coordinates: d.puntos } });
  map.getSource('sendero').setData({ type: 'FeatureCollection', features: f });
  marcas.forEach(m => m.remove());
  marcas = [...new Set([S.prog.ruta === 'r360' ? 'puntavacas' : 'horcones', ...S.plan.flatMap(x => [x.l, duerme(x)])])].map(l => {
    const e = document.createElement('div'); e.className = 'sitio' + ([d.de, d.a].includes(l) ? ' de-hoy' : ''); const b = document.createElement('b'), s = document.createElement('span'); b.textContent = LUGARES[l].n; s.textContent = `${num(LUGARES[l].alt)} m`; e.append(b, s);
    return new maplibregl.Marker({ element: e, anchor: 'bottom' }).setLngLat(MAPA.lugares[l].slice(0, 2)).addTo(map);
  });
  const x = S.plan[dia], real = S.fase === 'montana' && dia === S.pos;
  $('#m-dia').textContent = `Día ${dia + 1} de ${S.plan.length}${real ? ', hoy' : ''}`; $('#m-titulo').textContent = x.t; $('#m-datos').textContent = resumen(d);
  $('#m-antes').disabled = dia === 0; $('#m-despues').disabled = dia === S.plan.length - 1;
  $('#m-recorrer').textContent = d.puntos.length ? 'Recorrer este día' : 'Mirar alrededor';
  punto.setLngLat((d.puntos[0] || MAPA.lugares[d.a]).slice(0, 2)).addTo(map);
}
// La cámara sigue la altura del sendero, así no se mete dentro de la montaña.
function volar(a, ms) {
  frenar(); map.stop(); map.setCenterClampedToGround(false);
  const alto = map.transform.elevation, de = map.getCenter(), z = map.getZoom(), g = map.getBearing(), p = map.getPitch(), dg = ((a.bearing - g + 540) % 360) - 180; let t0;
  const poner = k => map.jumpTo({ center: [de.lng + (a.center[0] - de.lng) * k, de.lat + (a.center[1] - de.lat) * k], zoom: z + (a.zoom - z) * k, bearing: g + dg * k, pitch: p + (a.pitch - p) * k, elevation: alto + (a.alto * EXAG - alto) * k });
  if (!ms) return poner(1);
  const f = t => { t0 ??= t; const k = Math.min(1, (t - t0) / ms); poner(k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2); vuelo = k < 1 ? requestAnimationFrame(f) : 0; }; vuelo = requestAnimationFrame(f);
}
function encuadrar(rapido) {
  const d = detalle(S.plan, dia, S.prog.ruta), ms = rapido || quieto() ? 0 : 1800, l = MAPA.lugares[d.a];
  if (!d.puntos.length) return volar({ center: l, alto: l[2], zoom: 12.9, pitch: 71, bearing: rumbo(l, MAPA.lugares.cima) || 0 }, ms);
  const giro = rumbo(MAPA.lugares[d.de], l), c = map.cameraForBounds(caja(d.puntos.map(p => p.slice(0, 2))), { padding: { top: 90, bottom: 60, left: 50, right: 50 }, bearing: giro, maxZoom: 14 }), cs = d.puntos.map(p => p[2]);
  volar({ center: [c.center.lng, c.center.lat], alto: (Math.min(...cs) + Math.max(...cs)) / 2, zoom: Math.max(10.4, c.zoom - .3), pitch: 58, bearing: giro }, ms);
}
function frenar() { if (!vuelo) return; cancelAnimationFrame(vuelo); vuelo = 0; if (S) $('#m-recorrer').textContent = detalle(S.plan, dia, S.prog.ruta).puntos.length ? 'Recorrer este día' : 'Mirar alrededor'; }
function recorrer() {
  if (vuelo && $('#m-recorrer').textContent === 'Frenar') return frenar(); frenar();
  const d = detalle(S.plan, dia, S.prog.ruta), p = d.puntos;
  if (quieto()) { if (p.length) { const f = p.at(-1); punto.setLngLat(f.slice(0, 2)); volar({ center: f, alto: f[2], zoom: 13.2, pitch: 60, bearing: map.getBearing() }, 0); } return; }
  $('#m-recorrer').textContent = 'Frenar'; map.stop(); map.setCenterClampedToGround(false); const h0 = map.transform.elevation;
  const z0 = map.getZoom(), c0 = map.getCenter(), b0 = map.getBearing(), p0 = map.getPitch(); let t0;
  if (!p.length) { const f = t => { t0 ??= t; const k = Math.min(1, (t - t0) / 24000); map.jumpTo({ bearing: b0 + 360 * k }); if (k < 1) vuelo = requestAnimationFrame(f); else frenar(); }; vuelo = requestAnimationFrame(f); return; }
  const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot((p[i][0] - p[i - 1][0]) * .842, p[i][1] - p[i - 1][1]));
  const T = l.at(-1), en = s => { s = Math.min(T, Math.max(0, s)); let i = 1; while (i < l.length - 1 && l[i] < s) i++; const k = (s - l[i - 1]) / (l[i] - l[i - 1] || 1); return [0, 1, 2].map(j => p[i - 1][j] + (p[i][j] - p[i - 1][j]) * k); };
  const suave = s => { const c = [0, 0, 0]; for (let i = -3; i <= 3; i++) en(s + i * T * .02).forEach((v, j) => c[j] += v / 7); return c; };
  const dura = Math.min(26000, 11000 + d.km * 800), zoom = Math.max(12.7, Math.min(14.3, 15.3 - Math.log2(Math.max(1, d.km)) * .65)); let giro = b0;
  const cuadro = t => {
    t0 ??= t; const k = Math.min(1, (t - t0) / dura), s = T * (k < .5 ? 2 * k * k * (1.5 - k) + k * .5 : k + (1 - k) * (k - .5) * .5), e = Math.min(1, k * 7), a = 1 - (1 - e) ** 3, c = suave(s), ad = suave(s + T * .12), at = suave(s - T * .06);
    const dif = ((rumbo(at, ad) - giro + 540) % 360) - 180; giro += dif * .012;
    punto.setLngLat(en(s).slice(0, 2)); map.jumpTo({ center: [c0.lng + (c[0] - c0.lng) * a, c0.lat + (c[1] - c0.lat) * a], zoom: z0 + (zoom - z0) * a, bearing: giro, pitch: p0 + (64 - p0) * a, elevation: h0 + (c[2] * EXAG - h0) * a });
    if (k < 1) vuelo = requestAnimationFrame(cuadro); else frenar();
  };
  vuelo = requestAnimationFrame(cuadro);
}
function ir(n) { frenar(); dia = Math.max(0, Math.min(S.plan.length - 1, n)); dibujar(); encuadrar(); }

/* ---------- Guardar para usar sin señal ---------- */
async function estaGuardado() { try { const c = await caches.open(GUARDADO), l = await (await fetch(BASE + 'mapa-lista.json')).json(); return (await c.keys()).length >= l.length; } catch { return false; } }
async function guardarMapa(b) {
  b.disabled = true;
  try {
    const l = await (await fetch(BASE + 'mapa-lista.json')).json(), c = await caches.open(GUARDADO); let n = 0; const cola = [...l];
    await Promise.all([...Array(6)].map(async () => { while (cola.length) { const u = BASE + cola.shift(); if (!await c.match(u)) { const r = await fetch(u); if (!r.ok) throw new Error('red'); await c.put(u, r); } b.textContent = `Guardando ${Math.round(++n / l.length * 100)} %`; } }));
    navigator.storage?.persist?.(); b.textContent = 'Mapa guardado en el teléfono';
  } catch { b.disabled = false; b.textContent = 'No se completó. Tocá para seguir'; }
}

/* ---------- Entrada desde la app ---------- */
export async function abrir(estado, n) {
  S = estado; dia = Math.max(0, Math.min(S.plan.length - 1, n ?? (S.fase === 'montana' ? S.pos : 0))); frenar();
  const m = $('#mapa'); m.hidden = false; const nuevo = !listo;
  if (nuevo) {
    m.innerHTML = `<div id="lienzo" role="application" aria-label="Mapa 3D del recorrido"></div><p id="m-carga" role="status">Armando la montaña…</p>
      <div id="m-panel"><div class="m-paso"><button id="m-antes" aria-label="Día anterior">‹</button><div><p id="m-dia" class="chico"></p><h1 id="m-titulo"></h1></div><button id="m-despues" aria-label="Día siguiente">›</button></div><p id="m-datos"></p><button id="m-recorrer" class="boton">Recorrer este día</button>
      <details><summary>Sin señal y datos del mapa</summary><button id="m-guardar" class="boton linea">Guardar el mapa, 14 MB</button><p class="chico">Es para conocer el camino, no para orientarte en la montaña. Trazados y distancias aproximados.</p><p class="chico">Foto: contiene datos Copernicus Sentinel 2026 modificados. Relieve: Mapterhorn. Senderos: © colaboradores de OpenStreetMap.</p></details></div>`;
    $('#m-antes').onclick = () => ir(dia - 1); $('#m-despues').onclick = () => ir(dia + 1); $('#m-recorrer').onclick = recorrer; $('#m-guardar').onclick = e => guardarMapa(e.target);
    $('#m-panel').inert = true; estaGuardado().then(s => { if (s) { $('#m-guardar').textContent = 'Mapa guardado en el teléfono'; $('#m-guardar').disabled = true; } });
    listo = crear();
  }
  try { await listo; } catch {
    map?.remove(); map = null; listo = null;
    const web = !!document.createElement('canvas').getContext('webgl2');
    $('#m-carga').innerHTML = web ? 'No pudimos cargar el mapa. La primera vez necesita internet. <button class="boton" data-a="mapa-otra">Probar otra vez</button>' : 'Este teléfono no puede mostrar el mapa 3D. El resto de la app funciona igual.'; return;
  }
  $('#m-carga').hidden = true; $('#m-panel').inert = false;
  if (m.hidden) return;
  map.resize(); dibujar(); encuadrar(nuevo);
}
export function cerrar() { frenar(); $('#mapa').hidden = true; }
