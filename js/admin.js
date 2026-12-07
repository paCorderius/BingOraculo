import {
  db, configurado, $, esc, dinero, urlSegura, CONFIG,
  pintarMarco, pintarBote, alCambiarSesion, cargarJuego
} from './app.js';
import { score } from './standings.js';
import {
  doc, getDoc, updateDoc, writeBatch, collection, serverTimestamp, deleteField
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

pintarMarco('admin.html');

let juego = null;
const cambios = new Map();   // "uid:idx" → { uid, index, action, name, text }

if (!configurado) {
  $('#bloqueo').textContent = 'Conecta Firebase primero (ver README).';
} else {
  alCambiarSesion(async ({ user, admin }) => {
    if (!user) { location.href = 'login.html?next=admin.html'; return; }
    if (!admin) {
      $('#bloqueo').innerHTML = `Esta sección es solo para el administrador. Tu ID de usuario es <code>${esc(user.uid)}</code> (lo necesitas para darte de alta como admin, ver README).`;
      return;
    }
    $('#bloqueo').classList.add('oculto');
    $('#panel').classList.remove('oculto');
    await recargar();
  });
}

async function recargar() {
  juego = await cargarJuego();
  pintarBote(juego.bote);
  await pintarPagos();
  pintarPredicciones();
}

/* ── Sello de pago ───────────────────────────────────────── */
async function pintarPagos() {
  const usuarios = Object.values(juego.usuarios).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const correos = {};
  await Promise.all(usuarios.map(async u => {
    try { correos[u.uid] = (await getDoc(doc(db, 'users', u.uid, 'private', 'info'))).data()?.email || ''; } catch { correos[u.uid] = ''; }
  }));
  const pagados = usuarios.filter(u => u.paid).length;
  $('#pagos-resumen').textContent = `${pagados} de ${usuarios.length} con sello · bote ${dinero(pagados * CONFIG.cuota)}`;
  $('#pagos').innerHTML = usuarios.map(u => `
    <tr>
      <td><a href="carta.html?v=${encodeURIComponent(u.uid)}">${esc(u.name)}</a></td>
      <td class="tenue">${esc(correos[u.uid])}</td>
      <td>${juego.cartas[u.uid] ? '24 visiones' : '<span class="tenue">Sin Carta</span>'}</td>
      <td>${u.paid ? '<span class="sello">Pagado</span>' : '<span class="sello pendiente">Pendiente</span>'}</td>
      <td><button class="boton chico" data-pago="${esc(u.uid)}" data-valor="${u.paid ? '0' : '1'}">${u.paid ? 'Quitar sello' : 'Sellar pago'}</button></td>
    </tr>`).join('') || '<tr><td colspan="5" class="tenue">Aún no hay videntes registrados.</td></tr>';
}
$('#pagos').addEventListener('click', async e => {
  const b = e.target.closest('[data-pago]'); if (!b) return;
  const pagado = b.dataset.valor === '1';
  b.disabled = true;
  try {
    await updateDoc(doc(db, 'users', b.dataset.pago), { paid: pagado, paidAt: pagado ? serverTimestamp() : null });
    juego.usuarios[b.dataset.pago].paid = pagado;
    await recargar();
  } catch (err) { alert('No se pudo cambiar el sello: ' + (err.code || err.message)); b.disabled = false; }
});

/* ── Validación ──────────────────────────────────────────── */
const normal = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function pintarPredicciones() {
  const termino = normal($('#buscar').value.trim());
  const filtro = $('#filtro').value;
  const sinPago = $('#incluir-sin-pago').checked;
  const bloques = [];
  for (const u of Object.values(juego.usuarios).sort((a, b) => a.name.localeCompare(b.name, 'es'))) {
    const carta = juego.cartas[u.uid];
    if (!carta || (!u.paid && !sinPago)) continue;
    const { hitSet } = score(juego.validaciones[u.uid]);
    const filas = carta.predictions.map((texto, i) => {
      const clave = `${u.uid}:${i}`;
      const cumplida = hitSet.has(i);
      const cambio = cambios.get(clave);
      if (termino && !normal(texto).includes(termino)) return '';
      if (filtro === 'cumplidas' && !cumplida) return '';
      if (filtro === 'pendientes' && cumplida) return '';
      const etiqueta = cambio ? 'Deshacer' : cumplida ? 'Anular' : 'Validar';
      return `<div class="pred-fila${cambio ? ' pendiente-cambio' : ''}">
        <span class="accion ${cumplida ? 'valida' : 'anula'}" style="width:92px;text-align:center">${cumplida ? 'Cumplida' : 'Pendiente'}</span>
        <span class="texto">${esc(texto)}</span>
        <button class="boton chico${cambio ? ' lleno' : ''}" data-clave="${esc(clave)}">${etiqueta}</button>
      </div>`;
    }).join('');
    if (filas) bloques.push(`<div style="margin-bottom:18px">
      <div class="etiqueta" style="margin-bottom:4px"><a href="carta.html?v=${encodeURIComponent(u.uid)}">${esc(u.name)}</a>${u.paid ? '' : ' · sin pago'}</div>${filas}</div>`);
  }
  $('#predicciones').innerHTML = bloques.join('') || '<p class="tenue">No hay predicciones que coincidan.</p>';
}
// Solo "input" en el buscador: "change" se dispara al perder el foco y
// redibujaría la lista justo cuando se toca un botón, perdiendo el clic.
$('#buscar').addEventListener('input', pintarPredicciones);
$('#filtro').addEventListener('change', pintarPredicciones);
$('#incluir-sin-pago').addEventListener('change', pintarPredicciones);

$('#predicciones').addEventListener('click', e => {
  const b = e.target.closest('[data-clave]'); if (!b) return;
  const clave = b.dataset.clave;
  if (cambios.has(clave)) cambios.delete(clave);
  else {
    const [uid, i] = clave.split(':');
    const index = Number(i);
    const cumplida = score(juego.validaciones[uid]).hitSet.has(index);
    cambios.set(clave, {
      uid, index, action: cumplida ? 'anula' : 'valida',
      name: juego.usuarios[uid].name, text: juego.cartas[uid].predictions[index]
    });
  }
  pintarCambios();
  pintarPredicciones();
});

function pintarCambios() {
  const lista = [...cambios.values()];
  $('#guardar').disabled = !lista.length;
  $('#cambios').innerHTML = lista.length
    ? lista.map(c => `<div class="ref"><span class="accion ${c.action}">${c.action === 'valida' ? 'Valida' : 'Anula'}</span>
        <span>“${esc(c.text)}” <span class="tenue">— ${esc(c.name)}</span></span></div>`).join('')
    : '<p class="tenue">Toca “Validar” o “Anular” en una predicción.</p>';
}

$('#publicar').addEventListener('change', () => $('#campos-entrada').classList.toggle('oculto', !$('#publicar').checked));

$('#form-entrada').addEventListener('submit', async e => {
  e.preventDefault();
  const lista = [...cambios.values()];
  if (!lista.length) return;
  const publicar = $('#publicar').checked;
  const titulo = $('#e-titulo').value.trim();
  const fuenteTxt = $('#e-fuente').value.trim();
  const fuente = fuenteTxt ? urlSegura(fuenteTxt) : null;
  if (publicar && !titulo) return msg('Ponle un título a la entrada.', true);
  if (fuenteTxt && !fuente) return msg('El enlace de la fuente debe empezar con https://', true);

  $('#guardar').disabled = true;
  try {
    const batch = writeBatch(db);
    const postRef = publicar ? doc(collection(db, 'posts')) : null;
    for (const c of lista) {
      const ref = doc(db, 'validations', c.uid);
      const valor = c.action === 'valida'
        ? { at: serverTimestamp(), post: postRef ? postRef.id : null }
        : deleteField();
      batch.set(ref, { hits: { [c.index]: valor } }, { merge: true });
    }
    if (postRef) {
      batch.set(postRef, {
        title: titulo,
        body: $('#e-cuerpo').value.trim(),
        source: fuente || '',
        refs: lista.map(({ uid, index, action, name, text }) => ({ uid, index, action, name, text })),
        createdAt: serverTimestamp()
      });
    }
    await batch.commit();
    cambios.clear();
    $('#e-titulo').value = $('#e-cuerpo').value = $('#e-fuente').value = '';
    msg(publicar ? 'Listo: cambios guardados y entrada publicada.' : 'Listo: cambios guardados.');
    pintarCambios();
    await recargar();
  } catch (err) {
    console.error(err);
    msg('No se pudo guardar: ' + (err.code || err.message), true);
    $('#guardar').disabled = false;
  }
});

function msg(t, error = false) {
  const m = $('#mensaje'); m.textContent = t; m.classList.remove('oculto'); m.classList.toggle('error', error);
}
