const { app, BrowserWindow, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

function resolveHtmlPath() {
  const bundled = path.join(__dirname, 'app', 'index.html');
  if (fs.existsSync(bundled)) {
    return bundled;
  }
  const parentOffline = path.join(__dirname, '..', 'Math-Edu-Offline.html');
  if (fs.existsSync(parentOffline)) {
    return parentOffline;
  }
  return bundled;
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 780,
    minWidth: 900,
    minHeight: 600,
    title: 'Math Edu',
    backgroundColor: '#f8fafc',
    autoHideMenuBar: true,
    maximizable: true,
    fullscreenable: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Guard against Windows re-firing maximize while leaving fullscreen
  let suppressMaximizeToFs = false;
  let suppressTimer = null;

  const scheduleClearSuppress = () => {
    if (suppressTimer) clearTimeout(suppressTimer);
    suppressTimer = setTimeout(() => {
      suppressMaximizeToFs = false;
      suppressTimer = null;
    }, 350);
  };

  const exitFullScreenToWindow = () => {
    suppressMaximizeToFs = true;
    scheduleClearSuppress();
    if (mainWindow.isFullScreen()) {
      mainWindow.setFullScreen(false);
    }
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    }
  };

  // Clicking the native OS Maximize ("Perbesar") button enters true fullscreen covering everything
  mainWindow.on('maximize', () => {
    if (suppressMaximizeToFs || mainWindow.isFullScreen()) return;
    mainWindow.setFullScreen(true);
  });

  // Whenever leaving fullscreen, restore windowed mode so the 3 titlebar buttons reappear cleanly
  mainWindow.on('leave-full-screen', () => {
    suppressMaximizeToFs = true;
    scheduleClearSuppress();
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    }
  });

  // Press Esc to exit fullscreen and show the 3 native window buttons again; F11 toggles fullscreen
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;

    if (
      input.key === 'Escape' &&
      !input.alt &&
      !input.control &&
      !input.meta &&
      !input.shift &&
      mainWindow.isFullScreen()
    ) {
      event.preventDefault();
      exitFullScreenToWindow();
      return;
    }

    if (input.key === 'F11') {
      event.preventDefault();
      if (mainWindow.isFullScreen()) {
        exitFullScreenToWindow();
      } else {
        mainWindow.setFullScreen(true);
      }
    }
  });

  mainWindow.on('closed', () => {
    if (suppressTimer) {
      clearTimeout(suppressTimer);
      suppressTimer = null;
    }
  });

  // Allow native Save File dialog whenever user exports JSON backup or HTML file
  mainWindow.webContents.session.on('will-download', (_event, item) => {
    const defaultName = item.getFilename() || 'MathEdu-Backup.json';
    const ext = path.extname(defaultName).replace('.', '') || 'json';
    const savePath = dialog.showSaveDialogSync(mainWindow, {
      title: 'Simpan File Math Edu',
      defaultPath: path.join(app.getPath('downloads'), defaultName),
      filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
    });
    if (savePath) {
      item.setSavePath(savePath);
    } else {
      item.cancel();
    }
  });

  // Open external links in system browser instead of inside the app window
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const htmlFile = resolveHtmlPath();
  if (fs.existsSync(htmlFile)) {
    mainWindow.loadFile(htmlFile);
  } else {
    mainWindow.loadURL(
      `data:text/html;charset=utf-8,${encodeURIComponent(
        `<div style="font-family:sans-serif;padding:40px;text-align:center;">
          <h2>File Math-Edu-Offline.html belum ditemukan</h2>
          <p>Unduh 1 File HTML dari aplikasi Math Edu, lalu simpan sebagai <b>desktop-app/app/index.html</b>.</p>
        </div>`
      )}`
    );
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
