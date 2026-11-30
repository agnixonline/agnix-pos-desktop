// Runs before the POS page. Gives the page a small, safe bridge to the desktop app.
'use strict';
const { contextBridge, ipcRenderer, webFrame } = require('electron');

contextBridge.exposeInMainWorld('agnixDesktop', {
  isDesktop: true,
  print: () => ipcRenderer.invoke('agnix:print'),
  retry: () => ipcRenderer.invoke('agnix:retry'),
  info: () => ipcRenderer.invoke('agnix:info'),
});

// The POS prints receipts with window.print(). In the desktop app that goes
// straight to the chosen receipt printer, without the print window.
webFrame.executeJavaScript(
  "window.print = function () { return window.agnixDesktop.print(); };"
);
