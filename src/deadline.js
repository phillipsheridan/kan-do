// Deadline math: no page or Electron code in here, so it can be tested with plain Node.
const MIN = 6e4, HOUR = 36e5, DAY = 864e5;

// How far along a deadline is, and what color that makes it.
// Green for the first half, easing to yellow by three-quarters, and always red in the last day.
function barState(start, due, now) {
  const used = due > start ? Math.min(1, Math.max(0, (now - start) / (due - start))) : 1;
  if (due - now <= DAY) return { used, stage: 'red', color: '#e5484d' };
  const yellow = Math.min(1, Math.max(0, (used - 0.5) * 4));
  if (!yellow) return { used, stage: 'green', color: '#2fa866' };
  if (yellow === 1) return { used, stage: 'yellow', color: '#e8b800' };
  return { used, stage: 'turning', color: `color-mix(in oklab,#e8b800 ${Math.round(yellow * 100)}%,#2fa866)` };
}

function timeLeft(due, now) {
  const ms = Math.abs(due - now);
  if (ms < MIN) return 'Due now';
  const [n, unit] = ms < HOUR ? [ms / MIN, 'minute'] : ms < 2 * DAY ? [ms / HOUR, 'hour'] : [ms / DAY, 'day'];
  const text = `${Math.floor(n)} ${unit}${Math.floor(n) === 1 ? '' : 's'}`;
  return due < now ? `Overdue by ${text}` : `${text} left`;
}

// Timeline gridlines: the smallest step that keeps labels from touching. Steps follow the calendar, not
// a fixed number of milliseconds, so days stay lined up when the clocks change.
const STEPS = [
  ['h', 1, HOUR], ['h', 3, 3 * HOUR], ['h', 6, 6 * HOUR], ['h', 12, 12 * HOUR],
  ['d', 1, DAY], ['d', 2, 2 * DAY], ['w', 1, 7 * DAY], ['w', 2, 14 * DAY],
  ['m', 1, 30 * DAY], ['m', 3, 91 * DAY], ['y', 1, 365 * DAY], ['y', 5, 1826 * DAY], ['y', 25, 9131 * DAY], ['y', 100, 36524 * DAY],
];
function ticks(from, to, max) {
  const [unit, n] = STEPS.find(s => (to - from) / s[2] <= max) || STEPS[STEPS.length - 1];
  const d = new Date(from);
  if (unit === 'h') d.setHours(Math.floor(d.getHours() / n) * n, 0, 0, 0);
  else {
    d.setHours(0, 0, 0, 0);
    if (unit === 'w') d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    if (unit === 'm') d.setMonth(Math.floor(d.getMonth() / n) * n, 1);
    if (unit === 'y') d.setFullYear(Math.floor(d.getFullYear() / n) * n, 0, 1);
  }
  const out = [];
  while (+d < to) {
    if (+d >= from) out.push(+d);
    if (unit === 'h') d.setHours((Math.floor(d.getHours() / n) + 1) * n, 0, 0, 0);
    else if (unit === 'm') d.setMonth(d.getMonth() + n);
    else if (unit === 'y') d.setFullYear(d.getFullYear() + n);
    else d.setDate(d.getDate() + n * (unit === 'w' ? 7 : 1));
  }
  return { unit, at: out };
}

if (typeof module !== 'undefined') module.exports = { barState, timeLeft, ticks, MIN, HOUR, DAY };
