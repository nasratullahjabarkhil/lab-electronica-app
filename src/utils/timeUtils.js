// Convierte "HH:MM" a minutos desde medianoche (ej. "09:30" -> 570)
export function parseTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return NaN;
  const match = timeStr.trim().match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return NaN;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
}

// Comprueba si dos intervalos [startA, endA) y [startB, endB) se solapan
export function doTimeRangesOverlap(startA, endA, startB, endB) {
  const sA = parseTimeToMinutes(startA);
  const eA = parseTimeToMinutes(endA);
  const sB = parseTimeToMinutes(startB);
  const eB = parseTimeToMinutes(endB);
  if ([sA, eA, sB, eB].some(Number.isNaN)) return false;
  return sA < eB && sB < eA;
}

// Busca si un candidato a turno choca con algún turno existente (excluyendo excludeId al editar)
export function findOverlappingShift(shifts, candidate, excludeId = null) {
  return shifts.find((s) => {
    if (excludeId && s.id === excludeId) return false;
    if (s.day !== candidate.day) return false;
    return doTimeRangesOverlap(
      candidate.startTime,
      candidate.endTime,
      s.startTime,
      s.endTime
    );
  });
}


// ---------------------------------------------------------------------------
// Utilidades de fechas para el calendario (se trabaja siempre en hora local)
// ---------------------------------------------------------------------------

// Nombres de los días según Date.getDay() (0 = domingo)
const WEEKDAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

// Date -> "YYYY-MM-DD" (sin pasar por UTC para no cambiar de día)
export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// "YYYY-MM-DD" -> Date a las 00:00 locales
export function parseISODate(iso) {
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  return new Date(y, m - 1, d);
}

// Devuelve el nombre del día ("Lunes", "Martes"...) de una fecha ISO
export function getWeekdayName(iso) {
  return WEEKDAY_NAMES[parseISODate(iso).getDay()];
}

// El laboratorio solo abre de lunes a viernes
export function isWeekend(iso) {
  const day = parseISODate(iso).getDay();
  return day === 0 || day === 6;
}

// "2026-12-14" -> "Lunes, 14 de diciembre de 2026"
export function formatLongDate(iso) {
  const date = parseISODate(iso);
  return `${WEEKDAY_NAMES[date.getDay()]}, ${date.getDate()} de ${
    MONTH_NAMES[date.getMonth()]
  } de ${date.getFullYear()}`;
}

// "2026-12-14" -> "14/12/2026"
export function formatShortDate(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

// Fecha laborable por defecto: hoy, o el próximo lunes si hoy es fin de semana
export function getNextLabDate(from = new Date()) {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (date.getDay() === 0 || date.getDay() === 6) {
    date.setDate(date.getDate() + 1);
  }
  return toISODate(date);
}

// Una reserva pertenece a una fecha si coincide su campo `date`.
// Las reservas antiguas (sin fecha) se tratan como semanales por nombre de día.
export function reservationMatchesDate(reservation, iso) {
  if (reservation.date) return reservation.date === iso;
  return reservation.day === getWeekdayName(iso);
}
