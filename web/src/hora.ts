// La hora de San Juan del Río, sea cual sea la zona horaria del teléfono. Es la ÚNICA fuente de «ahora» para el próximo
// camión, el autobús ESTIMADO y el horario de servicio (lección 3).
// Devuelve un Date cuyos campos locales (getFullYear, getHours, getMinutes…) leen la hora de México; sirve para leer esos
// campos, no como instante (no usar getTime ni toISOString).
const formato = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Mexico_City',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

export function ahoraSJR(instante: Date = new Date()): Date {
  const p: Record<string, number> = {};
  for (const { type, value } of formato.formatToParts(instante)) p[type] = Number(value);
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}
