import {
  CONFIG, configurado, $, esc, fecha, dinero, cartaAbierta, icono,
  pintarMarco, pintarBote, alCambiarSesion, cargarJuego, ultimasEntradas, cartaHTML, rankingHTML, urlSegura, etiquetaEntrada
} from './app.js';
import { score } from './standings.js';

pintarMarco('index.html');
pintarAnio();

// La página principal es solo para videntes con sesión: sin sesión, al inicio de sesión.
const irALogin = () => location.replace('login.html');

if (!configurado) {
  irALogin();
} else {
  alCambiarSesion(async ({ user }) => {
    if (!user) { irALogin(); return; }
    $('#inicio').style.visibility = 'visible';
    try {
      const [juego, entradas] = await Promise.all([cargarJuego(), ultimasEntradas(3)]);
      pintarBote(juego.bote);
      pintarVisiones(entradas);
      pintarRanking(juego, user);
      pintarMiCarta(juego, user);
      pintarTotales(juego);
    } catch (e) {
      console.error(e);
      $('#visiones').innerHTML = `<div class="aviso error">No se pudieron cargar los datos (${esc(e.code || e.message)}).</div>`;
    }
  });
}

/* ── Línea del año ───────────────────────────────────────── */
function pintarAnio() {
  const inicio = Date.UTC(CONFIG.anio, 0, 1, 6);       // 1 ene, 00:00 hora del centro de México
  const fin = Date.UTC(CONFIG.anio + 1, 0, 1, 6);
  const ahora = Date.now();
  const dia = 86400000;
  const pct = Math.min(100, Math.max(0, (ahora - inicio) / (fin - inicio) * 100));
  const pctTxt = pct > 0 && pct < 1 ? pct.toFixed(1) : Math.floor(pct);
  $('#anio-pct').textContent = pctTxt + '%';
  $('#pista-relleno').style.width = pct + '%';
  $('#pista-estrella').style.left = pct + '%';
  $('#pista').setAttribute('aria-valuenow', Math.round(pct));

  const letras = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const mesHoy = ahora >= inicio && ahora < fin ? new Date(ahora - 6 * 3600000).getUTCMonth() : -1;
  $('#meses').innerHTML = letras.map((l, i) => `<span${i === mesHoy ? ' class="hoy"' : ''}>${l}</span>`).join('');

  const totalDias = Math.round((fin - inicio) / dia);
  if (ahora < inicio) {
    const faltan = Math.ceil((inicio - ahora) / dia);
    $('#anio-fecha').innerHTML = `${esc(fecha(ahora))}<br>Faltan ${faltan} día${faltan === 1 ? '' : 's'} para ${CONFIG.anio}`;
    $('#anio-texto').innerHTML = `El oráculo aún guarda silencio. Las Cartas se sellan el <b style="color:var(--oro)">31 de diciembre a las 11:59 p.m.</b>`;
  } else if (ahora >= fin) {
    $('#anio-fecha').innerHTML = `${CONFIG.anio} terminó<br>Día ${totalDias} de ${totalDias}`;
    $('#anio-texto').textContent = 'El futuro ya habló. Revisa el ranking final.';
  } else {
    const diaN = Math.floor((ahora - inicio) / dia) + 1;
    $('#anio-fecha').innerHTML = `${esc(fecha(ahora))}<br>Día ${diaN} de ${totalDias}`;
    const quedan = totalDias - diaN;
    $('#anio-texto').dataset.base = `Quedan ${quedan} días para que el futuro termine de hablar.`;
    $('#anio-texto').textContent = $('#anio-texto').dataset.base;
  }
}
function pintarTotales(juego) {
  const el = $('#anio-texto');
  if (!el.dataset.base) return;
  const n = juego.tabla.reduce((s, p) => s + p.hits, 0);
  el.textContent = `${el.dataset.base} ${n} de ${juego.tabla.length * 24} visiones ya se cumplieron.`;
}

/* ── Últimas visiones ────────────────────────────────────── */
function pintarVisiones(entradas) {
  if (!entradas.length) { $('#visiones').innerHTML = '<p class="tenue">Todavía no hay visiones confirmadas.</p>'; return; }
  $('#visiones').innerHTML = entradas.map(e => {
    const n = (e.refs || []).length;
    const dia = fecha(e.createdAt, { day: 'numeric' });
    const mes = fecha(e.createdAt, { month: 'short' }).replace('.', '');
    return `<a class="vision" href="visiones.html#${encodeURIComponent(e.id)}">
      <div class="vision-fecha"><b>${esc(dia)}</b><span>${esc(mes)}</span></div>
      <div style="min-width:0">
        <div class="vision-tag">${etiquetaEntrada(e)}</div>
        <div class="vision-titulo">${esc(e.title)}</div>
        <div class="vision-meta">${n} predicci${n === 1 ? 'ón' : 'ones'}${urlSegura(e.source) ? ' · con fuente' : ''}</div>
      </div></a>`;
  }).join('');
}

/* ── Ranking ─────────────────────────────────────────────── */
function pintarRanking(juego, user) {
  $('#ranking-lista').innerHTML = rankingHTML(juego.tabla, user?.uid, 10);
  const n = juego.tabla.length;
  const pct = CONFIG.premios.map(p => Math.round(p * 100)).join(' · ');
  $('#ranking-pie').textContent = `${n} vidente${n === 1 ? '' : 's'} con pago confirmado · ${dinero(CONFIG.cuota)} c/u · ${pct} %`;
  if (juego.enEspera.length) {
    $('#espera').innerHTML = `<div class="etiqueta" style="margin-bottom:8px">Esperando sello de pago</div>` +
      juego.enEspera.map(u => `<a href="carta.html?v=${encodeURIComponent(u.uid)}">${esc(u.name)}</a>`).join(' · ');
  }
}

/* ── Mi Carta ────────────────────────────────────────────── */
function pintarMiCarta(juego, user) {
  const cuerpo = $('#carta-cuerpo');
  if (!user) {
    cuerpo.innerHTML = `<p class="tenue">Entra o crea tu cuenta para escribir tus 24 visiones.</p>
      <a class="boton lleno" href="login.html">Entrar al oráculo</a>`;
    return;
  }
  const carta = juego.cartas[user.uid];
  const perfil = juego.usuarios[user.uid];
  if (!carta) {
    // Requisito: si no ha subido sus predicciones, es lo primero que ve.
    if (cartaAbierta()) {
      $('#sec-pendiente').classList.remove('oculto');
      const dias = Math.ceil((CONFIG.limiteCarta - Date.now()) / 86400000);
      $('#pendiente-cuenta').textContent = `Quedan ${dias} día${dias === 1 ? '' : 's'}.`;
      $('#carta').classList.add('oculto');
    } else {
      cuerpo.innerHTML = '<p class="tenue">El plazo para entregar Cartas terminó y no registraste predicciones.</p>';
    }
    return;
  }
  const { hitSet, hits } = score(juego.validaciones[user.uid]);
  const fila = juego.tabla.find(p => p.uid === user.uid);
  $('#carta-titulo').textContent = `La Carta de ${perfil?.name || 'mi Carta'}`;
  $('#carta-resumen').innerHTML = `<b style="color:var(--oro);font-size:18px">${hits}</b> / 24 cumplidas` +
    (fila ? ` · lugar ${fila.pos}` : '') +
    (perfil?.paid ? ` · <span class="sello">${icono('piramide', 16)}Pago sellado</span>` : ` · <span class="sello pendiente">Pago pendiente</span>`);
  cuerpo.innerHTML = cartaHTML(carta, hitSet) +
    `<div style="margin-top:16px;display:flex;gap:12px;flex-wrap:wrap">
      <a class="boton" href="carta.html">${cartaAbierta() ? 'Editar mis visiones' : 'Ver mi Carta'}</a></div>`;
}
