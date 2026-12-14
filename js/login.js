import { auth, db, configurado, $, pintarMarco } from './app.js?v=10';
import {
  signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, sendPasswordResetEmail, onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { doc, getDoc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

pintarMarco('index.html');
let modo = 'entrar';
let enviando = false;

const destino = () => {
  const n = new URLSearchParams(location.search).get('next');
  return n && /^[a-z]+\.html([?#].*)?$/.test(n) ? n : 'inicio.html';
};

function cambiarModo(m) {
  modo = m;
  const crear = m === 'crear';
  $('#tab-entrar').classList.toggle('lleno', !crear); $('#tab-entrar').setAttribute('aria-selected', !crear);
  $('#tab-crear').classList.toggle('lleno', crear); $('#tab-crear').setAttribute('aria-selected', crear);
  $('#campo-nombre').classList.toggle('oculto', !crear);
  $('#titulo').textContent = crear ? 'Crea tu cuenta' : 'Entra al oráculo';
  $('#subtitulo').textContent = crear ? 'Tu nombre aparecerá en el ranking y en tu Carta.' : 'Necesitas una cuenta para escribir tu Carta.';
  $('#enviar').textContent = crear ? 'Crear cuenta' : 'Entrar';
  $('#clave').autocomplete = crear ? 'new-password' : 'current-password';
  ocultarMensaje();
}
$('#tab-entrar').addEventListener('click', () => cambiarModo('entrar'));
$('#tab-crear').addEventListener('click', () => cambiarModo('crear'));

function mostrar(msg, ok = false) {
  const m = $('#mensaje'); m.textContent = msg; m.classList.remove('oculto'); m.classList.toggle('error', !ok);
}
function ocultarMensaje() { $('#mensaje').classList.add('oculto'); }

const ERRORES = {
  'auth/invalid-email': 'El correo no es válido.',
  'auth/missing-password': 'Escribe tu contraseña.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/email-already-in-use': 'Ese correo ya tiene cuenta. Usa “Entrar”.',
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/wrong-password': 'Correo o contraseña incorrectos.',
  'auth/user-not-found': 'No hay cuenta con ese correo. Usa “Crear cuenta”.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.'
};

async function asegurarPerfil(user, nombre) {
  const ref = doc(db, 'users', user.uid);
  if ((await getDoc(ref)).exists()) return;
  const name = (nombre || user.displayName || user.email.split('@')[0]).trim().slice(0, 30);
  await setDoc(ref, { name, paid: false, createdAt: serverTimestamp() });
  await setDoc(doc(db, 'users', user.uid, 'private', 'info'), { email: user.email });
}

$('#form').addEventListener('submit', async e => {
  e.preventDefault();
  if (!configurado) { mostrar('Firebase aún no está conectado.'); return; }
  const correo = $('#correo').value.trim(), clave = $('#clave').value, nombre = $('#nombre').value.trim();
  if (modo === 'crear' && (nombre.length < 2 || nombre.length > 30)) { mostrar('Tu nombre debe tener entre 2 y 30 caracteres.'); return; }
  enviando = true; $('#enviar').disabled = true; ocultarMensaje();
  try {
    if (modo === 'crear') {
      const { user } = await createUserWithEmailAndPassword(auth, correo, clave);
      await updateProfile(user, { displayName: nombre });
      await asegurarPerfil(user, nombre);
    } else {
      const { user } = await signInWithEmailAndPassword(auth, correo, clave);
      await asegurarPerfil(user);
    }
    location.href = destino();
  } catch (err) {
    console.error(err);
    mostrar(ERRORES[err.code] || 'Algo salió mal: ' + (err.code || err.message));
    enviando = false; $('#enviar').disabled = false;
  }
});

$('#olvide').addEventListener('click', async e => {
  e.preventDefault();
  const correo = $('#correo').value.trim();
  if (!correo) { mostrar('Escribe tu correo arriba y vuelve a tocar “Olvidé mi contraseña”.'); return; }
  try { await sendPasswordResetEmail(auth, correo); mostrar('Te enviamos un correo para cambiar tu contraseña.', true); }
  catch (err) { mostrar(ERRORES[err.code] || 'No se pudo enviar el correo.'); }
});

// Si ya tiene sesión, lo mandamos directo.
if (auth) onAuthStateChanged(auth, u => { if (u && !enviando) location.href = destino(); });
if (new URLSearchParams(location.search).get('modo') === 'crear') cambiarModo('crear');
