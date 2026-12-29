// Pure functions: no DOM, no storage. Amounts are always ml; ounces exist only on screen.
export const OZ = 29.5735;

// caf = mg of caffeine per 100 ml (typical values), limit = ml per day, goal = counts toward the water goal
export const DRINKS = [
  { id: 'agua', name: 'Agua', shape: 'vaso', color: '#7cc4f5', caf: 0, limit: null, goal: true },
  { id: 'cafe', name: 'Café', shape: 'taza', color: '#8a5a3c', caf: 40, limit: null, goal: false },
  { id: 'te', name: 'Té', shape: 'taza', color: '#e09a3e', caf: 20, limit: null, goal: false },
  { id: 'refresco', name: 'Refresco', shape: 'lata', color: '#e0525e', caf: 10, limit: 355, goal: false },
  { id: 'energetica', name: 'Bebida energética', shape: 'lata', color: '#4a55d0', caf: 32, limit: 250, goal: false },
  { id: 'jugo', name: 'Jugo', shape: 'caja', color: '#f7b035', caf: 0, limit: null, goal: false },
];

const pad = n => String(n).padStart(2, '0');

// Days are local 'YYYY-MM-DD' keys, so they sort as text
export const dayKey = t => {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const parseDay = key => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (key, n) => {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};

export const fmt = (ml, unit) => unit === 'oz' ? `${Math.round(ml / OZ)} oz`
  : ml < 1000 ? `${Math.round(ml)} ml`
  : `${(ml / 1000).toFixed(2).replace(/0$/, '')} L`;

export function dayTotals(log, key) {
  const total = { goal: 0, caf: 0, byDrink: {} };
  for (const e of log) {
    if (dayKey(e.t) !== key) continue;
    if (e.goal) total.goal += e.ml;
    total.caf += e.caf;
    total.byDrink[e.id] = (total.byDrink[e.id] ?? 0) + e.ml;
  }
  return total;
}

// Days before the first record don't count: they aren't missed goals, the app wasn't in use.
// shortcut: past days are judged with today's goal, store the goal per day if it changes often
export function stats(log, from, to, goal) {
  const byDay = new Map();
  for (const e of log) if (e.goal) byDay.set(dayKey(e.t), (byDay.get(dayKey(e.t)) ?? 0) + e.ml);
  const days = [];
  for (let key = from; key <= to; key = addDays(key, 1)) days.push({ key, ml: byDay.get(key) ?? 0 });
  const used = log.length ? days.filter(d => d.key >= dayKey(log[0].t)) : [];
  return {
    days,
    used: used.length,
    average: used.length ? used.reduce((sum, d) => sum + d.ml, 0) / used.length : 0,
    met: used.filter(d => d.ml >= goal).length,
  };
}

const toMinutes = hhmm => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

// Reminder times of a day, in minutes after midnight.
// shortcut: start and end are in the same day, split the range if someone needs reminders past midnight
export function slots({ every, start, end }) {
  const list = [];
  for (let m = toMinutes(start); m <= toMinutes(end); m += every) list.push(m);
  return list;
}

const at = (now, minutes, day = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, 0, minutes).getTime();

export function lastSlot(now, remind) {
  const past = slots(remind).filter(m => at(now, m) <= now.getTime());
  return past.length ? at(now, past.at(-1)) : null;
}

export function nextSlot(now, remind) {
  const list = slots(remind), next = list.find(m => at(now, m) > now.getTime());
  return next === undefined ? at(now, list[0], 1) : at(now, next);
}

// One daily event per time: phone calendars don't support hourly rules. Times have no zone, so they follow the phone.
export function calendar(remind, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), day = dayKey(now).replaceAll('-', '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Glup//Recordatorios//ES', 'CALSCALE:GREGORIAN',
    ...slots(remind).flatMap(m => {
      const time = pad(Math.floor(m / 60)) + pad(m % 60);
      return ['BEGIN:VEVENT', `UID:glup-${time}@recordatorios`, `DTSTAMP:${stamp}`, `DTSTART:${day}T${time}00`, 'DURATION:PT5M',
        'RRULE:FREQ=DAILY', 'SUMMARY:Hora de tomar agua', 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hora de tomar agua', 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT'];
    }),
    'END:VCALENDAR', ''].join('\r\n');
}

export function toCSV(log) {
  const cell = v => /[",\n]/.test(v) ? `"${String(v).replaceAll('"', '""')}"` : v;
  const rows = log.map(e => {
    const d = new Date(e.t);
    return [dayKey(d), `${pad(d.getHours())}:${pad(d.getMinutes())}`, e.name, Math.round(e.ml), e.caf];
  });
  return '\ufeff' + [['Fecha', 'Hora', 'Bebida', 'ml', 'Cafeína (mg)'], ...rows].map(r => r.map(cell).join(',')).join('\r\n');
}
