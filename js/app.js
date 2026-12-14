// Núcleo compartido: Firebase, sesión, encabezado, pie y utilidades.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore, doc, getDoc, getDocs, collection, query, orderBy, limit
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js?v=10';
import { CONFIG } from './config.js?v=10';
import { standings, score } from './standings.js?v=10';

export { CONFIG };
export const configurado = !String(firebaseConfig.apiKey).startsWith('PEGA_AQUI');
export const app = configurado ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

const ICON = n => `assets/icons/${n}.svg`;
export const icono = (n, size = 22, extra = '') =>
  `<img class="icono" src="${ICON(n)}" alt="" width="${size}" height="${size}" ${extra}>`;

/* ── Utilidades ─────────────────────────────────────────── */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function urlSegura(u) {
  try { const x = new URL(u); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : null; }
  catch { return null; }
}
export const $ = (sel, el = document) => el.querySelector(sel);
export const dinero = n => '$' + Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 2 });
export const aMs = t => !t ? 0 : typeof t === 'number' ? t : t.toMillis ? t.toMillis() : (t.seconds || 0) * 1000;
export function fecha(t, opts = { day: 'numeric', month: 'long', year: 'numeric' }) {
  const ms = aMs(t); if (!ms) return '';
  return new Intl.DateTimeFormat('es-MX', { ...opts, timeZone: CONFIG.zonaHoraria }).format(new Date(ms));
}
export const cartaAbierta = () => Date.now() < CONFIG.limiteCarta.getTime();

/* ── Sesión ─────────────────────────────────────────────── */
let sesion = null;  // { user, perfil, admin }
export function alCambiarSesion(cb) {
  if (!auth) { cb({ user: null, perfil: null, admin: false }); return; }
  onAuthStateChanged(auth, async user => {
    if (!user) { sesion = { user: null, perfil: null, admin: false }; pintarSesion(); cb(sesion); return; }
    let perfil = null, admin = false;
    try { const s = await getDoc(doc(db, 'users', user.uid)); perfil = s.exists() ? s.data() : null; } catch (e) { console.warn(e); }
    try { admin = (await getDoc(doc(db, 'admins', user.uid))).exists(); } catch { admin = false; }
    sesion = { user, perfil, admin };
    pintarSesion();
    cb(sesion);
  });
}
/** Todo el sitio pide sesión: sin ella (o sin Firebase), manda al inicio de sesión (index.html)
 *  y regresa a esta misma página después de entrar. */
export function irALogin() {
  const aqui = location.pathname.split('/').pop() || 'index.html';
  const next = aqui === 'inicio.html' ? '' : '?next=' + encodeURIComponent(aqui + location.search + location.hash);
  location.replace('index.html' + next);
}
export function exigirSesion(cb) {
  if (!configurado) { irALogin(); return; }
  alCambiarSesion(s => {
    if (!s.user) { irALogin(); return; }
    const main = document.querySelector('main');
    if (main) main.style.visibility = 'visible';
    cb(s);
  });
}
export async function salir() { await signOut(auth); location.href = 'index.html'; }

/* ── Datos del juego ────────────────────────────────────── */
export async function cargarJuego() {
  const [us, cs, vs] = await Promise.all([
    getDocs(collection(db, 'users')),
    getDocs(collection(db, 'cards')),
    getDocs(collection(db, 'validations'))
  ]);
  const usuarios = {}; us.forEach(d => usuarios[d.id] = { uid: d.id, ...d.data() });
  const cartas = {}; cs.forEach(d => cartas[d.id] = d.data());
  const validaciones = {}; vs.forEach(d => validaciones[d.id] = d.data());

  const pagados = Object.values(usuarios).filter(u => u.paid);
  const bote = pagados.length * CONFIG.cuota;
  const jugadores = pagados.map(u => ({ uid: u.uid, name: u.name, ...score(validaciones[u.uid]) }));
  const tabla = standings(jugadores, CONFIG.premios, bote);
  const enEspera = Object.values(usuarios).filter(u => !u.paid && cartas[u.uid]);
  return { usuarios, cartas, validaciones, bote, tabla, enEspera };
}
export async function ultimasEntradas(n = 3) {
  const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(n));
  const s = await getDocs(q);
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
}

/* ── Entradas del blog ─────────────────────────────────── */
export function etiquetaEntrada(e) {
  const acc = new Set((e.refs || []).map(r => r.action));
  if (acc.size === 1) return acc.has('valida') ? 'Visión cumplida' : 'Visión anulada';
  return acc.size ? 'Visiones revisadas' : 'Aviso del oráculo';
}

/* ── Carta (cuadrícula 5×5 con centro libre) ────────────── */
export function cartaHTML(carta, hitSet = new Set(), resaltar = null) {
  if (!carta?.predictions?.length) return '';
  const orden = carta.layout?.length === 24 ? carta.layout : [...Array(24).keys()];
  const celdas = [];
  orden.forEach((idx, pos) => {
    if (pos === 12) celdas.push(`<div class="casilla libre">${icono('piramide', 34)}Oráculo</div>`);
    const hit = hitSet.has(idx);
    celdas.push(`<div class="casilla${hit ? ' cumplida' : ''}${resaltar === idx ? ' resaltada' : ''}" id="p-${idx}">
      <span>${esc(carta.predictions[idx])}</span>${hit ? '<span class="sello-casilla">✦ CUMPLIDA</span>' : ''}</div>`);
  });
  return `<div class="carta-grid">${celdas.join('')}</div>`;
}

export function rankingHTML(tabla, miUid, max = Infinity) {
  if (!tabla.length) return `<p class="tenue">Aún no hay videntes con pago confirmado.</p>`;
  return tabla.slice(0, max).map(p => `
    <div class="ranking-fila${p.uid === miUid ? ' tu' : ''}">
      <div class="ranking-pos${p.pos <= 3 && p.hits > 0 ? ' podio' : ''}">${p.pos}</div>
      <a class="ranking-nombre" href="carta.html?v=${encodeURIComponent(p.uid)}">${esc(p.name)}${p.uid === miUid ? ' (tú)' : ''}</a>
      <div class="ranking-aciertos">${p.hits}/24</div>
      <div class="ranking-premio">${p.prize > 0 ? dinero(p.prize) : '—'}</div>
    </div>`).join('');
}

/* ── Encabezado y pie ───────────────────────────────────── */
const PAGINAS = [
  ['inicio.html', 'Inicio', 'piramide'],
  ['carta.html', 'Mi Carta', 'tarot'],
  ['inicio.html#ranking', 'Videntes', 'corona'],
  ['visiones.html', 'Visiones', 'vela'],
  ['reglas.html', 'Reglas', 'pergamino'],
  ['hall-of-fame.html', 'Hall of Fame', 'trofeo']
];
export function pintarMarco(actual) {
  const cab = document.createElement('header');
  cab.innerHTML = `
  <div class="contenedor" style="padding-bottom:0;flex:none">
    <div class="encabezado">
      <a class="marca" href="inicio.html">${icono('bola', 46)}
        <div><div class="marca-nombre">BingOráculo</div><div class="marca-sub">Edición ${CONFIG.anio}</div></div></a>
      <nav class="menu" aria-label="Principal">
        ${PAGINAS.map(([h, t, i]) => `<a href="${h}"${h === actual ? ' aria-current="page"' : ''}>${icono(i)}${t}</a>`).join('')}
        <a href="admin.html" id="nav-admin" class="oculto"${actual === 'admin.html' ? ' aria-current="page"' : ''}>${icono('constelacion')}Admin</a>
      </nav>
      <div class="sesion">
        <span class="bote">${icono('luna', 28)}Bote <b id="bote-total">—</b></span>
        <span id="sesion-estado"><a href="index.html">Entrar</a></span>
      </div>
    </div>
  </div>`;
  if (actual === 'index.html') cab.querySelector('.menu')?.remove(), cab.querySelector('.sesion')?.remove();
  document.body.prepend(cab);

  const pie = document.createElement('footer');
  pie.className = 'pie';
  pie.innerHTML = `BingOráculo ${CONFIG.anio} · <b>By PaCordero</b> · <a href="privacidad.html"${actual === 'privacidad.html' ? ' aria-current="page"' : ''}>Aviso de Privacidad</a>`;
  document.body.append(pie);

  if (!configurado) {
    const aviso = document.createElement('div');
    aviso.className = 'contenedor';
    aviso.style.flex = 'none';
    aviso.innerHTML = `<div class="aviso error">Falta conectar Firebase: pega la configuración de tu proyecto en <code>js/firebase-config.js</code> (ver README).</div>`;
    cab.after(aviso);
  }
}
function pintarSesion() {
  const el = $('#sesion-estado'); if (!el || !sesion) return;
  if (sesion.user) {
    el.innerHTML = `<span>${esc(sesion.perfil?.name || sesion.user.email)}</span> · <a href="#" id="salir">Salir</a>`;
    $('#salir').addEventListener('click', e => { e.preventDefault(); salir(); });
  } else {
    el.innerHTML = `<a href="index.html">Entrar</a>`;
  }
  $('#nav-admin')?.classList.toggle('oculto', !sesion.admin);
}
export function pintarBote(bote) { const b = $('#bote-total'); if (b) b.textContent = dinero(bote); }
