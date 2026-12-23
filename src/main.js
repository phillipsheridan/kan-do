const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { FILE, fileIn, newBoard, readBoard, writeBoard } = require('./storage');

let win;
let folder = null; // where the open board lives; null until one has been opened

// The chosen folder is remembered here, separately from the board itself.
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const remembered = () => {
  try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')).folder || null; } catch { return null; }
};
// Home rather than Documents, which OneDrive often syncs to the cloud.
const suggested = () => remembered() || path.join(app.getPath('home'), 'kan-do');

const problem = (dir, e) =>
  e instanceof SyntaxError || e.message === 'not a kan-do board'
    ? `${fileIn(dir)} is damaged or isn't a kan-do board. It has been left untouched.`
    : `Couldn't use ${dir}: ${e.message}`;

// Open the board in dir, or start one there from `seed`. Only switches folder once everything has worked.
function open(dir, seed) {
  try {
    let board = readBoard(dir);
    const existed = !!board;
    if (!board) {
      fs.mkdirSync(dir, { recursive: true });
      writeBoard(dir, seed || newBoard());
      board = readBoard(dir);
    }
    fs.writeFileSync(settingsFile(), JSON.stringify({ folder: dir }));
    folder = dir;
    return { board, folder, existed };
  } catch (e) {
    return { error: problem(dir, e), suggested: suggested() };
  }
}

ipcMain.handle('init', () => {
  const dir = remembered();
  if (!dir) return { suggested: suggested() };
  // Never quietly start a blank board where one is expected: the drive may just be unplugged.
  if (!fs.existsSync(fileIn(dir)))
    return { suggested: dir, error: `Your board wasn't found at ${fileIn(dir)}. Reconnect the drive if it's missing, or use a folder below to start a new board.` };
  return open(dir);
});
ipcMain.handle('use-suggested', () => open(suggested()));
ipcMain.handle('choose', async (_e, seed) => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Where should kan-do keep your to-do list?',
    buttonLabel: 'Use this folder',
    defaultPath: folder || app.getPath('home'),
    properties: ['openDirectory', 'createDirectory', 'promptToCreate'],
  });
  return r.canceled || !r.filePaths[0] ? null : open(r.filePaths[0], seed);
});
ipcMain.handle('save', (_e, board) => {
  try {
    if (!folder) throw new Error('no folder chosen');
    writeBoard(folder, board);
    return {};
  } catch (e) {
    return { error: `Couldn't save ${FILE}: ${e.message}` };
  }
});
ipcMain.handle('reveal', () => { if (folder) shell.showItemInFolder(fileIn(folder)); });

// Two windows would overwrite each other's changes, so a second launch just focuses the first.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    // Mac shortcuts such as Cmd+C, Cmd+V and Cmd+Q only work if they are in the menu bar. Windows needs no menu.
    Menu.setApplicationMenu(process.platform === 'darwin'
      ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }])
      : null);
    win = new BrowserWindow({
      width: 1200, height: 800, minWidth: 420, minHeight: 400, title: 'kan-do',
      webPreferences: { preload: path.join(__dirname, 'preload.js') },
    });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', e => e.preventDefault());
    win.loadFile(path.join(__dirname, 'index.html'));
  });
}
