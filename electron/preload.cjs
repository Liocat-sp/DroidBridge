const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('droidBridgeDesktop', {
  isDesktop: true,
  platform: process.platform,
  checkDevice: () => ipcRenderer.invoke('droidbridge:check-device'),
  listDir: (remotePath) => ipcRenderer.invoke('droidbridge:list-dir', remotePath),
  pullFile: (remotePath, localDestDir) =>
    ipcRenderer.invoke('droidbridge:pull-file', remotePath, localDestDir),
  pushFile: (localFilePath, remoteDestDir) =>
    ipcRenderer.invoke('droidbridge:push-file', localFilePath, remoteDestDir),
  chooseFolder: () => ipcRenderer.invoke('droidbridge:choose-folder'),
  revealInFinder: (targetPath) => ipcRenderer.invoke('droidbridge:reveal-in-finder', targetPath),
});
