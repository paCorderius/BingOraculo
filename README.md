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
| `admin.html` | Solo administrador: sellar pagos, validar/anular predicciones y publicar entradas. |

---

## Lo que tienes que hacer a mano

### 1. Crear el proyecto de Firebase

1. Entra a <https://console.firebase.google.com> → **Agregar proyecto** → nombre `bingoraculo` (Google Analytics no es necesario).
2. En el proyecto, ve a **Compilación → Authentication → Comenzar** → pestaña **Método de acceso** → activa **Correo electrónico/contraseña** → Guardar.
3. Ve a **Compilación → Firestore Database → Crear base de datos**.
   - Ubicación: `nam5 (us-central)` o la más cercana. **No se puede cambiar después.**
   - Inicia en **modo de producción**.
4. En Firestore, abre la pestaña **Reglas**, borra lo que haya, pega todo el contenido de [`firestore.rules`](firestore.rules) y presiona **Publicar**.

### 2. Conectar el sitio con Firebase

1. En la consola: ⚙ **Configuración del proyecto → General → Tus apps** → ícono **`</>`** (Web).
2. Nombre de la app: `BingOráculo`. **No** marques Firebase Hosting. → Registrar app.
3. Copia los valores del objeto `firebaseConfig` que te muestra y pégalos en [`js/firebase-config.js`](js/firebase-config.js) (reemplaza los textos `PEGA_AQUI…` / `TU-PROYECTO`).
4. Haz commit y push del cambio. Estos valores **no son secretos**: la seguridad la dan las reglas de Firestore.

### 3. Permitir tu dominio de GitHub Pages

En **Authentication → Configuración → Dominios autorizados → Agregar dominio**, agrega:

```
pacorderius.github.io
```

Sin esto, el inicio de sesión falla en la página publicada.

### 4. Darte de alta como administrador

1. Abre el sitio publicado, crea tu cuenta en **Entrar → Crear cuenta**.
2. Entra a `admin.html`: verás tu **ID de usuario** (también está en Authentication → Usuarios, columna "UID de usuario").
3. En Firestore → **Datos** → **Iniciar colección** → ID de colección: `admins`.
4. ID del documento: **tu UID**. Agrega un campo cualquiera, por ejemplo `nombre` (string) = `PaCordero`. Guardar.
5. Recarga `admin.html`: ya verás el panel. Para agregar a otro administrador, repite con su UID.

### 5. Activar GitHub Pages

1. En GitHub: repositorio **BingOraculo → Settings → Pages**.
2. **Source:** Deploy from a branch. **Branch:** `main` / `/ (root)` → Save.
3. En 1–2 minutos queda en: **<https://pacorderius.github.io/BingOraculo/>**

### 6. Ajustes del concurso

En [`js/config.js`](js/config.js) cambia tu **CLABE** (aparece en las reglas). Ahí también están la cuota, los porcentajes de premio y la fecha de cierre de Cartas. Si cambias la fecha de cierre, cámbiala también en `firestore.rules` y vuelve a publicar las reglas.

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

## Probar en tu computadora

Los módulos de JavaScript no cargan con `file://`. Sirve la carpeta con cualquier servidor estático:

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

`localhost` ya viene autorizado en Firebase Authentication.

## Íconos

`assets/icons/`: bola de cristal y pirámide (originales de PaCordero), luna, tarot, pergamino, corona, reloj de arena, vela y constelación, en 24×24, trazo dorado `#F1E1B1`.
