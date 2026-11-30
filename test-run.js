// Dev-only harness: start the real main.js, then screenshot and check the print hook.
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
require('./main.js');
const out = process.env.SHOT_DIR || '/tmp';
app.whenReady().then(() => setTimeout(async () => {
  const w = BrowserWindow.getAllWindows()[0];
  const wc = w.webContents;
  const info = await wc.executeJavaScript(`({url: location.href, desktop: !!window.agnixDesktop, printHook: String(window.print).includes('agnixDesktop'), online: navigator.onLine, title: document.title, text: document.body.innerText.slice(0,200)})`);
  console.log('INFO', JSON.stringify(info));
  fs.writeFileSync(out + '/desk1.png', (await wc.capturePage()).toPNG());
  const printers = await wc.getPrintersAsync(); console.log('PRINTERS', printers.length);
  app.exit(0);
}, Number(process.env.WAIT || 9000)));
