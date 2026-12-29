import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fmt, OZ, dayKey, addDays, dayTotals, stats, slots, lastSlot, nextSlot, calendar, toCSV } from '../logic.js';

const at = (day, h, m = 0) => new Date(2026, 11, day, h, m).getTime();
const water = (t, ml) => ({ t, id: 'agua', name: 'Agua', ml, caf: 0, goal: true });
const coffee = (t, ml) => ({ t, id: 'cafe', name: 'Café', ml, caf: ml * 0.4, goal: false });
const remind = { every: 120, start: '08:00', end: '22:00' };

test('fmt', () => {
  assert.deepEqual([0, 250, 1000, 1250, 2000].map(ml => fmt(ml, 'ml')), ['0 ml', '250 ml', '1.0 L', '1.25 L', '2.0 L']);
  assert.equal(fmt(Math.round(8 * OZ), 'oz'), '8 oz');
});

test('days are local and cross months and years', () => {
  assert.equal(dayKey(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-01-01', -1), '2026-12-31');
});

test('dayTotals: only drinks that count reach the goal', () => {
  const log = [water(at(27, 23, 59), 900), water(at(28, 0, 0), 250), coffee(at(28, 9), 200), water(at(28, 12), 500)];
  assert.deepEqual(dayTotals(log, '2026-12-28'), { goal: 750, caf: 80, byDrink: { agua: 750, cafe: 200 } });
});

test('stats ignores days before the first record', () => {
  const s = stats([water(at(26, 9), 2000), water(at(28, 9), 1000)], '2026-12-22', '2026-12-28', 2000);
  assert.equal(s.days.length, 7);
  assert.deepEqual([s.used, s.average, s.met], [3, 1000, 1]);
  assert.deepEqual(stats([], '2026-12-22', '2026-12-28', 2000).average, 0);
});

test('reminder times', () => {
  assert.deepEqual(slots(remind), [480, 600, 720, 840, 960, 1080, 1200, 1320]);
  assert.equal(lastSlot(new Date(2026, 11, 28, 7, 59), remind), null);
  assert.equal(lastSlot(new Date(2026, 11, 28, 10, 0), remind), at(28, 10));
  assert.equal(nextSlot(new Date(2026, 11, 28, 10, 0), remind), at(28, 12));
  assert.equal(nextSlot(new Date(2026, 11, 28, 22, 30), remind), at(29, 8));
});

test('calendar has one daily alarm per time', () => {
  const ics = calendar(remind, new Date(2026, 11, 28, 12));
  assert.equal(ics.match(/BEGIN:VALARM/g).length, 8);
  assert.equal(ics.match(/RRULE:FREQ=DAILY/g).length, 8);
  assert.match(ics, /DTSTART:20261228T080000\r\n/);
  assert.equal(new Set(ics.match(/UID:.+/g)).size, 8);
});

test('CSV quotes names with commas', () => {
  assert.match(toCSV([{ ...water(at(28, 9, 5), 250.4), name: 'Limón, "frío"' }]), /2026-12-28,09:05,"Limón, ""frío""",250,0$/);
});

// One missing file makes the offline install fail with no visible error
test('every offline file exists and is deployed', () => {
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const files = eval(read('sw.js').match(/FILES = (\[.*\])/)[1]).slice(1);
  const deployed = read('.github/workflows/pages.yml').match(/cp (.*) _site/)[1].split(' ');
  for (const f of files) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f);
  assert.deepEqual([...files, 'sw.js'].sort(), deployed.sort());
});
