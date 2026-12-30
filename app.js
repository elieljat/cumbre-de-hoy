import { LUGARES, RUTAS, CUMBRES_CASA, CONSEJOS, ENTRENOS, EQUIPO, CLASES, bajadaDesde } from './datos.js';
import { historiaDe } from './historias.js';
import { detalle, resumen, abrir as abrirMapa, cerrar as cerrarMapa } from './mapa.js';

/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Math.round(n).toLocaleString('es-AR');
const iso = (f = S.hoy ? new Date(S.hoy + 'T12:00') : new Date()) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
const esFecha = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + 'T12:00')) && iso(new Date(s + 'T12:00')) === s;
const fecha = (s, o = { day: 'numeric', month: 'long' }) => new Date(s + 'T12:00').toLocaleDateString('es-AR', o);
const diasHasta = s => Math.round((new Date(s + 'T12:00') - new Date(iso() + 'T12:00')) / 864e5);
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const alt = l => LUGARES[l]?.alt ? `${num(LUGARES[l].alt)} m aprox.` : '';
let reloj;
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('ver'), 3200); }

/* ---------- Datos guardados en el teléfono ---------- */
// La expedición de prueba se guarda aparte: nunca toca los datos de la persona.
const CLAVE = 'cumbre-de-hoy', PRUEBA = CLAVE + '-prueba', ACTIVA = 'cumbre-en-prueba';
const enPrueba = () => localStorage.getItem(ACTIVA) === '1', clave = () => enPrueba() ? PRUEBA : CLAVE;
const VACIO = { v: 1, nombre: '', prog: null, fase: 'casa', plan: [], pos: 0, cerrado: false, duerme: '', cumbres: [], entrenos: [], controles: [], alturas: [], agua: {}, sueno: {}, equipo: {}, leidas: [], modo: 'dia', aprendi: '', hoy: '' };
const copia = o => JSON.parse(JSON.stringify(o));
let S = cargar();
function cargar() { try { return { ...copia(VACIO), ...JSON.parse(localStorage.getItem(clave()) || '{}') }; } catch { return copia(VACIO); } }
function guardar() {
  try { localStorage.setItem(clave(), JSON.stringify(S)); return true; }
  catch { aviso('No se pudo guardar. Revisá el espacio libre del teléfono.'); return false; }
}
const base = () => new Promise((ok, mal) => { const r = indexedDB.open('cumbre-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
async function fotos(modo, fn) { const b = await base(); try { return await new Promise((ok, mal) => { const t = b.transaction('fotos', modo); const r = fn(t.objectStore('fotos')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => mal(t.error); }); } finally { b.close(); } }
const fotoLeer = k => fotos('readonly', s => s.get(k));
const fotoGuardar = (k, v) => fotos('readwrite', s => s.put(v, k));
const fotoBorrar = k => fotos('readwrite', s => s.delete(k));
async function achicar(archivo) {
  const url = URL.createObjectURL(archivo);
  try {
    const i = new Image(); i.src = url; await i.decode();
    const k = Math.min(1, 1280 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82);
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- Invitaciones: el programa viaja dentro del enlace ---------- */
function codificar(o) { return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function leerInvitacion(txt) {
  try {
    const c = (String(txt).match(/invitacion=([\w-]+)/)?.[1] || String(txt).trim()).replace(/-/g, '+').replace(/_/g, '/');
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c), x => x.charCodeAt(0))));
    if (!Object.hasOwn(RUTAS, o.r) || !esFecha(o.f) || !o.e) return null;
    const t = x => String(x || '').slice(0, 60);
    return { ruta: o.r, fecha: o.f, empresa: t(o.e), guia: t(o.g), grupo: t(o.n) };
  } catch { return null; }
}

/* ---------- La cordillera: cada día vale una montaña igual ---------- */
function azar(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296; }
function monte(semilla, x, w, y, h, color, falta) {
  const r = azar(semilla), p = x + w * (.44 + r() * .12), i1 = [x + w * (.2 + r() * .06), y - h * (.46 + r() * .12)], d1 = [x + w * (.74 + r() * .06), y - h * (.46 + r() * .12)];
  const f = a => a.map(q => q.map(n => n.toFixed(1)).join()).join(' '), cont = f([[x, y], i1, [p, y - h], d1, [x + w, y]]);
  if (falta) return `<polyline class="falta" points="${cont}"/>`;
  return `<polygon points="${cont}" fill="${color}"/><polygon points="${f([[p, y - h], d1, [x + w, y], [p + w * .05, y], [p - w * .05, y - h * .42]])}" fill="#000" opacity=".22"/><polygon points="${f([[p, y - h], [p - w * .1, y - h * .8], [p - w * .02, y - h * .74], [p + w * .03, y - h * .8]])}" fill="#fff" opacity=".85"/>`;
}
function sierra(cumbres, faltan = 0) {
  const n = Math.max(cumbres.length + faltan, 5), paso = 46, W = n * paso + 34; let g = '';
  for (let i = cumbres.length; i < n; i++) g += monte('f' + i, i * paso, 80, 108, 74, '', true);
  cumbres.forEach((c, i) => g += monte(c.id, i * paso, 80, 108, 74, LUGARES[c.lugar].color));
  return `<div class="sierra"><svg viewBox="0 0 ${W} 112" width="${W}" preserveAspectRatio="xMinYMax meet" role="img" aria-label="Tu cordillera: ${cumbres.length} ${cumbres.length === 1 ? 'cumbre diaria' : 'cumbres diarias'}">${g}</svg></div>`;
}
const montecito = (l, falta) => `<svg viewBox="0 0 36 30" aria-hidden="true">${monte(l, 0, 36, 29, 26, LUGARES[l].color, falta)}</svg>`;

/* ---------- Estado del día ---------- */
const dia = () => S.plan[S.pos];
const lugarActual = () => S.fase === 'montana' && dia() ? (S.cerrado && S.duerme || dia().l) : S.fase === 'volvi' ? (S.cumbres.at(-1)?.lugar || 'horcones') : 'casa';
const deCasaHoy = () => S.cumbres.find(c => c.lugar === 'casa' && c.fecha === iso());
let otra = 0;
const sugerida = () => CUMBRES_CASA[(Math.floor(new Date(iso() + 'T12:00') / 864e5) + otra) % CUMBRES_CASA.length];
const metros = () => S.entrenos.reduce((a, e) => a + e.desnivel, 0);
const DESDE = { normal: 2950, r360: 2400 };
const metaCasa = () => 6961 - DESDE[S.prog.ruta];
const plural = (n, a, b) => `${num(n)} ${n === 1 ? a : b}`;

/* ---------- Piezas ---------- */
const cabeza = (t, sub = '', atras) => `<header class="cabeza">${atras ? `<a class="volver" href="#/${atras}">Volver</a>` : ''}<h1>${t}</h1>${sub ? `<p class="chico">${sub}</p>` : ''}</header>`;
const radios = (n, ops, v) => `<div class="opciones">${ops.map(([k, t]) => `<label><input type="radio" name="${n}" value="${k}" ${k === v ? 'checked' : ''} required><span>${t}</span></label>`).join('')}</div>`;
const campo = (n, l, extra = '', ayuda = '') => `<div class="campo"><label for="${n}">${l}</label><input id="${n}" name="${n}" ${extra}>${ayuda ? `<p class="chico">${ayuda}</p>` : ''}</div>`;
const rutasRadio = () => `<fieldset><legend>¿Por dónde vas?</legend><div class="opciones rutas">${Object.entries(RUTAS).map(([k, r]) => `<label><input type="radio" name="ruta" value="${k}" required><span><b>${r.n}</b>${r.resumen}</span></label>`).join('')}</div></fieldset>`;
function filaAgua() {
  const n = S.agua[iso()] || 0;
  return `<div class="fila"><div><h3>Agua</h3><p class="chico">${n ? `${plural(n, 'vaso', 'vasos')}, ${(n / 4).toLocaleString('es-AR')} litros` : 'Vasos de 250 ml. Tomá de a poco.'}</p></div><button class="paso" data-a="agua" data-n="-1" aria-label="Quitar un vaso" ${n ? '' : 'disabled'}>−</button><button class="paso mas" data-a="agua" data-n="1" aria-label="Sumar un vaso">+</button></div>`;
}
const fila = (h, t, p, ir) => `<a class="fila" href="#/${h}"><div><h3>${t}</h3><p class="chico">${p}</p></div><span class="ir">${ir}</span></a>`;
const tope = t => `<div class="tope"><span>${t}</span>${S.hoy ? `<span>${fecha(S.hoy)}</span>` : '<a href="#/ajustes">Ajustes</a>'}</div>`;
const cinta = () => S.hoy ? '<div class="prueba"><span>Expedición de prueba</span><button data-a="salir-prueba">Salir</button></div>' : '';
const filaMapa = i => fila('mapa/' + i, 'Ver este día en 3D', resumen(detalle(S.plan, i, S.prog.ruta)), 'Abrir');

/* ---------- Vistas ---------- */
const V = {
  inicio: () => `<div class="inicio"><div><h1 style="font-size:1rem;letter-spacing:0">La cumbre de hoy</h1><p class="grande">La cumbre es un rato. La montaña son todos los días.</p><p>Si vas solo por la cumbre, te perdés casi todo. Empecemos por disfrutar el paso de hoy.</p></div>
    <svg viewBox="0 0 400 120" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map(i => monte('ini' + i, i * 64 - 30, 128, 120, 104, ['#c98a63', '#b56c48', '#d6a17c', '#a85d3c', '#c98a63', '#b56c48'][i])).join('')}</svg>
    <div class="botones"><a class="boton claro" href="#/sumarme">Tengo una invitación</a><a class="boton linea" href="#/solo">Voy por mi cuenta</a><a class="boton texto" style="color:inherit" href="#/probar">Probar una expedición</a></div></div>`,

  probar: () => `${cabeza('Viví una expedición de prueba', 'Pasá los días uno por uno, como si estuvieras allá. Leés qué pasa, recorrés el camino en 3D, guardás tu cumbre y decidís cómo seguir.', S.prog ? 'ajustes' : 'inicio')}<form data-f="probar">${rutasRadio()}<div class="nota"><p>Es una historia de ejemplo: cada expedición es distinta. No cambia nada de lo que ya guardaste.</p></div><button class="boton">Empezar el día 1</button></form>`,
  mapa: () => '',

  solo: () => `${cabeza('Armemos tu camino', '', S.prog ? 'ajustes' : 'inicio')}<form data-f="solo">${campo('nombre', '¿Cómo te llamás?', `maxlength="40" autocomplete="given-name" required value="${esc(S.nombre)}"`)}${rutasRadio()}${campo('fecha', '¿Qué día empezás a caminar?', `type="date" required value="${S.prog?.fecha || ''}"`, 'Si todavía no lo sabés, poné una fecha aproximada. La podés cambiar.')}<div class="nota"><p>Vas a empezar con un programa modelo. Los días y las alturas son aproximados: revisalos con quien te acompañe.</p></div><button class="boton">Empezar</button></form>`,

  sumarme: () => `${cabeza('Sumate a tu expedición', 'Abrí el enlace que te mandó la empresa o tu guía, o pegalo acá.', S.prog ? 'ajustes' : 'inicio')}<form data-f="pegar">${campo('codigo', 'Enlace o código', 'required autocomplete="off" autocapitalize="off"')}<p class="error" role="alert"></p><button class="boton">Ver mi expedición</button></form>`,

  invitacion: cod => {
    const i = leerInvitacion(cod);
    if (!i) return `${cabeza('No pudimos leer la invitación', 'Puede que el enlace se haya cortado al copiarlo. Pedile a tu empresa que te lo mande de nuevo.')}<section class="botones"><a class="boton" href="#/sumarme">Pegarlo otra vez</a><a class="boton texto" href="#/${S.prog ? 'hoy' : 'inicio'}">Volver</a></section>`;
    return `${cabeza(`${esc(i.empresa)} te invita`, 'Este es el programa que preparó para vos.')}<section><div class="fila"><div><h3>${RUTAS[i.ruta].n}</h3><p class="chico">${RUTAS[i.ruta].resumen}</p></div></div><div class="fila"><div><h3>Empieza el ${fecha(i.fecha, { day: 'numeric', month: 'long', year: 'numeric' })}</h3><p class="chico">${RUTAS[i.ruta].dias.length} días en el programa</p></div></div>${i.guia ? `<div class="fila"><div><h3>${esc(i.guia)}</h3><p class="chico">Tu guía</p></div></div>` : ''}${i.grupo ? `<div class="fila"><div><h3>${esc(i.grupo)}</h3><p class="chico">Tu grupo</p></div></div>` : ''}${S.prog ? '<div class="nota"><p>Va a reemplazar tu programa actual. Tus cumbres, entrenamientos y equipo se conservan.</p></div>' : ''}</section><form data-f="aceptar" data-cod="${esc(cod)}">${campo('nombre', '¿Cómo te llamás?', `maxlength="40" autocomplete="given-name" required value="${esc(S.nombre)}"`)}<button class="boton">Sumarme</button></form>`;
  },

  hoy: () => S.fase === 'montana' ? hoyMontana() : S.fase === 'volvi' ? volvi() : hoyCasa(),

  cumbre: () => {
    const m = S.fase === 'montana', c = m ? (S.hoy ? { texto: historiaDe(dia().t).c } : null) : deCasaHoy();
    return `${cabeza(m ? esc(dia().t) : 'Tu cumbre de hoy', 'Guardá algo que hayas disfrutado, aunque sea chiquito.', 'hoy')}<form data-f="cumbre"><div class="campo"><label for="texto">¿Qué te llevás de hoy?</label><textarea id="texto" name="texto" maxlength="500" required placeholder="Una charla, un color, un descanso">${esc(c?.texto)}</textarea></div>${m ? `<div class="campo"><label for="lugar">¿Hasta dónde llegaste?</label><select id="lugar" name="lugar" required>${dia().l === 'cima' ? '<option value="">Elegí</option>' : ''}${[...new Set([...RUTAS[S.prog.ruta].dias, ...S.plan].map(p => p.l))].map(l => `<option value="${l}" ${l === dia().l && l !== 'cima' ? 'selected' : ''}>${LUGARES[l].n}</option>`).join('')}</select><p class="chico">Vale igual cualquiera sea el lugar.</p></div>` : ''}${m ? campo('fecha', 'Día', `type="date" required max="${iso()}" value="${iso()}"`) : ''}<div><div class="foto"><input type="file" name="foto" accept="image/*" aria-label="${c?.foto ? 'Cambiar foto' : 'Sumar una foto'}"><span class="boton linea">${c?.foto ? 'Cambiar foto' : 'Sumar una foto'}</span></div><img class="recuerdo" id="previa" alt="Foto de tu día" ${c?.foto ? `data-foto="${c.id}"` : 'hidden'}></div><button class="boton">Guardar mi cumbre</button></form>`;
  },

  camino: () => {
    const enM = S.cumbres.filter(c => c.lugar !== 'casa'), falta = S.fase === 'volvi' ? 0 : S.plan.length - S.pos - (S.cerrado ? 1 : 0);
    const visitados = [...new Set(enM.map(c => c.lugar))];
    return `${cabeza('Tu cordillera', S.cumbres.length ? `${plural(S.cumbres.length, 'cumbre diaria', 'cumbres diarias')}. Cada día vale lo mismo.` : 'Cada día que vivas va a sumar una montaña. Todas valen lo mismo.')}<section>${sierra(S.cumbres, S.fase === 'casa' ? 3 : falta)}</section>
    ${visitados.length ? `<section><h2>Lugares que ya conocés</h2><ul class="camino">${visitados.map(l => `<li>${montecito(l)}<div><h3>${LUGARES[l].n}</h3><p class="chico">${alt(l)}</p></div></li>`).join('')}</ul></section>` : ''}
    ${S.fase !== 'volvi' ? `<section><h2>${esc(RUTAS[S.prog.ruta].n)}, día por día</h2><p class="chico">El plan puede cambiar por el clima, el descanso o lo que diga el médico. Está bien.</p><ol class="camino">${S.plan.map((x, i) => { const hecho = S.fase === 'montana' && (i < S.pos || i === S.pos && S.cerrado), hoy = S.fase === 'montana' && i === S.pos; return `<li class="${hoy ? 'hoy' : ''}" ${hoy ? 'aria-current="step"' : ''}>${montecito(x.l, !hecho)}<div><h3>${esc(x.t)}</h3><p class="chico">${LUGARES[x.l].n}, ${alt(x.l)}</p></div></li>`; }).join('')}</ol></section>` : ''}
    ${S.cumbres.length ? `<section><h2>Tus momentos</h2>${[...S.cumbres].reverse().map(c => `<article class="momento"><p class="chico">${fecha(c.fecha)}, ${LUGARES[c.lugar].n}</p><blockquote>${esc(c.texto)}</blockquote>${c.foto ? `<img class="recuerdo" data-foto="${c.id}" alt="Foto del ${fecha(c.fecha)}">` : ''}<button class="boton texto" data-a="compartir" data-id="${c.id}">Compartir este día</button></article>`).join('')}</section>` : ''}`;
  },

  aprender: () => `${cabeza('Aprender', 'Clases cortas. Con una por vez alcanza.')}<section style="padding-top:8px">${CLASES.map(c => fila('clase/' + c.id, c.t, `${c.min} min${S.leidas.includes(c.id) ? ', ya la leíste' : ''}`, 'Leer')).join('')}</section>`,
  clase: k => { const c = CLASES.find(x => x.id === k); if (!c) return V.aprender(); return `${cabeza(c.t, '', 'aprender')}<section class="lectura" style="padding-top:0">${c.p.map(p => `<p>${p}</p>`).join('')}${c.salud ? '<div class="nota"><h3>Texto en borrador</h3><span class="chico">Falta la revisión médica final. No reemplaza lo que te diga un médico.</span></div>' : ''}<div style="margin-top:26px"><button class="boton" data-a="leida" data-id="${c.id}">${S.leidas.includes(c.id) ? 'Volver a las clases' : 'Me quedo con esto'}</button></div></section>`; },

  equipo: () => {
    const todos = EQUIPO.flatMap(g => g.items), listos = todos.filter(i => ['tengo', 'alquilo', 'prestan'].includes(S.equipo[i.id])).length, sig = todos.find(i => i.clave && !['tengo', 'alquilo', 'prestan'].includes(S.equipo[i.id]));
    return `${cabeza('Equipo', listos === todos.length ? 'Tenés todo resuelto. Confirmalo con tu guía antes de salir.' : `${listos} de ${todos.length} cosas resueltas.${sig ? ` Un buen próximo paso: ${sig.n.toLowerCase()}.` : ''}`)}${EQUIPO.map(g => `<section><h2>${g.n}</h2>${g.items.map(i => `<div class="cosa"><label for="e-${i.id}">${i.n}${i.clave ? ' <span class="clave">Clave</span>' : ''}</label><select id="e-${i.id}" data-equipo="${i.id}">${[['', 'Sin marcar'], ['tengo', 'Lo tengo'], ['falta', 'Me falta'], ['alquilo', 'Lo alquilo'], ['prestan', 'Me lo prestan']].map(([k, t]) => `<option value="${k}" ${(S.equipo[i.id] || '') === k ? 'selected' : ''}>${t}</option>`).join('')}</select>${i.porque ? `<p class="chico">${i.porque}</p>` : ''}</div>`).join('')}</section>`).join('')}<section><p class="chico" style="margin-bottom:14px">Es una lista general. Tu empresa o tu guía puede pedirte otras cosas.</p><button class="boton linea" data-a="enviar-equipo">Mandarle mi lista al guía</button></section>`;
  },

  entrenos: () => {
    const m = metros(), meta = metaCasa(), vueltas = Math.floor(m / meta);
    const con = S.entrenos.filter(e => e.desnivel >= 50), r = l => { const x = con.filter(l), t = x.reduce((a, e) => a + e.minutos, 0); return t ? x.reduce((a, e) => a + e.desnivel, 0) / t * 60 : 0; };
    const liv = r(e => e.peso < 6), car = r(e => e.peso >= 6), hoyL = new Date(iso() + 'T12:00'); hoyL.setDate(hoyL.getDate() - (hoyL.getDay() + 6) % 7);
    const sem = [...Array(6)].map((_, i) => { const a = new Date(hoyL); a.setDate(a.getDate() - (5 - i) * 7); const b = new Date(a); b.setDate(b.getDate() + 7); return { l: `${a.getDate()}/${a.getMonth() + 1}`, m: S.entrenos.filter(e => e.fecha >= iso(a) && e.fecha < iso(b)).reduce((s, e) => s + e.desnivel, 0) }; }), max = Math.max(...sem.map(s => s.m), 1);
    return `${cabeza('Entrenamiento', 'Todo lo que hacés suma, también lo corto.', 'hoy')}<section style="padding-top:12px"><a class="boton" href="#/entreno">Anotar un entrenamiento</a></section>${S.entrenos.length ? `<section><h2>Tu Aconcagua desde casa</h2><div class="avance"><i style="width:${vueltas ? 100 : m / meta * 100}%"></i></div><p>${vueltas ? `Ya subiste ${num(m)} m entrenando. Eso es más que todo el desnivel desde la entrada hasta la cima.` : `Llevás ${num(m)} m de subida. Desde la entrada hasta la cima hay ${num(meta)} m.`}</p></section>
    <section><h2>Metros subidos por semana</h2><div class="semanas" role="img" aria-label="${sem.map(s => `Semana del ${s.l}: ${num(s.m)} metros`).join('. ')}">${sem.map(s => `<div>${s.m ? num(s.m) : ''}<i style="height:${s.m / max * 70}%"></i>${s.l}</div>`).join('')}</div></section>
    ${liv || car ? `<section><h2>Tu ritmo de subida</h2><p>${liv ? `Con mochila liviana subís unos ${num(liv)} m por hora. ` : ''}${car ? `Con 6 kg o más, unos ${num(car)} m por hora.` : ''}</p><p class="chico" style="margin-top:8px">No hay que ir más rápido. Buscá un paso parejo, que te deje conversar, y sumá peso de a poco.</p></section>` : ''}
    <section><h2>Lo que hiciste</h2>${[...S.entrenos].sort((a, b) => b.fecha.localeCompare(a.fecha)).map(e => `<div class="fila"><div><h3>${esc(e.tipo)}</h3><p class="chico">${fecha(e.fecha)}. ${e.minutos} min${e.desnivel ? `, ${num(e.desnivel)} m de subida` : ''}${e.peso ? `, ${num(e.peso)} kg` : ''}. ${{ suave: 'Suave', medio: 'Con esfuerzo', duro: 'Muy exigente' }[e.esfuerzo] || ''}</p></div><button class="boton texto" style="width:auto" data-a="borrar" data-de="entrenos" data-id="${e.id}">Borrar</button></div>`).join('')}</section>` : `<section><p>Cuando anotes el primero, vas a ver cuántos metros subiste y cómo es tu ritmo con y sin peso.</p></section>`}
    <section><div class="nota"><p>Entrenar te ayuda a disfrutar más la caminata. La altura es otra cosa: el cuerpo igual necesita sus días para adaptarse.</p></div></section>
    <section><h2>Tu experiencia en altura</h2>${S.alturas.map(a => `<div class="fila"><div><h3>${esc(a.lugar)}, ${num(a.metros)} m</h3><p class="chico">${esc([a.cuando, a.nota].filter(Boolean).join('. '))}</p></div><button class="boton texto" style="width:auto" data-a="borrar" data-de="alturas" data-id="${a.id}">Borrar</button></div>`).join('')}<a class="boton texto" href="#/altura">Sumar un lugar alto donde estuviste</a></section>`;
  },
  entreno: () => `${cabeza('¿Qué hiciste?', '', 'entrenos')}<form data-f="entreno"><fieldset><legend>Actividad</legend>${radios('tipo', ENTRENOS.map(x => [x, x]), 'Caminata')}</fieldset>${campo('fecha', 'Día', `type="date" required max="${iso()}" value="${iso()}"`)}<div class="dos">${campo('minutos', 'Minutos', 'type="number" inputmode="numeric" min="1" max="1440" required')}${campo('desnivel', 'Metros de subida', 'type="number" inputmode="numeric" min="0" max="9000" placeholder="0"')}</div>${campo('peso', 'Peso de la mochila, en kilos', 'type="number" inputmode="decimal" min="0" max="60" step="0.5" placeholder="0"')}<fieldset><legend>¿Cómo lo sentiste?</legend>${radios('esfuerzo', [['suave', 'Suave'], ['medio', 'Con esfuerzo'], ['duro', 'Muy exigente']], 'suave')}</fieldset><button class="boton">Guardar</button></form>`,
  altura: () => `${cabeza('Un lugar alto donde estuviste', '', 'entrenos')}<form data-f="altura">${campo('lugar', 'Lugar', 'maxlength="60" required')}<div class="dos">${campo('metros', 'Altura en metros', 'type="number" inputmode="numeric" min="1000" max="8849" required')}${campo('cuando', 'Cuándo', 'maxlength="30" placeholder="Enero de 2025"')}</div>${campo('nota', '¿Cómo te sentiste?', 'maxlength="200"', 'Contáselo también al médico: le sirve para conocerte.')}<button class="boton">Guardar</button></form>`,

  controles: () => `${cabeza('Controles médicos', 'El médico mide y decide. Acá guardás lo que te dijo, para tenerlo a mano.', 'hoy')}<section style="padding-top:12px"><a class="boton" href="#/control">Anotar un control</a>${S.controles.length ? [...S.controles].reverse().map(c => `<article class="momento"><p class="chico">${fecha(c.fecha)}, ${LUGARES[c.lugar].n}</p>${[c.sat && `Saturación ${c.sat} %`, c.pulso && `Pulso ${c.pulso}`, c.presion && `Presión ${esc(c.presion)}`].filter(Boolean).map(x => `<h3>${x}</h3>`).join('')}<blockquote>${esc(c.dijo)}</blockquote>${c.proximo ? `<p class="chico" style="margin-top:8px">Próximo control: ${esc(c.proximo)}</p>` : ''}<button class="boton texto" data-a="borrar" data-de="controles" data-id="${c.id}">Borrar este control</button></article>`).join('') : '<p style="margin-top:22px">Todavía no anotaste ninguno. Podés hacerlo después de tu próximo control.</p>'}</section>`,
  control: () => `${cabeza('¿Qué te dijo el médico?', 'Queda guardado solo en este teléfono.', 'controles')}<form data-f="control"><div class="campo"><label for="dijo">Sus indicaciones</label><textarea id="dijo" name="dijo" maxlength="600" required placeholder="Escribilo como te lo dijo"></textarea></div>${campo('fecha', 'Día', `type="date" required max="${iso()}" value="${iso()}"`)}<p class="chico">Si te dio los valores, podés copiarlos. Solo el médico los interpreta.</p><div class="dos">${campo('sat', 'Saturación', 'type="number" inputmode="numeric" min="1" max="100"')}${campo('pulso', 'Pulso', 'type="number" inputmode="numeric" min="20" max="250"')}</div>${campo('presion', 'Presión', 'maxlength="12" placeholder="120/80"')}${campo('proximo', 'Próximo control', 'maxlength="60" placeholder="Mañana en Plaza de Mulas"')}<button class="boton">Guardar</button></form>`,

  ajustes: () => `${cabeza('Ajustes', '', 'hoy')}<section style="padding-top:8px"><div class="fila"><div><h3>${RUTAS[S.prog.ruta].n}</h3><p class="chico">${S.prog.empresa ? `Con ${esc(S.prog.empresa)}${S.prog.guia ? `, guía ${esc(S.prog.guia)}` : ''}${S.prog.grupo ? `, ${esc(S.prog.grupo)}` : ''}. ` : 'Por tu cuenta. '}Empieza el ${fecha(S.prog.fecha)}.</p></div></div>
    <form data-f="fecha" style="padding:18px 0">${campo('fecha', 'Cambiar la fecha de inicio', `type="date" required value="${S.prog.fecha}"`)}<button class="boton linea">Guardar fecha</button></form>
    <fieldset><legend>Pantalla</legend>${radios('modo', [['dia', 'De día'], ['carpa', 'Modo carpa']], S.modo)}<p class="chico" style="margin-top:8px">El modo carpa baja la luz para no encandilarte de noche.</p></fieldset></section>
    <section><h2>Tu programa</h2>${fila('sumarme', 'Tengo una invitación', 'Sumarte al programa de una empresa', 'Abrir')}${fila('probar', 'Probar una expedición', 'Viví los días uno por uno, sin tocar tus datos', 'Probar')}${fila('solo', 'Elegir otra ruta', 'Conserva tus cumbres y entrenamientos', 'Elegir')}${S.fase !== 'casa' ? '<button class="boton texto" data-a="a-casa">Volver a la preparación</button>' : ''}</section>
    <section><h2>Para empresas y guías</h2>${fila('invitar', 'Invitar a mi grupo', 'Armá un enlace con el programa ya cargado', 'Armar')}</section>
    <section><h2>Tus datos</h2><p class="chico" style="margin:6px 0 16px">Todo queda en este teléfono. Si borrás los datos del navegador se pierde, así que guardá una copia cada tanto. La copia incluye tus controles médicos: compartila solo con quien quieras.</p><div class="botones"><button class="boton linea" data-a="exportar">Guardar una copia</button><div class="foto"><input type="file" id="importar" accept="application/json,.json" aria-label="Recuperar una copia"><span class="boton linea">Recuperar una copia</span></div><button class="boton texto" data-a="borrar-todo">Borrar todo</button></div></section>`,

  invitar: () => `${cabeza('Invitar a mi grupo', 'Quien abra el enlace va a encontrar todo cargado.', S.prog ? 'ajustes' : 'inicio')}<form data-f="invitar">${campo('empresa', 'Empresa o nombre de quien organiza', 'maxlength="60" required')}${campo('guia', 'Guía', 'maxlength="60"')}${campo('grupo', 'Nombre del grupo', 'maxlength="60" placeholder="Expedición de enero"')}${rutasRadio()}${campo('fecha', 'Primer día de caminata', 'type="date" required')}<button class="boton">Crear enlace</button><div id="listo" class="nota" hidden></div></form>`,
};

function hoyCasa() {
  const f = diasHasta(S.prog.fecha), c = deCasaHoy();
  const cuenta = f > 1 ? `Faltan ${f} días, y hoy ya cuenta` : f === 1 ? 'Mañana empezás a caminar' : f === 0 ? 'Hoy empezás a caminar' : 'Cuando quieras, empezamos a caminar';
  return `<div class="panel">${tope(`Hola, ${esc(S.nombre)}`)}<p class="lugar">${cuenta}</p>${c ? `<h1>Tu cumbre de hoy ya es tuya</h1><p class="cumbre">${esc(c.texto)}</p><div class="botones"><button class="boton claro" data-a="compartir" data-id="${c.id}">Compartir mi día</button><a class="boton texto" href="#/cumbre">Cambiar algo</a></div>` : `<h1>La cumbre de hoy</h1><p class="cumbre">${sugerida()}</p><div class="botones"><a class="boton claro" href="#/cumbre">Guardar mi cumbre de hoy</a><button class="boton texto" data-a="otra">Prefiero otra idea</button></div>`}</div>
  ${f <= 0 ? '<section><button class="boton" data-a="empezar">Ya estoy en la montaña</button></section>' : ''}
  <section>${sierra(S.cumbres, 3)}</section><section style="padding-top:12px">${fila('mapa/0', 'Tu camino en 3D', 'Recorré cada día antes de ir', 'Abrir')}${fila('entrenos', 'Entrenamiento', S.entrenos.length ? `${num(metros())} m subidos hasta ahora` : 'Anotá lo que hacés para prepararte', S.entrenos.length ? 'Ver' : 'Empezar')}${filaAgua()}</section>
  ${f > 0 && f <= 7 ? '<section><button class="boton texto" data-a="empezar">Ya estoy en la montaña</button></section>' : ''}`;
}
function hoyMontana() {
  const x = dia(), u = S.cumbres.at(-1), sig = S.plan[S.pos + 1], manana = !S.cerrado && u && u.lugar !== 'casa' && u.fecha === iso();
  const arriba = S.cerrado
    ? `<p class="lugar">${LUGARES[u.lugar].n}</p><h1>Tu cumbre de hoy ya es tuya</h1><p class="cumbre">${esc(u.texto)}</p><button class="boton claro" data-a="compartir" data-id="${u.id}">Compartir mi día</button>`
    : `<p class="lugar">${manana ? 'Lo próximo' : `Día ${S.pos + 1}`}, ${LUGARES[x.l].n}, ${alt(x.l)}</p><h1>${esc(x.t)}</h1><p class="cumbre">${esc(x.c)}</p><a class="boton claro" href="#/cumbre">Guardar mi cumbre de hoy</a>`;
  const h = S.hoy && historiaDe(x.t), anotado = S.controles.some(c => c.fecha === iso());
  const relato = h && !S.cerrado ? `<section><h2>Lo que pasa hoy</h2><ol class="historia">${h.m.map(q => `<li><time>${q.hora}</time><p>${q.t}</p></li>`).join('')}</ol>${h.medico ? `<div class="nota"><h3>El médico te dice</h3><p>${h.medico}</p>${anotado ? '<p class="chico">Ya lo anotaste en tus controles.</p>' : '<button class="boton texto" data-a="anotar-medico">Anotarlo en mis controles</button>'}</div>` : ''}</section>` : '';
  const espera = h?.espera && S.cerrado ? `<div class="nota" style="margin:0 0 16px"><p>${h.espera}</p></div>` : '';
  return `<div class="panel">${tope(esc(S.prog.grupo || S.nombre))}${arriba}</div>
  ${S.cerrado ? `<section><h2>${sig ? '¿Cómo sigue tu camino?' : 'Llegaste a la salida'}</h2><p class="chico" style="margin:4px 0 14px">${sig ? 'Lo que decidan con tu guía está bien. Todos los días tienen su cumbre.' : 'Mirá todo lo que traés de vuelta.'}</p>${espera}<div class="botones">${sig ? `<button class="boton linea" data-a="seguir">${esc(sig.t)}</button><button class="boton linea" data-a="esperar">Un día más acá</button>${bajadaDesde(S.duerme)[0].l === sig.l ? '' : '<button class="boton linea" data-a="bajar">Empezar a bajar</button>'}` : '<button class="boton" data-a="terminar">Ver mi cordillera completa</button>'}</div></section>` : relato || `<section><p style="font-size:1.1rem">${CONSEJOS[S.pos % CONSEJOS.length]}</p></section>`}
  <section style="padding-top:14px">${filaMapa(S.pos)}${filaAgua()}${fila('controles', 'Controles médicos', S.controles.at(-1)?.proximo ? `Próximo: ${esc(S.controles.at(-1).proximo)}` : 'Guardá lo que te dijo el médico', 'Abrir')}<fieldset style="padding:16px 0"><legend>¿Cómo dormiste?</legend>${radios('sueno', [['bien', 'Bien'], ['masomenos', 'Más o menos'], ['poco', 'Poco']], S.sueno[iso()])}</fieldset></section>
  <section><p class="chico">El cansancio es parte del camino. Si algo no se siente bien, contáselo ahora a tu guía o al médico, así lo miran juntos.</p></section>`;
}
function volvi() {
  const m = S.cumbres.filter(c => c.lugar !== 'casa'), casa = S.cumbres.length - m.length, lugares = new Set(m.map(c => c.lugar)).size;
  return `<div class="panel">${tope(`Hola, ${esc(S.nombre)}`)}<h1>Volviste con ${plural(S.cumbres.length, 'cumbre', 'cumbres')}</h1><p class="cumbre">${casa ? `${num(casa)} de casa y ${num(m.length)} de la montaña` : 'Todas de la montaña'}, en ${plural(lugares, 'lugar', 'lugares')}. Nada quedó arriba: todo bajó con vos.</p><div class="botones"><button class="boton claro" data-a="compartir-todo">Compartir mi cordillera</button><a class="boton texto" href="#/camino">Recorrer mis días</a></div></div>
  ${S.hoy ? '<section><h2>Así se vive</h2><p style="margin:6px 0 16px">Esta fue de prueba. La tuya empieza el día que te empezás a preparar.</p><div class="botones"><button class="boton" data-a="salir-prueba">Armar mi camino</button><button class="boton linea" data-a="otra-prueba">Probar otra vez</button></div></section>' : ''}
  <section>${sierra(S.cumbres)}</section><form data-f="aprendi"><div class="campo"><label for="aprendi">¿Qué sabés ahora que antes no sabías?</label><textarea id="aprendi" name="aprendi" maxlength="600">${esc(S.aprendi)}</textarea></div><button class="boton">Guardar</button></form>`;
}

/* ---------- Mostrar ---------- */
const ICONOS = { hoy: 'M3 20 12 5l9 15ZM9.5 9.5l2.5 2 2.5-2', mapa: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 4v14M15 6v14', camino: 'M2 19 7 9l4 6 4-8 7 12Z', aprender: 'M12 7c-2-2-5-2-8-2v13c3 0 6 0 8 2 2-2 5-2 8-2V5c-3 0-6 0-8 2ZM12 7v13', equipo: 'M7 9a5 5 0 0 1 10 0v11H7ZM9.500 4.500V3h5v1.500M9 13h6v4H9ZM7 13H4v5h3M17 13h3v5h-3' };
const TITULOS = { hoy: 'Hoy', mapa: 'Mapa', camino: 'Camino', aprender: 'Aprender', equipo: 'Equipo' };
const PADRE = { clase: 'aprender', cumbre: 'hoy', entrenos: 'hoy', entreno: 'hoy', altura: 'hoy', controles: 'hoy', control: 'hoy', ajustes: 'hoy' };
const SUELTAS = ['inicio', 'solo', 'sumarme', 'invitacion', 'invitar', 'probar'];
let fotoNueva = null, anterior = '';
function mostrar() {
  const inv = location.hash.match(/invitacion=([\w-]+)/)?.[1];
  let [ruta, arg] = inv ? ['invitacion', inv] : location.hash.replace(/^#\/?/, '').split('/');
  if (inv && enPrueba()) salirPrueba();
  if (S.hoy && [...SUELTAS, 'ajustes'].includes(ruta)) ruta = 'hoy';
  if (!Object.hasOwn(V, ruta)) ruta = S.prog ? 'hoy' : 'inicio';
  if (!S.prog && !SUELTAS.includes(ruta)) ruta = 'inicio';
  if (S.prog && ruta === 'inicio') ruta = 'hoy';
  if (ruta === 'cumbre' && S.fase !== 'casa' && (S.fase === 'volvi' || S.cerrado)) ruta = 'hoy';
  fotoNueva = null;
  const color = S.prog ? LUGARES[lugarActual()].color : LUGARES.horcones.color;
  document.documentElement.style.setProperty('--roca', color); document.documentElement.dataset.modo = S.modo;
  $('meta[name=theme-color]').content = S.modo === 'carpa' ? '#1b120e' : color;
  const mapa = ruta === 'mapa'; $('#vista').hidden = mapa;
  $('#vista').innerHTML = (['inicio', 'cumbre'].includes(ruta) ? '' : cinta()) + V[ruta](arg);
  if (mapa) abrirMapa(S, /^\d+$/.test(arg) ? Number(arg) : undefined); else cerrarMapa();
  const conBarra = S.prog && !SUELTAS.includes(ruta), act = PADRE[ruta] || ruta;
  $('#vista').classList.toggle('sola', !conBarra); $('#barra').hidden = !conBarra;
  $('#barra').innerHTML = Object.keys(TITULOS).map(k => `<a href="#/${k}" ${k === act ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONOS[k]}"/></svg>${TITULOS[k]}</a>`).join('');
  document.querySelectorAll('.sierra').forEach(x => x.scrollLeft = Math.max(0, S.cumbres.length * 46 - x.clientWidth + 90));
  document.querySelectorAll('[data-foto]').forEach(async i => { try { const f = await fotoLeer(i.dataset.foto); if (f) { i.src = f; i.hidden = false; } else i.hidden = true; } catch { i.hidden = true; } });
  const pantalla = ruta + (arg || ''); if (pantalla !== anterior) { scrollTo(0, 0); if (anterior) $('#vista').focus({ preventScroll: true }); anterior = pantalla; }
}
const ir = r => { const h = '#/' + r; if (location.hash === h) mostrar(); else location.hash = h; };
addEventListener('hashchange', mostrar);

/* ---------- Compartir ---------- */
async function lienzo(titulo, texto, color, cumbres) {
  const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, x = c.getContext('2d'), F = 'system-ui,"Segoe UI",Roboto,sans-serif';
  x.fillStyle = color; x.fillRect(0, 0, W, H); x.fillStyle = '#fdf8f5';
  const parrafo = (t, y, tam, peso, max) => { x.font = `${peso} ${tam}px ${F}`; let l = '', n = 0; const ps = t.split(/\s+/); for (let i = 0; i < ps.length; i++) { let p = ps[i]; while (x.measureText(p).width > W - 160) p = p.slice(0, -1); const q = l ? l + ' ' + p : p; if (x.measureText(q).width > W - 160) { if (n === max - 1) { x.fillText(l + '…', 80, y); return y + tam * 1.3; } x.fillText(l, 80, y); y += tam * 1.3; n++; l = p; } else l = q; } x.fillText(l, 80, y); return y + tam * 1.3; };
  x.font = `600 38px ${F}`; x.fillText('La cumbre de hoy', 80, 130);
  parrafo(texto, parrafo(titulo, 260, 76, 750, 3) + 30, 46, 400, 8);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="330" viewBox="0 0 ${W} 330">${cumbres.map((k, i) => { const p = cumbres.length > 1 ? (W - 220) / (cumbres.length - 1) : 0; return monte(k.id, cumbres.length > 1 ? i * p - 40 : 330, cumbres.length > 1 ? 300 : 420, 330, 280, ['#d6a17c', '#c08a68', '#e0b794'][i % 3]); }).join('')}</svg>`;
  const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await i.decode(); x.drawImage(i, 0, H - 330);
  return new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error('imagen')), 'image/png'));
}
function bajar(blob, nombre) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
async function compartirImagen(...a) {
  try {
    const b = await lienzo(...a), f = new File([b], 'mi-cumbre-de-hoy.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { bajar(b, f.name); aviso('Guardamos la imagen para que la compartas.'); }
  } catch (e) { if (e.name !== 'AbortError') aviso('No se pudo armar la imagen. Probá otra vez.'); }
}
async function compartirTexto(text) {
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); aviso('Copiado. Ya lo podés pegar en un mensaje.'); } }
  catch (e) { if (e.name !== 'AbortError') aviso('No se pudo compartir. Probá otra vez.'); }
}

/* ---------- Acciones ---------- */
function ponerPrograma(p) { S.prog = p; S.plan = copia(RUTAS[p.ruta].dias); S.pos = 0; S.cerrado = false; S.fase = 'casa'; }
function borrarFotos(l) { for (const c of l) if (c.foto) fotoBorrar(c.id).catch(() => {}); }
function salirPrueba() { if (!enPrueba()) return; borrarFotos(S.cumbres); localStorage.removeItem(PRUEBA); localStorage.removeItem(ACTIVA); S = cargar(); }
const A = {
  'mapa-otra'() { mostrar(); },
  'salir-prueba'() { salirPrueba(); ir('hoy'); },
  'otra-prueba'() { const r = S.prog.ruta; salirPrueba(); F.probar({ ruta: r === 'normal' ? 'r360' : 'normal' }); },
  'anotar-medico'() { S.controles.push({ id: id(), fecha: iso(), lugar: lugarActual(), dijo: historiaDe(dia().t).medico, sat: null, pulso: null, presion: '', proximo: '' }); guardar(); mostrar(); aviso('Anotado en tus controles.'); },
  otra() { otra++; mostrar(); },
  agua(b) { S.agua[iso()] = Math.max(0, (S.agua[iso()] || 0) + Number(b.dataset.n)); guardar(); const n = b.dataset.n; mostrar(); const q = $(`[data-a=agua][data-n="${n}"]`); (q.disabled ? $('[data-a=agua][data-n="1"]') : q).focus({ preventScroll: true }); },
  leida(b) { if (!S.leidas.includes(b.dataset.id)) S.leidas.push(b.dataset.id); guardar(); ir('aprender'); },
  empezar() { S.fase = 'montana'; guardar(); scrollTo(0, 0); mostrar(); aviso('La montaña empieza acá. Buen paso.'); },
  avanzar() { S.pos++; S.cerrado = false; if (S.hoy) { const f = new Date(S.hoy + 'T12:00'); f.setDate(f.getDate() + 1); S.hoy = iso(f); } guardar(); scrollTo(0, 0); mostrar(); },
  seguir() { A.avanzar(); },
  esperar() { const l = S.duerme; S.plan.splice(S.pos + 1, 0, { l, s: l, t: 'Un día más acá', c: 'Hoy no hace falta ir a ningún lado. Mirá alrededor y descansá.' }); A.avanzar(); },
  bajar() { S.plan.splice(S.pos + 1, Infinity, ...bajadaDesde(S.duerme)); A.avanzar(); },
  terminar() { S.fase = 'volvi'; guardar(); scrollTo(0, 0); mostrar(); },
  'a-casa'() { if (!confirm('¿Volver a la preparación? El recorrido vuelve al primer día. Tus cumbres se conservan.')) return; ponerPrograma(S.prog); guardar(); ir('hoy'); },
  async borrar(b) { if (!confirm('¿Borrar este registro?')) return; S[b.dataset.de] = S[b.dataset.de].filter(x => x.id !== b.dataset.id); guardar(); mostrar(); },
  compartir(b) { const c = S.cumbres.find(x => x.id === b.dataset.id); if (c) return compartirImagen(c.lugar === 'casa' ? 'Hoy, preparándome' : c.titulo, c.texto, LUGARES[c.lugar].color, S.cumbres.slice(0, S.cumbres.indexOf(c) + 1)); },
  'compartir-todo'() { return compartirImagen(`Volví con ${plural(S.cumbres.length, 'cumbre', 'cumbres')}`, S.aprendi || 'La cumbre es un rato. La montaña son todos los días.', LUGARES.horcones.color, S.cumbres); },
  'enviar-equipo'() { const t = { tengo: 'Lo tengo', falta: 'Me falta', alquilo: 'Lo alquilo', prestan: 'Me lo prestan' }; return compartirTexto(`Equipo de ${S.nombre}\n` + EQUIPO.map(g => `\n${g.n}\n` + g.items.map(i => `- ${i.n}: ${t[S.equipo[i.id]] || 'Sin marcar'}`).join('\n')).join('\n')); },
  'enviar-enlace'() { return compartirTexto($('.enlace').textContent); },
  async exportar() { const f = {}; for (const c of S.cumbres) if (c.foto) { const x = await fotoLeer(c.id).catch(() => null); if (x) f[c.id] = x; } bajar(new Blob([JSON.stringify({ app: CLAVE, datos: S, fotos: f })], { type: 'application/json' }), `cumbre-de-hoy-${iso()}.json`); aviso('Copia guardada en tus descargas.'); },
  async 'borrar-todo'() { if (!confirm('¿Borrar todas tus cumbres, fotos y controles de este teléfono? No se puede deshacer.')) return; localStorage.removeItem(CLAVE); await fotos('readwrite', s => s.clear()).catch(() => {}); await caches.delete('cumbre-mapa-1').catch(() => {}); S = cargar(); ir('inicio'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b); });

const n0 = v => Number(v) || 0;
const F = {
  probar(d) {
    if (!Object.hasOwn(RUTAS, d.ruta)) return;
    const nombre = S.nombre, modo = S.modo; localStorage.setItem(ACTIVA, '1'); S = { ...copia(VACIO), nombre: nombre || 'Mi grupo', modo };
    ponerPrograma({ ruta: d.ruta, fecha: '2027-01-10' }); S.fase = 'montana'; S.hoy = S.prog.fecha; guardar(); ir('hoy');
  },
  solo(d) { if (!Object.hasOwn(RUTAS, d.ruta)) return; S.nombre = d.nombre.trim(); ponerPrograma({ ruta: d.ruta, fecha: d.fecha }); guardar(); ir('hoy'); },
  pegar(d, f) { const c = d.codigo.match(/invitacion=([\w-]+)/)?.[1] || d.codigo.trim(); if (!leerInvitacion(c)) { f.querySelector('.error').textContent = 'No reconocemos ese enlace. Fijate que esté completo.'; return; } location.hash = '#invitacion=' + c; },
  aceptar(d, f) { const p = leerInvitacion(f.dataset.cod); if (!p) return; S.nombre = d.nombre.trim(); ponerPrograma(p); guardar(); ir('hoy'); },
  async cumbre(d) {
    const m = S.fase === 'montana'; let c = m ? null : deCasaHoy();
    if (!c) { c = { id: id(), fecha: m ? d.fecha : iso(), lugar: m ? d.lugar : 'casa', titulo: m ? (d.lugar === dia().l ? dia().t : `Un día en ${LUGARES[d.lugar].n}`) : 'En casa', foto: false }; S.cumbres.push(c); }
    c.texto = d.texto.trim();
    if (fotoNueva) try { await fotoGuardar(c.id, fotoNueva); c.foto = true; } catch { aviso('Guardamos tu texto, pero la foto no entró en el teléfono.'); }
    // Si el día fue distinto del plan, ese tramo queda disponible para otro momento.
    if (m) { const x = dia(); S.cerrado = true; S.duerme = d.lugar === x.l ? x.s : d.lugar; if (d.lugar !== x.l) { S.plan.splice(S.pos + 1, 0, { ...x }); x.r = d.lugar; } }
    if (guardar()) { navigator.storage?.persist?.(); ir('hoy'); }
  },
  entreno(d) { S.entrenos.push({ id: id(), tipo: d.tipo, fecha: d.fecha, minutos: n0(d.minutos), desnivel: n0(d.desnivel), peso: n0(d.peso), esfuerzo: d.esfuerzo }); guardar(); ir('entrenos'); aviso('Sumado. Todo cuenta.'); },
  altura(d) { S.alturas.push({ id: id(), lugar: d.lugar, metros: n0(d.metros), cuando: d.cuando, nota: d.nota }); guardar(); ir('entrenos'); },
  control(d) { S.controles.push({ id: id(), fecha: d.fecha, lugar: lugarActual(), dijo: d.dijo.trim(), sat: n0(d.sat) || null, pulso: n0(d.pulso) || null, presion: d.presion, proximo: d.proximo }); guardar(); ir('controles'); aviso('Guardado tal como te lo dijo.'); },
  fecha(d) { S.prog.fecha = d.fecha; guardar(); mostrar(); aviso('Fecha guardada.'); },
  aprendi(d) { S.aprendi = d.aprendi.trim(); guardar(); aviso('Guardado.'); },
  invitar(d) { const u = location.href.split('#')[0] + '#invitacion=' + codificar({ e: d.empresa.trim(), g: d.guia.trim(), n: d.grupo.trim(), r: d.ruta, f: d.fecha }), l = $('#listo'); l.innerHTML = `<h3>Enlace listo</h3><p class="enlace">${esc(u)}</p><button type="button" class="boton" data-a="enviar-enlace">Mandar al grupo</button>`; l.hidden = false; l.scrollIntoView({ block: 'nearest' }); },
};
document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-f]'); if (!f) return; e.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  for (const k of ['nombre', 'texto', 'dijo', 'empresa', 'lugar']) if (k in d && !d[k].trim()) { f.elements[k].value = ''; f.reportValidity(); return; }
  const b = f.querySelector('.boton:not(span)'); if (b.disabled) return; b.disabled = true;
  try { await F[f.dataset.f](d, f); } finally { b.disabled = false; }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.equipo) { S.equipo[t.dataset.equipo] = t.value; guardar(); const k = t.id, y = scrollY; mostrar(); scrollTo(0, y); document.getElementById(k).focus({ preventScroll: true }); }
  else if (t.name === 'modo') { S.modo = t.value; guardar(); mostrar(); $(`[name=modo][value=${S.modo}]`).focus({ preventScroll: true }); }
  else if (t.name === 'sueno') { S.sueno[iso()] = t.value; guardar(); }
  else if (t.name === 'foto' && t.files[0]) {
    const b = t.form.querySelector('button.boton'); b.disabled = true;
    try { fotoNueva = await achicar(t.files[0]); const i = $('#previa'); i.src = fotoNueva; i.hidden = false; } catch { aviso('No pudimos abrir esa foto. Probá con otra.'); } finally { b.disabled = false; }
  } else if (t.id === 'importar' && t.files[0]) {
    try {
      const o = JSON.parse(await t.files[0].text()), n = { ...copia(VACIO), ...o.datos };
      if (o.app !== CLAVE || !Object.hasOwn(RUTAS, n.prog?.ruta) || !esFecha(n.prog.fecha) || !['cumbres', 'entrenos', 'controles', 'alturas', 'plan', 'leidas'].every(k => Array.isArray(n[k])) || ![...n.cumbres.map(c => c.lugar), ...n.controles.map(c => c.lugar), ...n.plan.flatMap(p => [p.l, p.s, ...(p.r ? [p.r] : [])]), ...(n.duerme ? [n.duerme] : [])].every(l => Object.hasOwn(LUGARES, l)) || ![...n.cumbres, ...n.controles, ...n.entrenos, ...n.alturas].every(x => /^\w+$/.test(x.id) ) || ![...n.cumbres, ...n.controles, ...n.entrenos].every(x => esFecha(x.fecha))) throw 0;
      if (!confirm('¿Reemplazar lo que hay en este teléfono por la copia?')) { t.value = ''; return; }
      for (const e of n.entrenos) for (const k of ['minutos', 'desnivel', 'peso']) e[k] = n0(e[k]);
      for (const c of n.controles) for (const k of ['sat', 'pulso']) c[k] = n0(c[k]) || null;
      n.hoy = ''; n.modo = n.modo === 'carpa' ? 'carpa' : 'dia'; if (!['casa', 'montana', 'volvi'].includes(n.fase) || !n.plan[n.pos]) { n.fase = 'casa'; n.pos = 0; }
      for (const [k, v] of Object.entries(o.fotos || {})) if (/^data:image\/jpeg;base64,/.test(v)) await fotoGuardar(k, v);
      S = n; guardar(); ir('hoy'); aviso('Recuperamos tus datos.');
    } catch { aviso('Ese archivo no es una copia de la app.'); t.value = ''; }
  }
});
// La pantalla se actualiza si la app quedó abierta de un día para el otro.
let ultimo = iso(new Date()); document.addEventListener('visibilitychange', () => { if (!document.hidden && iso(new Date()) !== ultimo) { ultimo = iso(new Date()); if (!$('form')) mostrar(); } });

mostrar();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
