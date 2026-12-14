import { CONFIG, $, esc, icono, cartaAbierta, pintarMarco, pintarBote, exigirSesion, cargarJuego } from './app.js?v=10';

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];

pintarMarco('hall-of-fame.html');
pintarSalon();
exigirSesion(async () => { try { pintarBote((await cargarJuego()).bote); } catch (e) { console.warn(e); } });

function pintarSalon() {
  // Ganadores por edición: en js/config.js (campeones). Sin nombre = aún sin ganador.
  const eds = CONFIG.campeones.map((c, i) => ({ ...c, num: ROMANOS[i] || String(i + 1) }));
  const primera = eds[0]?.anio, ultima = eds[eds.length - 1]?.anio;
  $('#hof-rango').textContent = `Hall of Fame · ${primera} – ${ultima}`;
  $('#hof-anio').textContent = CONFIG.anio;
  $('#hof-cta').textContent = cartaAbierta() ? `Escribir mi Carta ${CONFIG.anio}` : `Ver mi Carta ${CONFIG.anio}`;

  // Campeón vigente: la última edición con ganador; a su lado, la edición que sigue.
  const ganadas = eds.filter(e => e.nombre);
  const vigente = ganadas[ganadas.length - 1];
  const siguiente = vigente ? eds.find(e => e.anio > vigente.anio && !e.nombre) : eds.find(e => !e.nombre);
  let dest = '';
  if (vigente) {
    dest += `
    <article class="tarjeta hof-vigente">
      <img class="icono hof-deco" src="assets/icons/trofeo.svg" alt="" width="190" height="190">
      <span class="hof-sello">Campeón vigente</span>
      <div class="hof-edicion-txt">Edición ${vigente.anio} · ${vigente.num}</div>
      <div class="hof-nombre">${esc(vigente.nombre)}</div>
      <p>Defiende el título hasta que se revele quién ganó la edición ${siguiente ? siguiente.anio : vigente.anio + 1}.</p>
    </article>`;
  }
  if (siguiente) {
    const enJuego = siguiente.anio < CONFIG.anio;
    dest += `
    <article class="tarjeta hof-siguiente">
      <span class="sello pendiente" style="align-self:flex-start">${enJuego ? 'En juego' : 'Próxima edición'}</span>
      <div class="hof-siguiente-anio">Edición ${siguiente.anio}</div>
      <p>${enJuego ? 'El oráculo aún no habla. El nombre se grabará aquí al cerrar el año.' : 'Las Cartas se están escribiendo. El futuro todavía no tiene dueño.'}</p>
    </article>`;
  }
  $('#hof-destacados').innerHTML = dest;

  $('#hof-ediciones').innerHTML = eds.map(e => e.nombre ? `
    <li class="hof-ed${e === vigente ? ' vigente' : ''}">
      <div class="hof-medalla">${icono('trofeo', 28)}</div>
      <div class="hof-anio">${e.anio}</div>
      <div class="etiqueta">Edición ${e.num}</div>
      <div class="hof-ed-nombre">${esc(e.nombre)}</div>
    </li>` : `
    <li class="hof-ed pendiente">
      <div class="hof-medalla" aria-hidden="true">?</div>
      <div class="hof-anio">${e.anio}</div>
      <div class="etiqueta">Edición ${e.num}</div>
      <div class="hof-ed-nombre">${e.anio < CONFIG.anio ? 'Por revelarse' : 'Por escribirse'}</div>
    </li>`).join('');
}
