// Agnix POS Desktop — a window around https://pos.agnixglobal.com/app
// Adds what a browser tab can't do well: silent receipt printing to the shop's
// thermal printer, its own icon and window, start-with-computer, and links
// (WhatsApp receipts, Paystack) opening in the real browser.
'use strict';
const { app, BrowserWindow, Menu, ipcMain, shell, dialog, session } = require('electron');
const path = require('path');
const Store = require('electron-store');

const ORIGIN = 'https://pos.agnixglobal.com';
const APP_URL = (!require('electron').app.isPackaged && process.env.AGNIX_URL) || ORIGIN + '/app';
const PARTITION = 'persist:agnixpos';
const store = new Store({
  defaults: { printer: '', bounds: { width: 1280, height: 800 }, maximized: true, zoom: 0, fullscreen: false },
});

let win = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  });
}

function isOurs(url) {
  try { return new URL(url).origin === ORIGIN; } catch { return false; }
}

function createWindow() {
  const b = store.get('bounds');
  win = new BrowserWindow({
    ...b,
    minWidth: 960,
    minHeight: 620,
    show: false,
    title: 'Agnix POS',
    backgroundColor: '#111827',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      partition: PARTITION,
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      spellcheck: false,
    },
  });
  if (store.get('maximized')) win.maximize();
  if (store.get('fullscreen')) win.setFullScreen(true);

  const wc = win.webContents;
  wc.setUserAgent(wc.getUserAgent() + ' AgnixPOSDesktop/' + app.getVersion());

  win.once('ready-to-show', () => win.show());
  wc.on('did-finish-load', () => wc.setZoomLevel(store.get('zoom')));

  // Links to anything that isn't the POS (wa.me receipts, Paystack, YouTube) open in the normal browser.
  wc.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  wc.on('will-navigate', (e, url) => {
    if (url.startsWith('file:')) return;
    if (!isOurs(url)) { e.preventDefault(); shell.openExternal(url); }
  });

  // No connection and nothing cached yet (first ever start): show a friendly page with a retry button.
  wc.on('did-fail-load', (_e, code, _desc, url, isMain) => {
    if (!isMain || code === -3 /* aborted */) return;
    if (url && url.startsWith('file:')) return;
    win.loadFile(path.join(__dirname, 'offline.html'));
  });

  const save = () => {
    if (!win || win.isDestroyed()) return;
    store.set('maximized', win.isMaximized());
    store.set('fullscreen', win.isFullScreen());
    if (!win.isMaximized() && !win.isFullScreen()) store.set('bounds', win.getBounds());
  };
  win.on('resize', save);
  win.on('move', save);
  win.on('close', save);
  win.on('closed', () => { win = null; });

  win.loadURL(APP_URL);
  buildMenu();
}

// ---------- printing ----------
function printContents(wc, { silent }) {
  return new Promise((resolve) => {
    const printer = store.get('printer');
    wc.print(
      {
        silent: silent && !!printer,
        deviceName: printer || undefined,
        printBackground: true,
        margins: { marginType: 'none' },
      },
      (ok, reason) => resolve({ ok, reason })
    );
  });
}

ipcMain.handle('agnix:print', async (e) => {
  const res = await printContents(e.sender, { silent: true });
  if (!res.ok && res.reason && res.reason !== 'cancelled') {
    dialog.showMessageBox(win, {
      type: 'warning',
      title: 'Printing failed',
      message: 'The receipt could not be printed.',
      detail: `${res.reason}\n\nCheck that the printer is on and connected, or choose another printer in the Printer menu.`,
    });
  }
  return res;
});
ipcMain.handle('agnix:retry', () => { if (win) win.loadURL(APP_URL); });
ipcMain.handle('agnix:info', () => ({ version: app.getVersion(), printer: store.get('printer') }));

async function printTest() {
  const w = new BrowserWindow({ show: false, webPreferences: { partition: PARTITION } });
  const now = new Date().toLocaleString('en-GB');
  const html = `<!doctype html><meta charset="utf-8"><style>
    @page{margin:0} body{font:13px/1.35 monospace;width:72mm;margin:0 auto;padding:4mm 0;text-align:center}
    hr{border:0;border-top:1px dashed #000}</style>
    <b style="font-size:16px">Agnix POS</b><br>Test receipt<hr>
    Printer: ${store.get('printer') || 'default'}<br>${now}<hr>If you can read this, receipts will print here.<br><br>`;
  await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  const res = await printContents(w.webContents, { silent: true });
  w.close();
  if (!res.ok && res.reason !== 'cancelled') dialog.showErrorBox('Test print failed', String(res.reason || 'Unknown error'));
}

// ---------- menu ----------
async function buildMenu() {
  let printers = [];
  try { printers = win ? await win.webContents.getPrintersAsync() : []; } catch { printers = []; }
  const current = store.get('printer');
  const loginItem = app.getLoginItemSettings().openAtLogin;

  const printerItems = [
    {
      label: 'Show the print window every time',
      type: 'checkbox',
      checked: !current,
      click: () => { store.set('printer', ''); buildMenu(); },
    },
    { type: 'separator' },
    ...printers.map((p) => ({
      label: p.displayName || p.name,
      type: 'checkbox',
      checked: current === p.name,
      click: () => { store.set('printer', p.name); buildMenu(); },
    })),
    ...(printers.length ? [] : [{ label: 'No printers found', enabled: false }]),
    { type: 'separator' },
    { label: 'Print a test receipt', click: printTest },
    { label: 'Refresh printer list', click: () => buildMenu() },
  ];

  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'Agnix POS',
      submenu: [
        { label: 'Reload', accelerator: 'F5', click: () => win && win.loadURL(APP_URL) },
        { label: 'Back to the till', accelerator: 'CmdOrCtrl+Shift+H', click: () => win && win.loadURL(APP_URL + '#/sell') },
        { type: 'separator' },
        {
          label: 'Open Agnix POS when the computer starts',
          type: 'checkbox',
          checked: loginItem,
          click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked }),
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit', label: 'Exit' },
      ],
    },
    { label: 'Printer', submenu: printerItems },
    {
      label: 'View',
      submenu: [
        { label: 'Full screen', accelerator: 'F11', click: () => win && win.setFullScreen(!win.isFullScreen()) },
        { type: 'separator' },
        { label: 'Bigger', accelerator: 'CmdOrCtrl+=', click: () => zoom(+0.5) },
        { label: 'Smaller', accelerator: 'CmdOrCtrl+-', click: () => zoom(-0.5) },
        { label: 'Normal size', accelerator: 'CmdOrCtrl+0', click: () => zoom(null) },
        ...(app.isPackaged ? [] : [{ type: 'separator' }, { role: 'toggleDevTools' }]),
      ],
    },
    { role: 'editMenu' },
    {
      label: 'Help',
      submenu: [
        { label: 'Video guides', click: () => shell.openExternal(ORIGIN + '/blog/how-to-use-agnix-pos/') },
        { label: 'Chat with us on WhatsApp', click: () => shell.openExternal('https://wa.me/2348105821830?text=' + encodeURIComponent('Hello, I need help with Agnix POS (desktop app).')) },
        { label: 'Agnix POS website', click: () => shell.openExternal(ORIGIN) },
        { type: 'separator' },
        {
          label: 'About',
          click: () => dialog.showMessageBox(win, {
            title: 'About Agnix POS',
            message: `Agnix POS ${app.getVersion()}`,
            detail: 'The shop till that keeps selling when the light and network go off.\nMade by Agnix Global Ltd.',
          }),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function zoom(step) {
  if (!win) return;
  const z = step === null ? 0 : Math.max(-3, Math.min(3, win.webContents.getZoomLevel() + step));
  win.webContents.setZoomLevel(z);
  store.set('zoom', z);
}

app.whenReady().then(() => {
  // Only the POS may ask for permissions (e.g. camera for barcode scanning later); everything else is refused.
  session.fromPartition(PARTITION).setPermissionRequestHandler((wc, perm, cb, details) => {
    cb(isOurs(details.requestingUrl || wc.getURL()) && ['clipboard-sanitized-write', 'media', 'notifications'].includes(perm));
  });
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
