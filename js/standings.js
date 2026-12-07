// Cálculo del ranking y del reparto de premios (sin dependencias, se puede probar con Node).
//
// Reglas (sección Premios):
//  - Gana quien acierte primero sus 24 predicciones; si varios las aciertan,
//    el orden depende de cuándo completó cada quien su Carta.
//  - Si no, los lugares se asignan por número de aciertos.
//  - Empates: se juntan las bolsas de los lugares que ocupan los empatados
//    y se dividen en partes iguales. Más allá del 3.er lugar no hay premio.

export const TOTAL = 24;

/**
 * @param {Array<{uid:string,name:string,hits:number,completedAt?:number|null}>} players
 * @param {number[]} shares  p. ej. [0.6, 0.3, 0.1]
 * @param {number} pot       bote total en pesos
 */
export function standings(players, shares, pot) {
  const sorted = [...players].sort((a, b) => {
    if (b.hits !== a.hits) return b.hits - a.hits;
    if (a.hits === TOTAL) return (a.completedAt ?? Infinity) - (b.completedAt ?? Infinity);
    return a.name.localeCompare(b.name, 'es');
  });

  const sameGroup = (a, b) =>
    a.hits === b.hits && (a.hits !== TOTAL || (a.completedAt ?? null) === (b.completedAt ?? null));

  const out = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i + 1;
    while (j < sorted.length && sameGroup(sorted[i], sorted[j])) j++;
    const size = j - i;
    const pos = i + 1;                       // lugar que ocupa el grupo
    let pool = 0;
    for (let k = i; k < j && k < shares.length; k++) pool += shares[k];
    const pct = sorted[i].hits > 0 ? pool / size : 0;
    for (let k = i; k < j; k++) {
      out.push({
        ...sorted[k],
        pos,
        tied: size > 1,
        prizePct: pct,
        prize: Math.round(pct * pot * 100) / 100
      });
    }
    i = j;
  }
  return out;
}

/** Cuenta aciertos y la hora en que se completaron las 24 (si aplica). */
export function score(validationDoc) {
  const hits = validationDoc?.hits ?? {};
  const keys = Object.keys(hits);
  let completedAt = null;
  if (keys.length >= TOTAL) {
    completedAt = Math.max(...keys.map(k => toMillis(hits[k]?.at)));
  }
  return { hits: keys.length, completedAt, hitSet: new Set(keys.map(Number)) };
}

function toMillis(t) {
  if (!t) return 0;
  if (typeof t === 'number') return t;
  if (typeof t.toMillis === 'function') return t.toMillis();
  if (t.seconds != null) return t.seconds * 1000;
  return 0;
}
