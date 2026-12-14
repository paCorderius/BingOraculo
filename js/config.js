// Ajustes del concurso. Cambia aquí y se actualiza todo el sitio.
export const CONFIG = {
  anio: 2027,
  cuota: 50,                       // MXN por participante
  premios: [0.60, 0.30, 0.10],     // 1.º, 2.º y 3.º lugar
  // Fecha límite para editar la Carta: 31 dic 2026, 11:59 p.m. (hora del centro de México).
  // Debe coincidir con DEADLINE en firestore.rules.
  limiteCarta: new Date('2027-01-01T06:00:00Z'),
  limitePago: '15 de enero de 2027',
  banco: 'BBVA México',
  clabe: '012180 015843280919',      // ← escribe aquí tu CLABE
  contactoPrivacidad: 'cisco.corf@gmail.com', // ← correo para dudas y solicitudes de privacidad
  consejo: 'Francisco Cordero y 2 participantes elegidos al azar',
  zonaHoraria: 'America/Mexico_City',
  // Hall of Fame: ganador de cada edición. nombre: null = aún sin ganador.
  campeones: [
    { anio: 2021, nombre: 'María Campana' },
    { anio: 2022, nombre: 'Alexaaa' },
    { anio: 2023, nombre: 'High vibes' },
    { anio: 2024, nombre: 'David' },
    { anio: 2025, nombre: 'Ibarra' },
    { anio: 2026, nombre: null },
    { anio: 2027, nombre: null }
  ]
};
