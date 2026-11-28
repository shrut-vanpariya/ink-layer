import { app, type BrowserWindow, shell } from 'electron';
import path from 'node:path';
import type { WindowRole } from '../../shared/types';

export function getPreloadPath(): string {
  return path.join(__dirname, '..', '..', 'preload', 'index.js');
}

export function getAssetPath(...segments: string[]): string {
  return path.join(app.getAppPath(), 'assets', ...segments);
}

export function loadRendererWindow(win: BrowserWindow, role: WindowRole): void {
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    const url = new URL(devUrl);
    url.searchParams.set('window', role);
    void win.loadURL(url.toString());
    return;
  }

  const indexPath = path.join(app.getAppPath(), 'dist', 'index.html');
  void win.loadFile(indexPath, { search: `window=${role}` });
}

export function hardenWindowNavigation(win: BrowserWindow): void {
  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:') {
        void shell.openExternal(url);
      }
    } catch {
      // Ignore malformed URLs
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, targetUrl) => {
    const devUrl = process.env.VITE_DEV_SERVER_URL;
    if (devUrl && targetUrl.startsWith(devUrl)) {
      return;
    }
    if (targetUrl.startsWith('file://')) {
      return;
    }
    event.preventDefault();
  });
}
