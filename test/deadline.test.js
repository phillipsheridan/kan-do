process.env.TZ = 'America/New_York';
const test = require('node:test');
const assert = require('node:assert/strict');
const { barState, timeLeft, ticks, MIN, HOUR, DAY } = require('../src/deadline');

test('green, then yellow, then red in the last day', () => {
  const at = d => barState(0, 20 * DAY, d * DAY).stage;
  assert.deepEqual([0, 10, 12, 15, 18.9, 19, 20, 25].map(at), ['green', 'green', 'turning', 'yellow', 'yellow', 'red', 'red', 'red']);
});

test('a deadline under a day away is red straight away, and a past one is full', () => {
  assert.equal(barState(0, 5 * HOUR, 0).stage, 'red');
  assert.deepEqual(barState(10, 5, 10).used, 1);
});

test('time left reads naturally', () => {
  const cases = [[30, 'Due now'], [35 * 60, '35 minutes left'], [3600, '1 hour left'], [47 * 3600, '47 hours left'], [3.9 * 86400, '3 days left'], [-2 * 86400, 'Overdue by 2 days']];
  for (const [s, text] of cases) assert.equal(timeLeft(s * 1000, 0), text);
});

test('day lines stay on midnight when the clocks change', () => {
  for (const [a, b] of [['2026-03-05T10:00', '2026-03-12T10:00'], ['2026-10-29T10:00', '2026-11-05T10:00']]) {
    const { unit, at } = ticks(+new Date(a), +new Date(b), 10);
    assert.equal(unit, 'd');
    assert.equal(at.length, 7);
    for (const t of at) assert.equal(new Date(t).getHours(), 0);
  }
});

test('hour lines cross a clock change without repeating or stalling', () => {
  for (const day of ['2026-03-08T00:00', '2026-11-01T00:00']) {
    const { at } = ticks(+new Date(day), +new Date(day) + 12 * HOUR, 20);
    assert.ok(at.length >= 11 && at.every((t, i) => !i || t > at[i - 1]));
  }
});

test('any span gives a sensible number of lines', () => {
  for (const span of [6 * HOUR, 3 * DAY, 60 * DAY, 900 * DAY, 360000 * DAY]) {
    const n = ticks(Date.UTC(2026, 0, 1), Date.UTC(2026, 0, 1) + span, 15).at.length;
    assert.ok(n >= 1 && n <= 40, `${span / DAY} days gave ${n}`);
  }
});
