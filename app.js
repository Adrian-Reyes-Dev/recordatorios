import { DRINKS, OZ, dayKey, parseDay, addDays, fmt, dayTotals, stats, slots, lastSlot, nextSlot, calendar, toCSV } from './logic.js';
import { cat, paws, drink, icon, sparkles, sea, BITS, SHAPE_NAMES, THEMES, ACCENTS } from './art.js';

const $ = (s, from = document) => from.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);

// ---------- State ----------

const KEY = 'glup';
const defaults = () => ({
  name: '', goal: 2000, caf: 200, unit: 'ml', theme: 'lila', accent: 'morado',
  on: false, remind: { every: 120, start: '08:00', end: '22:00' }, seen: 0, // seen = last reminder already shown
  celebrated: '', drinks: structuredClone(DRINKS), log: [],
});

function load() {
  const raw = localStorage.getItem(KEY);
  try {
    const s = { ...defaults(), ...JSON.parse(raw) };
    return Object.hasOwn(THEMES, s.theme) ? s : { ...s, theme: 'lila', accent: 'morado' }; // a theme that no longer exists
  } catch {
    localStorage.setItem(KEY + '-danado', raw); // keep the unreadable copy instead of overwriting it
    return defaults();
  }
}

const firstRun = !localStorage.getItem(KEY);
let S = load();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { setTimeout(toast, 700, 'No se pudo guardar: no queda espacio en el teléfono'); } // after the "saved" message, not under it
}

// ---------- Helpers ----------

const today = () => dayKey(Date.now());
const totals = () => dayTotals(S.log, today());
const amount = ml => fmt(ml, S.unit);
const toUnit = ml => S.unit === 'oz' ? Math.round(ml / OZ) : ml;
const toMl = v => S.unit === 'oz' ? v * OZ : +v; // not rounded: four glasses of 16 oz have to add up to a goal of 64 oz
const findDrink = id => S.drinks.find(d => d.id === id);
const drinkIcon = d => drink(d.id === 'agua' ? 'gota' : d.shape, d.color);
const clock = t => new Date(t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
const shortDate = key => parseDay(key).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
const limitText = d => d.limit ? `Máx. ${amount(d.limit)} al día` : d.caf && S.caf ? `Máx. ${S.caf} mg de cafeína` : 'Sin límite';
const everyText = m => m % 60 ? `Cada ${m} minutos` : m === 60 ? 'Cada hora' : `Cada ${m / 60} horas`;
const go = hash => location.replace(hash);

// ---------- Motion ----------

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)'); // the phone's "reduce motion" setting turns the effects off
const pause = ms => new Promise(done => setTimeout(done, calm.matches ? 0 : ms));
const random = (a, b) => a + Math.random() * (b - a);

let moving; // while a transition runs the browser gives every touch to the page itself, so a new touch ends it
document.addEventListener('pointerdown', () => moving?.skipTransition(), true);

// Redraws with a transition: 'next' and 'back' slide the page, 'edit' changes it in place, 'reveal' opens in a circle
function paint(move, update = redraw) {
  root.dataset.move = move;
  if (calm.matches || !document.startViewTransition) return update();
  moving = document.startViewTransition(() => update());
  moving.ready.catch(() => {}); // rejected when another one cuts it short
}

// Little shapes that fly out of the upper part of an element and vanish
function burst(el, bit, color, count = 14) {
  if (calm.matches) return;
  const r = el.getBoundingClientRect(), box = document.createElement('div');
  box.className = 'burst';
  box.ariaHidden = 'true';
  box.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height * .3}px;color:${color}`;
  box.innerHTML = Array.from({ length: count }, () => `<i style="--x:${random(40, 150) * (Math.random() < .5 ? -1 : 1)}px;--y:${random(-110, 50)}px;--turn:${random(-90, 90)}deg;--size:${random(14, 28)}px;--wait:${random(0, 150)}ms">${BITS[bit]}</i>`).join('');
  document.body.append(box);
  setTimeout(() => box.remove(), 1400);
}

const CONFETTI = ['#ffc94d', '#ff9dbd', '#8fb8ff', '#8edb92', '#c3a6ff'];
const confetti = () => `<div class="confetti" aria-hidden="true">${Array.from({ length: 50 }, (_, i) => `<i style="left:${random(0, 100)}%;color:${CONFETTI[i % 5]};--wait:${random(0, 1.6)}s;--time:${random(2.6, 4.5)}s;--size:${random(12, 22)}px;--sway:${random(-70, 70)}px">${Object.values(BITS)[i % 3]}</i>`).join('')}</div>`;

function countUp(el, from, to) {
  if (calm.matches || from === to) return;
  const start = performance.now();
  const step = now => {
    const p = Math.min(1, Math.max(0, now - start) / 900);
    el.textContent = amount(p < 1 ? from + (to - from) * (1 - (1 - p) ** 3) : to);
    if (p < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

let petTimer;
function pet(el) {
  const glup = $('.cat', el);
  glup.classList.remove('jump');
  glup.getBoundingClientRect(); // so a second tap starts the hop again
  glup.classList.add('jump');
  clearTimeout(petTimer);
  petTimer = setTimeout(() => glup.classList.remove('jump'), 800);
  burst(el, 'heart', '#ff7fa5');
}

// After 20 seconds without a touch the scenery stops moving, to save battery while the app waits for the next reminder
let restTimer;
function wake() {
  root.classList.remove('rest');
  clearTimeout(restTimer);
  restTimer = setTimeout(() => root.classList.add('rest'), 20e3);
}
// Listening to touchstart also makes the :active styles work on iPhone
for (const type of ['touchstart', 'pointerdown', 'keydown', 'scroll']) document.addEventListener(type, wake, { passive: true });

let undoState = null;
let toastTimer;
function toast(text, undo = null) {
  undoState = undo;
  $('#toast').innerHTML = `<span>${esc(text)}</span>${undo ? '<button data-act="undo">Deshacer</button>' : ''}`;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  const hide = () => { if ($('#toast :focus-visible')) toastTimer = setTimeout(hide, 1000); else $('#toast').classList.remove('show'); }; // it waits while the keyboard is on 'Deshacer'
  toastTimer = setTimeout(hide, undo ? 6000 : 3500);
}

// One-field editor. Resolves to the text, or null if it was cancelled.
function ask({ title, label, ...attrs }) {
  const box = $('#editor');
  box.innerHTML = `<form method="dialog"><h2 id="editor-title">${title}</h2><label class="field">${label}
    <input ${Object.entries(attrs).map(([k, v]) => v === true ? k : `${k}="${esc(v)}"`).join(' ')}></label>
    <div class="actions"><button class="primary" value="ok">Guardar</button><button class="plain" value="" formnovalidate>Cancelar</button></div></form>`;
  box.returnValue = '';
  box.showModal();
  return new Promise(done => { box.onclose = () => done(box.returnValue === 'ok' ? box.querySelector('input').value.trim() : null); });
}

// Same as in gastos-tracker: share sheet on phones, download on computers or if sharing fails
function shareFile(file) {
  const download = () => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60e3); // the iPhone's download prompt reads it later
  };
  if (!matchMedia('(pointer: coarse)').matches || !navigator.canShare?.({ files: [file] })) return download();
  navigator.share({ files: [file] }).catch(err => { if (err.name !== 'AbortError') download(); });
}

// Saves right away and returns where to go next and what to say, so the glass can empty in between
function register(d, ml) {
  S.log.push({ t: Date.now(), id: d.id, name: d.name, ml, caf: Math.round(d.caf * ml / 100), goal: d.goal });
  const now = totals(), reached = d.goal && now.goal >= S.goal && S.celebrated !== today();
  if (reached) S.celebrated = today();
  save();
  justDrank = { ml, counts: d.goal };
  return { next: reached ? '#/cumplida' : '#/inicio', text: S.caf && d.caf && now.caf > S.caf ? `Pasaste tu límite de cafeína: ${now.caf} de ${S.caf} mg`
    : d.limit && now.byDrink[d.id] > d.limit ? `Pasaste tu límite de ${d.name}: ${amount(now.byDrink[d.id])} de ${amount(d.limit)}`
    : `${d.name}: ${amount(ml)} ♡` };
}

let shown = 0, justDrank = null; // what the home screen showed last, and the drink it still has to celebrate
const fullness = ml => Math.min(1, .25 + ml / 660); // how full the big glass looks

// ---------- Screens ----------

const top = (title, left = '', right = '') => `<header class="top"><span>${left}</span><h1 tabindex="-1">${title}</h1><span>${right}</span></header>`;
const link = (href, name, label) => `<a class="round" href="${href}" aria-label="${label}">${icon(name)}</a>`;
const meter = (value, max) => `<div class="meter ${value > max ? 'over' : ''}"><i style="width:${Math.min(100, value / max * 100)}%"></i></div>`;
const row = (href, art, title, sub = '', end = icon('next')) =>
  `<a class="row card" href="${href}">${art}<span class="grow"><b>${title}</b>${sub && `<small>${sub}</small>`}</span>${end}</a>`;

const screens = {
  inicio() {
    const now = totals(), pct = Math.floor(now.goal / S.goal * 100), level = Math.min(1, now.goal / S.goal), was = Math.min(1, shown / S.goal);
    const entries = S.log.filter(e => dayKey(e.t) === today()).reverse();
    return `<header class="hero">${sparkles}${link('#/ajustes', 'settings', 'Configuración')}
        <button class="pet" data-act="pet" aria-label="Acariciar a Glup">${cat({ mood: pct >= 100 ? 'joy' : pct < 25 ? 'thirsty' : 'calm', glass: true })}</button>${sea}</header>
      <h1 tabindex="-1">¡Hola${S.name && `, ${esc(S.name)}`}!</h1><p class="sub">${pct >= 100 ? '¡Ya cumpliste tu meta de hoy! ♡' : pct < 25 ? 'Glup tiene sed, ¿y tú?' : 'Vamos por tu agua de hoy ♡'}</p>
      <section class="card goal">
        <button class="goal-head" data-act="goal">${drink('gota', '#7cc4f5')}<span class="grow"><small>Tu meta diaria</small><b>${amount(S.goal)}</b></span>${icon('pencil')}<span class="hide">Cambiar meta</span></button>
        <div class="ring" role="progressbar" aria-label="Avance de hoy" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, pct)}" aria-valuetext="${amount(now.goal)} de ${amount(S.goal)}" style="--level:${level};--was:${was}">
          <svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="70" pathLength="100" stroke-dasharray="75 100"/>
            ${level ? `<circle class="fill" cx="80" cy="80" r="70" pathLength="100" stroke-dasharray="${level * 75} 100" style="--from:${was * 75}"/>` : ''}</svg>
          <div>${drink('gota', '#7cc4f5', true)}<b>${amount(now.goal)}</b><span>${pct}%</span></div>
        </div>
        <a class="primary" href="#/agregar/agua">${icon('plus')} Registrar bebida</a>
        <a class="next" href="#/recordatorio">${icon('bell')} ${S.on ? `Próximo aviso: ${clock(nextSlot(new Date(), S.remind))}` : 'Recordatorios apagados'}</a>
      </section>
      ${entries.length ? `<h2>Hoy</h2><ul class="card list">${entries.map(e => `<li style="--row:e${e.t}">${drinkIcon(findDrink(e.id) ?? { shape: 'vaso', color: '#b9b2d6' })}
        <span class="grow"><b>${esc(e.name)}</b><small>${clock(e.t)}</small></span>${amount(e.ml)}
        <button class="round" data-act="remove" data-t="${e.t}" aria-label="Borrar ${esc(e.name)}, ${amount(e.ml)}">${icon('trash')}</button></li>`).join('')}</ul>` : ''}`;
  },

  agregar(id) {
    const d = findDrink(id) ?? S.drinks[0], drunk = totals().byDrink[d.id] ?? 0;
    const sizes = S.unit === 'oz' ? [4, 8, 16] : [100, 250, 500];
    return `${top('Agregar bebida', link('#/inicio', 'close', 'Cerrar'), link('#/bebidas', 'cup', 'Mis bebidas'))}
      <div class="chips">${S.drinks.map(x => `<a href="#/agregar/${x.id}" data-act="swap" ${x === d ? 'aria-current="true"' : ''}>${drinkIcon(x)}${esc(x.name)}</a>`).join('')}</div>
      <div class="stage" style="--level:${fullness(toMl(sizes[1]))}">${sparkles}${drink(d.shape, d.color, true)}</div>
      <h2 class="center">${esc(d.name)}</h2>
      <p class="sub">${d.id === 'agua' ? 'Tu mejor aliada ♡' : limitText(d)}${drunk ? ` · Hoy: ${amount(drunk)}` : ''}</p>
      <form data-form="add" data-id="${d.id}">
        <div class="sizes" role="radiogroup" aria-label="Cantidad">${sizes.map((v, i) => `<label><input type="radio" name="size" value="${v}" ${i === 1 ? 'checked' : ''}><span>${v} ${S.unit}</span></label>`).join('')}</div>
        <label class="other card"><input name="other" type="number" inputmode="numeric" min="1" max="${toUnit(5000)}" placeholder="Otro monto" aria-label="Otro monto"><span>${S.unit}</span></label>
        <button class="primary">Registrar</button>
      </form>`;
  },

  bebidas: () => `${top('Mis bebidas', link('#/ajustes', 'back', 'Volver'))}
    <div class="stack">${S.drinks.map(d => row(`#/bebida/${d.id}`, drinkIcon(d), esc(d.name), limitText(d) + (d.goal ? ' · Cuenta para tu meta' : ''))).join('')}</div>
    <a class="soft" href="#/bebida/nueva">${icon('plus')} Agregar bebida personalizada</a>`,

  bebida(id) {
    const d = findDrink(id) ?? { id: '', name: '', shape: 'vaso', color: '#b79cf0', caf: 0, limit: null, goal: false };
    const own = !DRINKS.some(x => x.id === d.id); // the built-in ones can't be renamed or deleted
    return `${top(d.id ? esc(d.name) : 'Nueva bebida', link('#/bebidas', 'back', 'Volver'))}
      <div class="stage small">${drink(d.shape, d.color)}</div>
      <form class="card fields" data-form="drink" data-id="${d.id}">
        ${own ? `<label class="field">Nombre<input name="name" required maxlength="24" value="${esc(d.name)}"></label>
        <div class="two"><label class="field">Forma<select name="shape">${Object.entries(SHAPE_NAMES).map(([k, v]) => `<option value="${k}" ${k === d.shape ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="field">Color<input name="color" type="color" value="${d.color}"></label></div>` : ''}
        <label class="field">Límite al día (${S.unit})<input name="limit" type="number" inputmode="numeric" min="1" max="${toUnit(10000)}" placeholder="Sin límite" value="${d.limit ? toUnit(d.limit) : ''}"></label>
        <label class="field">Cafeína (mg por cada 100 ml)<input name="caf" type="number" inputmode="decimal" min="0" max="500" step="any" value="${d.caf}"></label>
        <label class="switch"><span class="grow">Cuenta para mi meta de agua</span><input name="goal" type="checkbox" role="switch" ${d.goal ? 'checked' : ''}></label>
        <button class="primary">Guardar</button>
        ${own && d.id ? `<button type="button" class="plain" data-act="removeDrink" data-id="${d.id}">Borrar bebida</button>` : ''}
      </form>`;
  },

  recordatorio() {
    const { every, start, end } = S.remind, preset = [60, 120, 180].includes(every);
    const option = (value, text, checked) => `<label class="option card"><input type="radio" name="every" value="${value}" ${checked ? 'checked' : ''}>${icon('clock')}<span class="grow">${text}</span><i>${icon('check')}</i></label>`;
    return `${top('Recordatorio', link('#/ajustes', 'back', 'Volver'))}
      <div class="stage small">${sparkles}${cat()}${sea}</div>
      <h2 class="center">¿Con qué frecuencia quieres tu recordatorio?</h2>
      <form data-form="remind">
        <div class="stack" role="radiogroup" aria-label="Frecuencia">${[60, 120, 180].map(m => option(m, everyText(m), m === every)).join('')}
          ${option('x', `Cada <input name="custom" type="number" inputmode="numeric" min="15" max="720" value="${preset ? 90 : every}" aria-label="Minutos"> minutos`, !preset)}</div>
        <div class="two"><label class="field">Desde<input name="start" type="time" required value="${start}"></label><label class="field">Hasta<input name="end" type="time" required value="${end}"></label></div>
        <button class="primary">Guardar</button>
      </form>
      <section class="card tip"><b>Para que suene con la app cerrada</b>
        <p>Sin internet, el teléfono solo deja que la app avise mientras está abierta. Agrega tus ${slots(S.remind).length} horarios al Calendario y sonarán siempre.</p>
        <button class="soft" data-act="calendar">${icon('calendar')} Agregar al Calendario</button>
        <small>Guárdalos en un calendario aparte, por ejemplo «Agua»: si cambias el horario, lo borras completo y los agregas de nuevo.</small></section>`;
  },

  estadisticas(view) {
    const now = today(), custom = view === 'x', first = S.log.length ? dayKey(S.log[0].t) : now;
    const from = custom ? (range.from > first ? range.from : first) : addDays(now, view === '30' ? -29 : -6);
    const s = stats(S.log, from, custom && range.to < now ? range.to : now, S.goal), caf = totals().caf;
    const tab = (id, text) => `<a href="#/estadisticas/${id}" data-act="swap" ${(view ?? '7') === id ? 'aria-current="true"' : ''}>${text}</a>`;
    return `${top('Estadísticas')}<div class="tabs">${tab('7', '7 días')}${tab('30', '30 días')}${tab('x', 'Personalizado')}</div>
      ${custom ? `<div class="two"><label class="field">Desde<input type="date" data-range="from" max="${now}" value="${range.from}"></label><label class="field">Hasta<input type="date" data-range="to" max="${now}" value="${range.to}"></label></div>` : ''}
      <h2>Tu progreso</h2>${s.days.length ? chart(s.days) : '<p class="card empty">No hay registros en esas fechas.</p>'}
      <div class="two"><div class="card stat">${drink('gota', '#7cc4f5')}<span><small>Promedio diario</small><b>${amount(s.average)}</b></span></div>
        <div class="card stat">${icon('goal')}<span><small>Meta cumplida</small><b>${s.met} / ${s.used} días</b></span></div></div>
      <a class="card row" href="#/metas">${drink('taza', '#8a5a3c')}<span class="grow"><b>Cafeína de hoy</b><small>${caf} mg${S.caf ? ` de ${S.caf} mg` : ' · Sin límite'}</small>${S.caf ? meter(caf, S.caf) : ''}</span></a>`;
  },

  metas() {
    const now = totals();
    return `${top('Metas', '', link('#/bebidas', 'plus', 'Agregar límite a una bebida'))}
      <button class="card row tint" data-act="goal">${drink('vaso', '#7cc4f5')}<span class="grow"><small>Tu meta de agua</small><b class="big">${amount(S.goal)} al día</b></span>${icon('pencil')}<span class="hide">Cambiar meta</span></button>
      <h2>Otras metas (opcional)</h2>
      <div class="stack"><button class="row card" data-act="caffeine">${drink('taza', '#8a5a3c')}<span class="grow"><b>Límite de cafeína</b><small>${S.caf ? `Hoy ${now.caf} de ${S.caf} mg` : 'Sin límite'}</small>${S.caf ? meter(now.caf, S.caf) : ''}</span>${icon('next')}</button>
        ${S.drinks.filter(d => d.limit).map(d => row(`#/bebida/${d.id}`, drinkIcon(d), `Límite de ${esc(d.name.toLowerCase())}`, `Hoy ${amount(now.byDrink[d.id] ?? 0)} de ${amount(d.limit)}</small>${meter(now.byDrink[d.id] ?? 0, d.limit)}<small>`)).join('')}</div>
      <div class="banner">${cat({ mood: 'wink', glass: true })}<b>¡Tú puedes!</b></div>`;
  },

  cumplida: () => `${confetti()}<div class="party">${sparkles}<h1 tabindex="-1">¡Meta cumplida!</h1><p class="sub">Hoy sí te cuidaste ♡</p>
    <button class="pet rays" data-act="pet" aria-label="Acariciar a Glup">${cat({ mood: 'joy', glass: true })}</button>
    <div class="card stat">${drink('gota', '#7cc4f5')}<span><b class="big">${amount(totals().goal)}</b><small>Tu meta: ${amount(S.goal)}</small></span></div>
    <a class="primary" href="#/inicio" data-act="swap">Continuar</a></div>`,

  ajustes: () => `${top('Configuración')}
    <button class="card row" data-act="name"><span class="avatar">${cat()}</span><span class="grow"><b>${esc(S.name) || 'Ponle tu nombre'}</b></span>${icon('next')}</button>
    <div class="card settings">
      <label class="switch">${icon('bell')}<span class="grow">Notificaciones</span><input type="checkbox" role="switch" data-toggle="on" ${S.on ? 'checked' : ''}></label>
      <a href="#/recordatorio">${icon('clock')}<span class="grow">Recordatorio</span><small>${everyText(S.remind.every)}</small>${icon('next')}</a>
      <button data-act="unit">${icon('ruler')}<span class="grow">Unidades</span><small>${S.unit === 'ml' ? 'ml (mililitros)' : 'oz (onzas)'}</small>${icon('next')}</button>
      <a href="#/temas">${icon('palette')}<span class="grow">Tema</span><small>${THEMES[S.theme].name}</small>${icon('next')}</a>
      <a href="#/bebidas">${icon('cup')}<span class="grow">Bebidas y límites</span>${icon('next')}</a>
      <button data-act="export">${icon('download')}<span class="grow">Exportar datos</span>${icon('next')}</button>
      <a href="#/acerca">${icon('info')}<span class="grow">Acerca de la app</span>${icon('next')}</a>
    </div>`,

  temas: () => `${top('Temas', link('#/ajustes', 'back', 'Volver'))}
    <div class="themes">${Object.entries(THEMES).map(([id, t]) => `<button data-act="theme" data-id="${id}" aria-pressed="${id === S.theme}" aria-label="${t.name}" style="background:${t.hero};--collar:color-mix(in srgb, ${ACCENTS[t.accent]} ${t.dark ? 50 : 100}%, #fff)">${cat({ mood: id === S.theme ? 'joy' : 'calm' })}<i>${icon('check')}</i></button>`).join('')}</div>
    <h2>Color de acento</h2>
    <div class="accents">${Object.entries(ACCENTS).map(([id, c]) => `<button data-act="accent" data-id="${id}" aria-pressed="${id === S.accent}" aria-label="${id}" style="--c:${c}">${icon('check')}</button>`).join('')}</div>`,

  acerca: () => `${top('Acerca de la app', link('#/ajustes', 'back', 'Volver'))}
    <div class="stage small">${sparkles}${cat({ mood: 'joy' })}${sea}</div>
    <section class="card tip"><b>Glup</b><p>Para instalarla en iPhone: Compartir → Agregar a inicio. Ahí también se activan las notificaciones.</p><p>Funciona sin internet. Tus datos se guardan solo en este dispositivo: si borras los datos del navegador, se pierden.</p>
      <p>La cafeína es un aproximado por bebida y lo puedes ajustar. La meta y los límites los decides tú; no son consejo médico.</p></section>`,
};

let range = { from: addDays(today(), -13), to: today() };

function chart(days) {
  const max = Math.max(S.goal, ...days.map(d => d.ml));
  const steps = S.unit === 'oz' ? [16, 32, 64, 128].map(v => v * OZ) : [500, 1000, 2000, 5000];
  const step = steps.find(s => max / s <= 4) ?? max / 4, count = Math.ceil(max / step), end = step * count;
  const name = d => days.length <= 7 ? parseDay(d.key).toLocaleDateString('es-MX', { weekday: 'short' }) : parseDay(d.key).getDate();
  return `<div class="card"><div class="chart"><div class="plot" style="min-width:${days.length * 9 + 44}px">
      ${Array.from({ length: count + 1 }, (_, i) => `<span class="tick" style="bottom:${i / count * 100}%">${i ? amount(step * i) : 0}</span>`).join('')}
      <span class="target" style="bottom:${S.goal / end * 100}%"></span>
      <div class="bars">${days.map((d, i) => `<button class="bar" style="--at:${i / days.length}" data-act="bar" ${i === days.length - 1 ? 'aria-current="true"' : ''} aria-label="${shortDate(d.key)}: ${amount(d.ml)}">
        <i style="height:${d.ml / end * 100}%"></i>
        <span class="bubble" style="translate:-${days.length > 1 ? i / (days.length - 1) * 100 : 50}% 0"><b>${amount(d.ml)}</b> ${shortDate(d.key)}</span>
        ${(days.length - 1 - i) % Math.ceil(days.length / 7) ? '' : `<small>${name(d)}</small>`}</button>`).join('')}</div></div></div>
    <p class="key"><i></i> Meta: ${amount(S.goal)}</p>
    <details><summary>Ver tabla</summary><table><tr><th>Día</th><th>Agua</th></tr>${days.map(d => `<tr><td>${shortDate(d.key)}</td><td>${amount(d.ml)}</td></tr>`).join('')}</table></details></div>`;
}

// ---------- Render ----------

const TABS = { inicio: ['home', 'Inicio'], estadisticas: ['bars', 'Estadísticas'], metas: ['goal', 'Metas'], ajustes: ['settings', 'Ajustes'] };
const ORDER = [...Object.keys(TABS), 'recordatorio', 'temas', 'acerca', 'agregar', 'bebidas', 'bebida', 'cumplida']; // left to right: tells which way the page slides
let staleAt = 0, drawnAt = 0; // when the screen stops being true (midnight or the next reminder), and when it was drawn

// The second tap of a double tap must not press what has just appeared under the finger
let tap = { t: 0 };
document.addEventListener('click', e => {
  if (!e.isTrusted) return;
  const again = e.timeStamp - tap.t < 400 && drawnAt > tap.t && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 24;
  tap = { t: e.timeStamp, x: e.clientX, y: e.clientY };
  if (again) { e.preventDefault(); e.stopPropagation(); }
}, true);

// What each screen does once it is on the page
const arrive = {
  inicio() {
    const now = totals().goal, ring = $('.ring'), glup = $('.hero .cat');
    countUp($('b', ring), shown, now);
    shown = now;
    if (justDrank && !calm.matches) {
      glup.classList.add('sip');
      setTimeout(() => glup.classList.remove('sip'), 1400);
      if (justDrank.counts) {
        ring.insertAdjacentHTML('beforeend', `<em class="plus" aria-hidden="true">+${amount(justDrank.ml)}</em>`);
        burst(ring, 'drop', '#5db4f2');
      }
    }
    justDrank = null;
  },
  cumplida() {
    countUp($('.party .big'), 0, totals().goal);
    pet($('.pet'));
  },
  estadisticas() { $('.chart')?.scrollTo(9999, 0); }, // a long chart starts at today
};

function route() {
  const [, name, arg] = location.hash.split('/');
  return [Object.hasOwn(screens, name) && (name !== 'cumplida' || totals().goal >= S.goal) ? name : 'inicio', arg]; // the party is over the next day
}

function render(entering = false) {
  const [screen, arg] = route(), theme = THEMES[S.theme];
  root.classList.toggle('enter', entering); // the cards come in one by one, only when the screen changes
  root.classList.toggle('dark', !!theme.dark);
  for (const [k, v] of Object.entries({ '--bg': theme.bg, '--hero': theme.hero, '--base': ACCENTS[S.accent] })) root.style.setProperty(k, v);
  $('meta[name=theme-color]').content = screen === 'inicio' ? theme.hero : theme.bg;
  $('#app').className = screen;
  $('#app').innerHTML = screens[screen](arg);
  $('#nav').hidden = !TABS[screen];
  $('#nav').innerHTML = Object.entries(TABS).map(([id, [i, text]]) => `<a href="#/${id}" ${id === screen ? 'aria-current="page"' : ''}>${icon(i)}${text}</a>`).join('');
  drawnAt = performance.now();
  staleAt = Math.min(parseDay(addDays(today(), 1)), nextSlot(new Date(), S.remind));
  wake();
  arrive[screen]?.();
}

// Draws the same screen again and gives the focus back to the same control, or to the title if it is gone
function redraw() {
  const controls = () => [...$('#app').querySelectorAll('a, button, input, select, summary')], at = controls().indexOf(document.activeElement);
  render();
  (controls()[at] ?? $('h1')).focus({ preventScroll: true });
}

let swiped = false; // going back with a swipe: the phone has already slid the page
addEventListener('popstate', e => { swiped = !!e.hasUAVisualTransition; });
addEventListener('hashchange', () => {
  const from = ORDER.indexOf($('#app').className), to = ORDER.indexOf(route()[0]);
  const update = entering => {
    const typed = $('.agregar [name=other]')?.value, size = $('.agregar [name=size]:checked')?.value; // another drink keeps the amount
    render(entering);
    const other = $('.agregar [name=other]');
    if (other && typed) { other.value = typed; other.dispatchEvent(new Event('input', { bubbles: true })); } else if (other && size) $(`[name=size][value="${size}"]`).click();
    scrollTo(0, 0);
    $(to === from ? 'main [aria-current]' : 'h1')?.focus({ preventScroll: true });
    $('.chips [aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  };
  if (swiped) return update(false);
  paint(to === from ? 'edit' : to > from ? 'next' : 'back', () => update(to !== from));
});
addEventListener('storage', e => { if (e.key === KEY) { S = load(); if (!$('main form')) render(); } }); // changed in another tab

// ---------- Actions ----------

// Deletes at once and offers to undo it
function change(text, list, gone) {
  const at = S[list].indexOf(gone);
  if (at < 0) return;
  S[list].splice(at, 1);
  save();
  toast(text, () => S[list].splice(at, 0, gone)); // only this one: whatever changed in the meantime stays
}

const actions = {
  pet,
  swap: (el, e) => { e.preventDefault(); go(el.getAttribute('href')); }, // tabs don't pile up in the back button
  bar: el => { $('.bar[aria-current]').removeAttribute('aria-current'); el.setAttribute('aria-current', 'true'); },
  remove(el) {
    change('Registro borrado', 'log', S.log.find(e => e.t === +el.dataset.t));
    if (totals().goal < S.goal) S.celebrated = ''; // so reaching it again is celebrated
    save();
    paint('edit', () => { render(); $('#toast button')?.focus({ preventScroll: true }); });
  },
  removeDrink: el => { change('Bebida borrada', 'drinks', findDrink(el.dataset.id)); go('#/bebidas'); },
  undo() { undoState?.(); undoState = null; save(); $('#toast').classList.remove('show'); paint('edit'); },
  async goal() {
    const v = await ask({ title: 'Tu meta diaria', label: `Cantidad (${S.unit})`, type: 'number', inputmode: 'numeric', required: true, min: toUnit(250), max: toUnit(10000), value: toUnit(S.goal) });
    if (v !== null) { S.goal = Math.floor(toMl(v)); save(); paint('edit'); }
  },
  async caffeine() {
    const v = await ask({ title: 'Límite de cafeína', label: 'mg al día (vacío = sin límite)', type: 'number', inputmode: 'numeric', min: 1, max: 1000, value: S.caf ?? '' });
    if (v !== null) { S.caf = v ? +v : null; save(); paint('edit'); }
  },
  async name() {
    const v = await ask({ title: '¿Cómo te llamas?', label: 'Nombre', maxlength: 20, autocomplete: 'given-name', value: S.name });
    if (v !== null) { S.name = v; save(); paint('edit'); }
  },
  unit() { S.unit = S.unit === 'ml' ? 'oz' : 'ml'; save(); paint('edit'); },
  theme(el) { S.theme = el.dataset.id; S.accent = THEMES[S.theme].accent; save(); reveal(el); },
  accent(el) { S.accent = el.dataset.id; save(); reveal(el); },
  export() { shareFile(new File([toCSV(S.log)], `glup-${today()}.csv`, { type: 'text/csv' })); },
  calendar() { shareFile(new File([calendar(S.remind)], 'recordatorios-agua.ics', { type: 'text/calendar' })); },
  drinkNow() { $('#reminder').close(); location.hash = '#/agregar/agua'; },
  skip() { $('#reminder').close(); check(); },
};

// The new colors open in a circle from the button that was tapped
function reveal(el) {
  const r = el.getBoundingClientRect();
  root.style.setProperty('--cx', `${r.left + r.width / 2}px`);
  root.style.setProperty('--cy', `${r.top + r.height / 2}px`);
  paint('reveal');
}

const forms = {
  async add(form, data) {
    if (form.inert) return; // a second tap while the glass empties
    form.inert = true;
    const { next, text } = register(findDrink(form.dataset.id), toMl(+(data.get('other') || data.get('size'))));
    $('.stage').style.setProperty('--level', 0);
    await pause(600);
    go(next);
    toast(text);
  },
  drink(form, data) {
    const old = findDrink(form.dataset.id), d = old ?? { id: `propia-${Date.now()}` };
    if (data.has('name')) Object.assign(d, { name: data.get('name').trim() || 'Mi bebida', shape: data.get('shape'), color: data.get('color') });
    Object.assign(d, { limit: data.get('limit') ? Math.ceil(toMl(data.get('limit'))) : null, caf: +data.get('caf'), goal: data.has('goal') });
    if (!old) S.drinks.push(d);
    save();
    go('#/bebidas');
    toast(`${d.name}: guardado`);
  },
  async remind(form, data) {
    if (data.get('end') <= data.get('start')) {
      form.end.setCustomValidity('Tiene que ser después de la hora de inicio');
      return form.reportValidity();
    }
    S.remind = { every: data.get('every') === 'x' ? Math.max(15, data.get('custom')) : +data.get('every'), start: data.get('start'), end: data.get('end') };
    await turnOn();
    paint('edit');
  },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el) actions[el.dataset.act](el, e);
});
document.addEventListener('submit', e => {
  if (!e.target.dataset.form) return;
  e.preventDefault();
  forms[e.target.dataset.form](e.target, new FormData(e.target));
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.name === 'other') for (const r of document.getElementsByName('size')) r.checked = !el.value && r.defaultChecked;
  if (el.name === 'size') el.form.other.value = '';
  if (el.name === 'other' || el.name === 'size') $('.stage').style.setProperty('--level', fullness(toMl(+(el.value || $('[name=size]:checked').value))));
  if (el.name === 'start' || el.name === 'end') el.form.end.setCustomValidity('');
});
for (const type of ['click', 'input']) document.addEventListener(type, e => { if (e.target.name === 'custom') e.target.form.every.value = 'x'; }); // not on focus: Tab goes through it too
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.range && el.value) {
    range[el.dataset.range] = el.value;
    // Only what is below the dates is drawn again: replacing the field in use would drop the focus and close the phone's calendar
    const dates = el.closest('.two'), page = document.createElement('div');
    page.innerHTML = screens.estadisticas('x');
    const fresh = [...page.children];
    while (dates.nextSibling) dates.nextSibling.remove();
    dates.after(...fresh.slice(fresh.indexOf($('.two', page)) + 1));
    arrive.estadisticas();
  }
  if (el.dataset.toggle) {
    if (el.checked) await turnOn(); else { S.on = false; save(); }
  }
});

document.addEventListener('pointerdown', e => {
  const el = e.target.closest('.primary, .soft, .row, .tabs a, .chips a, nav a, .sizes span, .option, .settings > *');
  if (!el || calm.matches) return;
  const r = el.getBoundingClientRect(), ripple = document.createElement('s');
  ripple.className = 'ripple';
  ripple.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px`;
  el.append(ripple);
  setTimeout(() => ripple.remove(), 600);
});

// ---------- Reminders ----------

async function turnOn() {
  S.on = true;
  S.seen = Date.now();
  save();
  const allowed = 'Notification' in window && await Notification.requestPermission() === 'granted';
  toast(allowed ? `Listo: ${everyText(S.remind.every).toLowerCase()}` : 'Guardado. Sin permiso de notificaciones, solo te aviso dentro de la app');
}

async function notify() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const worker = await navigator.serviceWorker.ready;
  worker.showNotification('¡Hora de tomar agua!', { body: `Llevas ${amount(totals().goal)} de ${amount(S.goal)}`, icon: 'icon.png', tag: 'glup', renotify: true });
}

function check() {
  const screen = $('#app').className;
  if (!$('dialog[open]') && Date.now() >= staleAt && (TABS[screen] || route()[0] !== screen)) render();
  if (!S.on || $('#editor').open) return;
  const slot = lastSlot(new Date(), S.remind);
  if (!slot || slot <= S.seen) return;
  S.seen = slot;
  save();
  if (S.log.some(e => e.t >= slot) || totals().goal >= S.goal) return; // already drank, or done for today
  if (document.hidden) notify();
  if ($('#reminder').open) return;
  $('#reminder').innerHTML = `${cat()}<div class="sheet">${paws}<h2 id="reminder-title">¡Hora de tomar agua!</h2><p class="sub">Un vasito y sigues con lo tuyo ♡</p>
    <div class="stage">${sparkles}${drink('vaso', '#7cc4f5', true)}</div>
    <button class="primary" data-act="drinkNow">Registrar</button><button class="plain" data-act="skip">Omitir</button></div>`;
  $('#reminder').showModal();
  wake();
}

setInterval(check, 15e3);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  wake();
  check();
});

// ---------- Start ----------

navigator.storage?.persist?.(); // ask the browser not to evict the data
navigator.serviceWorker?.register('sw.js');
render(true);
if (firstRun) actions.name().then(() => { save(); location.hash = '#/recordatorio'; });
else check();
