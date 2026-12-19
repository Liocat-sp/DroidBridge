const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

let staticServer = null;

function runAdb(args, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const adbPaths = ['/opt/homebrew/bin/adb', '/usr/local/bin/adb', 'adb'];
    const tryBin = (idx) => {
      if (idx >= adbPaths.length) {
        return reject(new Error('ADB not found. Install via: brew install android-platform-tools'));
      }
      execFile(adbPaths[idx], args, { timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => {
        if (err && err.code === 'ENOENT') {
          tryBin(idx + 1);
          return;
        }
        if (err) {
          reject(new Error((stderr || err.message || 'ADB command failed').trim()));
          return;
        }
        resolve(stdout);
      });
    };
    tryBin(0);
  });
}

function startStaticServer(distDir) {
  return new Promise((resolve, reject) => {
    const resolvedRoot = path.resolve(distDir);
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(reqUrl.pathname);
      if (pathname === '/') pathname = '/index.html';

      const targetPath = path.resolve(resolvedRoot, `.${pathname}`);
      if (!targetPath.startsWith(resolvedRoot + path.sep) && targetPath !== path.join(resolvedRoot, 'index.html')) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      const filePath = fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()
        ? targetPath
        : path.join(resolvedRoot, 'index.html');

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function registerIpcHandlers() {
  ipcMain.handle('droidbridge:check-device', async () => {
    try {
      const devicesOut = await runAdb(['devices', '-l']);
      const lines = devicesOut
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('List of devices'));
      const authorized = lines.find((l) => /\sdevice(\s|$)/.test(l));
      if (!authorized) {
        return { connected: false, devices: lines };
      }
      const serial = authorized.split(/\s+/)[0];
      const model = (await runAdb(['-s', serial, 'shell', 'getprop', 'ro.product.model'])).trim();
      const manufacturer = (await runAdb(['-s', serial, 'shell', 'getprop', 'ro.product.manufacturer'])).trim();
      const androidVersion = (await runAdb(['-s', serial, 'shell', 'getprop', 'ro.build.version.release'])).trim();
      return {
        connected: true,
        serial,
        model: model || 'Android Device',
        manufacturer: manufacturer || 'Android',
        androidVersion: androidVersion ? `Android ${androidVersion}` : 'Android',
      };
    } catch (error) {
      return { connected: false, error: error.message };
    }
  });

  ipcMain.handle('droidbridge:list-dir', async (_event, remotePath) => {
    if (typeof remotePath !== 'string' || !remotePath.startsWith('/')) {
      return { ok: false, error: 'Invalid remote path' };
    }
    try {
      const out = await runAdb(['shell', 'ls', '-la', remotePath]);
      return { ok: true, output: out };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  });

  ipcMain.handle('droidbridge:pull-file', async (_event, remotePath, localDestDir) => {
    if (typeof remotePath !== 'string' || !remotePath.startsWith('/')) {
      return { ok: false, error: 'Invalid remote path' };
    }
    if (typeof localDestDir !== 'string' || !localDestDir) {
      return { ok: false, error: 'Invalid destination folder' };
    }
    try {
      await runAdb(['pull', '-a', remotePath, localDestDir], 30 * 60 * 1000);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  });

  ipcMain.handle('droidbridge:push-file', async (_event, localFilePath, remoteDestDir) => {
    if (typeof localFilePath !== 'string' || typeof remoteDestDir !== 'string' || !remoteDestDir.startsWith('/')) {
      return { ok: false, error: 'Invalid transfer paths' };
    }
    try {
      await runAdb(['push', localFilePath, remoteDestDir], 30 * 60 * 1000);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  });

  ipcMain.handle('droidbridge:choose-folder', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      title: 'Select Destination Folder on Mac',
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  ipcMain.handle('droidbridge:reveal-in-finder', async (_event, targetPath) => {
    if (typeof targetPath === 'string' && targetPath.length > 0) {
      shell.showItemInFolder(targetPath);
    }
  });
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 940,
    minHeight: 620,
    title: 'DroidBridge',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 14, y: 18 },
    backgroundColor: '#111317',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.DROIDBRIDGE_DEV_URL;
  if (devUrl) {
    await win.loadURL(devUrl);
    return;
  }

  const distDir = path.join(__dirname, '..', 'dist');
  const { server, port } = await startStaticServer(distDir);
  staticServer = server;
  await win.loadURL(`http://127.0.0.1:${port}/`);
}

app.whenReady().then(async () => {
  registerIpcHandlers();
  await createWindow();

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (staticServer) {
    staticServer.close();
    staticServer = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
