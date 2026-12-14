import {
  db, configurado, $, esc, fecha, icono, cartaAbierta, CONFIG,
  pintarMarco, pintarBote, exigirSesion, cargarJuego, cartaHTML
} from './app.js?v=10';
import { score } from './standings.js?v=10';
import { doc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const MAX = 140;
const verUid = new URLSearchParams(location.search).get('v');
pintarMarco(verUid ? '' : 'carta.html');

{
  exigirSesion(async ({ user }) => {
    const uid = verUid || user.uid;
    try {
      const juego = await cargarJuego();
      pintarBote(juego.bote);
      const propia = user && uid === user.uid;
      pintarVista(juego, uid, propia);
      if (propia && cartaAbierta()) pintarEditor(juego.cartas[uid], user.uid);
    } catch (e) {
      console.error(e);
      $('#vista').innerHTML = `<div class="aviso error">No se pudo cargar la Carta (${esc(e.code || e.message)}).</div>`;
    }
  });
}

function pintarVista(juego, uid, propia) {
  const perfil = juego.usuarios[uid];
  const carta = juego.cartas[uid];
  if (!perfil) { $('#titulo').textContent = 'Vidente no encontrado'; $('#vista').innerHTML = '<p class="tenue">Este vidente no existe.</p>'; return; }
  document.title = `Carta de ${perfil.name} · BingOráculo`;
  $('#titulo').textContent = `La Carta de ${perfil.name}`;
  const { hitSet, hits } = score(juego.validaciones[uid]);
  const fila = juego.tabla.find(p => p.uid === uid);
  $('#resumen').innerHTML =
    `<span><b style="color:var(--oro);font-size:20px">${hits}</b> / 24 cumplidas</span>` +
    (fila ? `<span class="tenue">lugar ${fila.pos}${fila.tied ? ' (empate)' : ''}</span>` : '') +
    (perfil.paid ? `<span class="sello">${icono('piramide', 16)}Pago sellado</span>` : `<span class="sello pendiente">Pago pendiente</span>`);

  if (!carta) {
    $('#vista').innerHTML = propia
      ? `<p class="tenue">Aún no escribes tus visiones${cartaAbierta() ? ': usa el formulario de abajo.' : ' y el plazo ya terminó.'}</p>`
      : '<p class="tenue">Este vidente todavía no escribe su Carta.</p>';
    return;
  }
  const resaltar = /^#p-(\d+)$/.exec(location.hash);
  const idx = resaltar ? Number(resaltar[1]) : null;
  const estado = cartaAbierta()
    ? (propia ? `Última edición: ${esc(fecha(carta.updatedAt, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))}` : 'Todavía puede cambiar hasta el 31 de diciembre.')
    : 'Carta sellada: ya no se puede modificar.';
  $('#vista').innerHTML = cartaHTML(carta, hitSet, idx) + `<p class="tenue" style="font-size:13px;margin:14px 0 0">${estado}</p>`;
  if (idx != null) document.getElementById('p-' + idx)?.scrollIntoView({ block: 'center' });
}

/* ── Temas recomendados ─────────────────────────────────── */
const TEMAS = [
  { id: 'metas', nombre: 'Metas personales', ideas: [
    'Un vidente corre su primer medio maratón',
    'Alguien del grupo por fin aprende a manejar estándar',
    'Quién sí cumple su propósito de Año Nuevo (y lo presume)'] },
  { id: 'deportes', nombre: 'Deportes', ideas: [
    'Un equipo mexicano levanta un título internacional',
    'Un fichaje bomba que nadie vio venir',
    'Un jugador famoso se retira a media temporada'] },
  { id: 'musica', nombre: 'Música (Artistas)', ideas: [
    'Una banda separada anuncia su regreso',
    'Un artista agota tres fechas seguidas en CDMX',
    'Una colaboración que nadie pidió llega al número 1'] },
  { id: 'peliculas', nombre: 'Películas', ideas: [
    'La película que gana el Óscar a Mejor Película',
    'Una secuela o remake que nadie pidió llega a cines',
    'Una película mexicana rompe récord de taquilla'] },
  { id: 'politica', nombre: 'Política', ideas: [
    'Una reforma que se aprueba (o se cae) en el Congreso',
    'Un político famoso se cambia de partido',
    'Un escándalo que domina las redes una semana entera'] },
  { id: 'ia', nombre: 'IA', ideas: [
    'Una IA gana una competencia que hoy es solo de humanos',
    'Una empresa grande deja su atención a clientes 100 % en manos de IA',
    'Un vidente usa IA para escribir su Carta 2028'] },
  { id: 'economia', nombre: 'Economía', ideas: [
    'A cuánto cierra el dólar el 31 de diciembre',
    'El kilo de tortilla rebasa cierta cifra',
    'Una marca famosa cierra sus tiendas en México'] },
  { id: 'cotorreo', nombre: 'Cotorreo entre amigos', ideas: [
    'Quién del grupo se casa, se muda o se rapa',
    'El viaje que siempre planean por fin sí se hace',
    'Alguien llega puntual a una reunión (milagro)'] },
  { id: 'videojuegos', nombre: 'Videojuegos', ideas: [
    'Un juego muy esperado se retrasa otra vez',
    'El juego que gana el Game of the Year',
    'Un vidente le mete más de 100 horas a un solo juego'] }
];

function pintarTemas() {
  const lista = $('#temas-lista');
  lista.innerHTML = TEMAS.map(t =>
    `<button type="button" class="tema" data-tema="${t.id}" aria-pressed="false">${icono(t.id, 20)}${esc(t.nombre)}</button>`
  ).join('');
  const elegir = id => {
    const t = TEMAS.find(x => x.id === id) || TEMAS[0];
    lista.querySelectorAll('.tema').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tema === t.id)));
    $('#temas-ideas').innerHTML = `<h4>Ideas de ${esc(t.nombre)}</h4>` +
      t.ideas.map(i => `<div class="idea">${esc(i)}</div>`).join('');
  };
  lista.addEventListener('click', e => {
    const b = e.target.closest('.tema');
    if (b) elegir(b.dataset.tema);
  });
  elegir(TEMAS[0].id);
}

function pintarEditor(carta, uid) {
  $('#editor').classList.remove('oculto');
  pintarTemas();
  const dias = Math.ceil((CONFIG.limiteCarta - Date.now()) / 86400000);
  $('#cuenta').textContent = `quedan ${dias} día${dias === 1 ? '' : 's'}`;
  const previas = carta?.predictions || [];
  $('#campos').innerHTML = Array.from({ length: 24 }, (_, i) => `
    <div class="campo">
      <label for="pred-${i}">Visión ${i + 1}</label>
      <textarea id="pred-${i}" maxlength="${MAX}" rows="2">${esc(previas[i] || '')}</textarea>
      <div class="contador" id="cont-${i}"></div>
    </div>`).join('');
  const actualizar = () => {
    let llenas = 0;
    for (let i = 0; i < 24; i++) {
      const v = $('#pred-' + i).value.trim();
      if (v) llenas++;
      $('#cont-' + i).textContent = `${v.length}/${MAX}`;
    }
    $('#llenas').textContent = `${llenas} de 24 escritas`;
  };
  $('#campos').addEventListener('input', actualizar);
  actualizar();

  $('#form').addEventListener('submit', async e => {
    e.preventDefault();
    const preds = Array.from({ length: 24 }, (_, i) => $('#pred-' + i).value.trim().replace(/\s+/g, ' '));
    const vacias = preds.map((p, i) => p ? null : i + 1).filter(Boolean);
    if (vacias.length) return msg(`Faltan visiones: ${vacias.join(', ')}.`, true);
    const vistas = new Map();
    for (let i = 0; i < 24; i++) {
      const k = preds[i].toLowerCase();
      if (vistas.has(k)) return msg(`Las visiones ${vistas.get(k) + 1} y ${i + 1} son iguales.`, true);
      vistas.set(k, i);
    }
    if (!cartaAbierta()) return msg('El plazo terminó: tu Carta ya está sellada.', true);
    const layout = carta?.layout?.length === 24 ? carta.layout : barajar([...Array(24).keys()]);
    $('#guardar').disabled = true;
    try {
      await setDoc(doc(db, 'cards', uid), { predictions: preds, layout, updatedAt: serverTimestamp() });
      msg('¡Carta guardada! Ya aparece en tu perfil.');
      setTimeout(() => location.reload(), 900);
    } catch (err) {
      console.error(err);
      msg(err.code === 'permission-denied' ? 'No se pudo guardar: el plazo terminó o tu sesión expiró.' : 'No se pudo guardar: ' + (err.code || err.message), true);
      $('#guardar').disabled = false;
    }
  });
}

function msg(t, error = false) {
  const m = $('#mensaje'); m.textContent = t; m.classList.remove('oculto'); m.classList.toggle('error', error);
}
function barajar(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
