# BingOráculo 2027

El bingo de predicciones entre amigos. Sitio estático (HTML, CSS y JavaScript) publicado con **GitHub Pages**; cuentas y datos en **Firebase** (Authentication + Cloud Firestore).

By PaCordero.

## Páginas

Todo el sitio pide sesión: sin sesión, cualquier página manda a `index.html` (inicio de sesión) y, al entrar, regresa a la página que se pidió. Las reglas de Firestore también exigen sesión para leer.

| Página | Qué hace |
|---|---|
| `index.html` | **Página por defecto:** entrar o crear cuenta (correo y contraseña). Con sesión abierta, pasa directo a `inicio.html`. |
| `inicio.html` | Línea del año, últimas 3 visiones, Mi Carta y ranking. Si el vidente no ha escrito su Carta, eso es lo primero que ve. |
| `carta.html` | Mi Carta: escribir y editar las 24 visiones hasta el 31/dic/2026 11:59 p.m.; después queda sellada. `carta.html?v=<uid>` muestra la Carta de cualquier vidente. |
| `visiones.html` | Blog de "Últimas visiones": cada validación o anulación, con enlaces a las predicciones y a la fuente. |
| `reglas.html` | El pergamino de las reglas. |
| `hall-of-fame.html` | Hall of Fame: el ganador de cada edición y el campeón vigente. Los nombres se editan en `campeones` dentro de `js/config.js`. |
| `privacidad.html` | Aviso de Privacidad. **No pide sesión** (se puede leer antes de crear cuenta). Enlazado desde el pie de todas las páginas. El correo de contacto se configura en `js/config.js` (`contactoPrivacidad`). |
| `admin.html` | Solo administrador: sellar pagos, validar/anular predicciones y publicar entradas. |

---

## Cómo funciona

### Datos en Firestore

| Colección | Contenido | Quién escribe |
|---|---|---|
| `users/{uid}` | `name`, `paid` (sello de pago), `paidAt`, `createdAt` | El vidente al registrarse; el admin el sello |
| `users/{uid}/private/info` | `email` (solo lo ven el dueño y el admin) | El vidente |
| `cards/{uid}` | `predictions` (24 textos), `layout` (orden sorteado en la cuadrícula), `updatedAt` | El vidente, **solo antes del cierre** |
| `validations/{uid}` | `hits.{índice}` = `{ at, post }` por cada predicción cumplida | Admin |
| `posts/{id}` | `title`, `body`, `source`, `refs` (predicciones validadas/anuladas), `createdAt` | Admin |
| `admins/{uid}` | Marca a los administradores | A mano en la consola |

El cierre de Cartas lo hace cumplir **Firestore** (no solo la página): después del 1 ene 2027 06:00 UTC nadie puede escribir en `cards`.

### Flujo del administrador

1. **Sello de pago:** en `admin.html`, botón *Sellar pago* / *Quitar sello*. Solo los videntes con sello entran al ranking y cuentan para el bote.
2. **Validar / anular:** busca un texto (p. ej. "penales") en todas las Cartas, toca *Validar* o *Anular* en cada predicción; se juntan en "Cambios por guardar".
3. **Publicar:** escribe el título, texto opcional y enlace a la fuente (opcional) y guarda. Todo se aplica junto y se crea la entrada en *Últimas visiones*, con enlaces a cada predicción. Puedes desmarcar "Publicar una entrada" para corregir sin publicar.

### Ranking y premios

`js/standings.js` aplica las reglas: orden por aciertos; con 24/24 gana quien completó primero; los empatados juntan las bolsas de los lugares que ocupan y las dividen en partes iguales (60 / 30 / 10 %).

## Íconos

`assets/icons/`: bola de cristal y pirámide (originales de PaCordero), luna, tarot, pergamino, corona, reloj de arena, vela, constelación y trofeo, en 24×24, trazo dorado `#F1E1B1`.
