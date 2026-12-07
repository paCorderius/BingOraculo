import {
  db, configurado, $, esc, fecha, urlSegura, etiquetaEntrada,
  pintarMarco, pintarBote, alCambiarSesion, cargarJuego
} from './app.js';
import { collection, getDocs, query, orderBy, doc, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

pintarMarco('visiones.html');

if (!configurado) {
  $('#lista').innerHTML = '<p class="tenue">Conecta Firebase para ver las visiones.</p>';
} else {
  alCambiarSesion(async ({ admin }) => {
    try {
      const [snap, juego] = await Promise.all([
        getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'))),
        cargarJuego()
      ]);
      pintarBote(juego.bote);
      const entradas = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      pintar(entradas, admin);
    } catch (e) {
      console.error(e);
      $('#lista').innerHTML = `<div class="aviso error">No se pudieron cargar las visiones (${esc(e.code || e.message)}).</div>`;
    }
  });
}

function pintar(entradas, admin) {
  if (!entradas.length) { $('#lista').innerHTML = '<p class="tenue">Todavía no hay visiones confirmadas. El año apenas comienza.</p>'; return; }
  $('#lista').innerHTML = entradas.map(e => {
    const fuente = urlSegura(e.source);
    const refs = (e.refs || []).map(r => `
      <div class="ref">
        <span class="accion ${r.action === 'valida' ? 'valida' : 'anula'}">${r.action === 'valida' ? 'Valida' : 'Anula'}</span>
        <span>“${esc(r.text)}” — <a href="carta.html?v=${encodeURIComponent(r.uid)}#p-${Number(r.index)}">Carta de ${esc(r.name)}</a></span>
      </div>`).join('');
    return `<article class="tarjeta entrada" id="${esc(e.id)}">
      <div class="entrada-cab">
        <div class="vision-tag">${etiquetaEntrada(e)} · ${esc(fecha(e.createdAt))}</div>
        ${admin ? `<button class="boton chico" data-borrar="${esc(e.id)}">Borrar entrada</button>` : ''}
      </div>
      <h2>${esc(e.title)}</h2>
      ${e.body ? `<p style="margin:0;white-space:pre-line">${esc(e.body)}</p>` : ''}
      ${refs ? `<div>${refs}</div>` : ''}
      ${fuente ? `<div style="font-size:14px">Fuente: <a href="${esc(fuente)}" target="_blank" rel="noopener noreferrer">${esc(new URL(fuente).hostname)}</a></div>` : ''}
    </article>`;
  }).join('');

  if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();

  $('#lista').addEventListener('click', async ev => {
    const id = ev.target.closest('[data-borrar]')?.dataset.borrar;
    if (!id) return;
    if (!confirm('¿Borrar esta entrada? Las validaciones de las Cartas NO se revierten.')) return;
    await deleteDoc(doc(db, 'posts', id));
    document.getElementById(id)?.remove();
  });
}
