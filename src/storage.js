// Reading, validating and writing the board file. No Electron in here, so it can be tested with plain Node.
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const FILE = 'kan-do.json';
const HEX = /^#[0-9a-f]{6}$/i;
const GREY = '#8a8f98';

const fileIn = folder => path.join(folder, FILE);

const newBoard = () => ({
  version: 1,
  lanes: ['To do', 'In progress', 'Done'].map(name => ({ id: randomUUID(), name, color: null, done: name === 'Done', cards: [] })),
  labels: [],
});

// A date as ISO text, or null if it isn't one the app can show.
const date = v => {
  const t = typeof v === 'string' ? Date.parse(v) : NaN;
  return t >= Date.UTC(1900, 0, 1) && t < Date.UTC(3000, 0, 3) ? new Date(t).toISOString() : null;
};

// Returns a well-formed copy of the board, or throws if it isn't one.
function clean(d) {
  if (!d || !Array.isArray(d.lanes) || !Array.isArray(d.labels)) throw new Error('not a kan-do board');
  const seen = new Set();
  const unique = v => {
    let id = String(v || randomUUID());
    while (seen.has(id)) id = randomUUID();
    seen.add(id);
    return id;
  };
  const labels = d.labels.map(l => ({ id: String(l.id), name: String(l.name), color: HEX.test(l.color) ? l.color : GREY }));
  const known = new Set(labels.map(l => l.id));
  return {
    version: 1,
    lanes: d.lanes.map(l => ({
      id: unique(l.id),
      name: String(l.name),
      color: HEX.test(l.color) ? l.color : null,
      done: l.done === true,
      cards: (l.cards || []).map(c => ({
        id: unique(c.id),
        title: String(c.title),
        notes: String(c.notes || ''),
        pri: Math.min(4, Math.max(0, c.pri | 0)),
        labels: (c.labels || []).map(String).filter(id => known.has(id)),
        due: date(c.due),
        // When the deadline was set, which is where its bar starts
        dueSet: date(c.due) && (date(c.dueSet) || new Date().toISOString()),
      })),
    })),
    labels,
  };
}

// The board in a folder, or null if the folder has no board file yet. Throws if the file is unreadable or damaged.
function readBoard(folder) {
  let text;
  try {
    text = fs.readFileSync(fileIn(folder), 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
  return clean(JSON.parse(text.replace(/^\uFEFF/, '')));
}

// Write beside the real file and swap it in, so a crash mid-write can't leave half a board.
function writeBoard(folder, board) {
  const temp = fileIn(folder) + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(clean(board), null, 2));
  fs.renameSync(temp, fileIn(folder));
}

module.exports = { FILE, fileIn, newBoard, clean, readBoard, writeBoard };
