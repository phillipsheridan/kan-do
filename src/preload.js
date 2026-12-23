const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kando', {
  init: () => ipcRenderer.invoke('init'),
  useSuggested: () => ipcRenderer.invoke('use-suggested'),
  choose: board => ipcRenderer.invoke('choose', board),
  save: board => ipcRenderer.invoke('save', board),
  reveal: () => ipcRenderer.invoke('reveal'),
});
