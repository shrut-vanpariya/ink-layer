import { BrowserWindow } from 'electron';
import { getAssetPath, getPreloadPath, hardenWindowNavigation, loadRendererWindow } from '../utils/paths';

export class SettingsWindowController {
  private window: BrowserWindow | null = null;

  open(): BrowserWindow {
    if (this.window && !this.window.isDestroyed()) {
      if (this.window.isMinimized()) {
        this.window.restore();
      }
      this.window.show();
      this.window.focus();
      return this.window;
    }

    const win = new BrowserWindow({
      width: 780,
      height: 620,
      minWidth: 680,
      minHeight: 520,
      title: 'InkLayer Settings',
      backgroundColor: '#0B1120',
      autoHideMenuBar: true,
      alwaysOnTop: true,
      show: false,
      icon: getAssetPath('icons', 'icon.png'),
      webPreferences: {
        preload: getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    hardenWindowNavigation(win);
    win.setMenuBarVisibility(false);

    win.once('ready-to-show', () => {
      if (!win.isDestroyed()) {
        win.show();
        win.focus();
      }
    });

    win.on('closed', () => {
      this.window = null;
    });

    this.window = win;
    loadRendererWindow(win, 'settings');
    return win;
  }

  getWindow(): BrowserWindow | null {
    if (!this.window || this.window.isDestroyed()) {
      return null;
    }
    return this.window;
  }

  destroy(): void {
    const win = this.getWindow();
    if (win) {
      win.destroy();
    }
    this.window = null;
  }
}
