const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fileIn, newBoard, clean, readBoard, writeBoard } = require('../src/storage');

const temp = t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kan-do-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
};

test('a board survives a round trip and leaves no temp file', t => {
  const dir = temp(t), b = newBoard();
  b.labels.push({ id: 'x', name: 'Home', color: '#2f7de1' });
  b.lanes[0].color = '#12a06a';
  b.lanes[0].cards.push({ id: 'c', title: 'Tap', notes: 'washer', pri: 3, labels: ['x'], due: '2027-01-02T09:00:00.000Z', dueSet: '2026-12-23T09:00:00.000Z' });
  writeBoard(dir, b);
  assert.deepEqual(readBoard(dir), b);
  assert.deepEqual(fs.readdirSync(dir), ['kan-do.json']);
});

test('an empty folder has no board', t => assert.equal(readBoard(temp(t)), null));

test('a damaged file throws instead of being treated as empty', t => {
  const dir = temp(t);
  for (const bad of ['{oops', '{}', 'null']) {
    fs.writeFileSync(fileIn(dir), bad);
    assert.throws(() => readBoard(dir));
  }
});

test('clean repairs bad colors, priorities, unknown labels and duplicate ids', () => {
  const card = { id: 'a', title: 'T', pri: 99, labels: ['gone'] };
  const b = clean({ labels: [], lanes: [{ id: 'l', name: 'L', color: 'red;}', cards: [card, card] }] });
  assert.equal(b.lanes[0].color, null);
  assert.equal(b.lanes[0].cards[0].pri, 4);
  assert.deepEqual(b.lanes[0].cards[0].labels, []);
  assert.notEqual(b.lanes[0].cards[0].id, b.lanes[0].cards[1].id);
});

test('boards from before deadlines open unchanged, with no deadlines and no done lane', () => {
  const b = clean({ labels: [], lanes: [{ id: 'l', name: 'L', cards: [{ id: 'a', title: 'T' }] }] });
  assert.equal(b.lanes[0].done, false);
  assert.equal(b.lanes[0].cards[0].due, null);
  assert.equal(b.lanes[0].cards[0].dueSet, null);
});

test('bad dates are dropped, and a missing start is filled in', () => {
  const due = v => clean({ labels: [], lanes: [{ id: 'l', name: 'L', cards: [{ id: 'a', title: 'T', ...v }] }] }).lanes[0].cards[0];
  for (const bad of ['soon', 5, {}, '+099999-01-01T00:00:00Z']) assert.equal(due({ due: bad }).due, null);
  assert.ok(Date.parse(due({ due: '2027-01-01T00:00:00Z' }).dueSet));
});
