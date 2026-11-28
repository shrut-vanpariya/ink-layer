import { BrowserWindow } from 'electron';
import type { DisplayRect } from '../../shared/types';
import {
  getAssetPath,
  getPreloadPath,
  hardenWindowNavigation,
  loadRendererWindow,
} from '../utils/paths';

export class PopoverWindowController {
  private window: BrowserWindow | null = null;
  private allowDestroy = false;
  private pickingNativeColor = false;
  private lastBounds: DisplayRect | null = null;

  create(onBlur?: () => void): BrowserWindow {
    if (this.window && !this.window.isDestroyed()) {
      return this.window;
    }

    const win = new BrowserWindow({
      x: 0,
      y: 0,
      width: 280,
      height: 360,
      minWidth: 1,
      minHeight: 1,
      transparent: true,
      frame: false,
      thickFrame: false,
      hasShadow: false,
      resizable: false,
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      backgroundColor: '#00000000',
      show: false,
      icon: getAssetPath('icons', 'icon.png'),
      webPreferences: {
        preload: getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false,
      },
    });

    hardenWindowNavigation(win);
    win.setAlwaysOnTop(true, 'screen-saver', 3);
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

    win.on('blur', () => {
      if (this.pickingNativeColor) return;
      onBlur?.();
    });

    win.on('focus', () => {
      this.pickingNativeColor = false;
    });

    win.on('close', (event) => {
      if (!this.allowDestroy) {
        event.preventDefault();
        win.hide();
      }
    });

    win.on('closed', () => {
      this.window = null;
    });

    this.window = win;
    loadRendererWindow(win, 'popover');
    return win;
  }

  getWindow(): BrowserWindow | null {
    if (!this.window || this.window.isDestroyed()) {
      return null;
    }
    return this.window;
  }

  setPickingColor(picking: boolean): void {
    this.pickingNativeColor = picking;
    const win = this.getWindow();
    if (!win) return;
    if (picking) {
      // Drop screen-saver z-order briefly so Windows native color dialog / eyedropper stays in front
      win.setAlwaysOnTop(false);
    } else if (win.isVisible()) {
      win.setAlwaysOnTop(true, 'screen-saver', 3);
      win.moveTop();
    }
  }

  showAtBounds(bounds: DisplayRect): void {
    const win = this.getWindow();
    if (!win) return;

    const changed =
      !this.lastBounds ||
      this.lastBounds.x !== bounds.x ||
      this.lastBounds.y !== bounds.y ||
      this.lastBounds.width !== bounds.width ||
      this.lastBounds.height !== bounds.height;

    if (changed) {
      this.lastBounds = { ...bounds };
      win.setMinimumSize(1, 1);
      win.setBounds(bounds);
    }

    if (!win.isVisible()) {
      win.show();
    }
    win.setAlwaysOnTop(true, 'screen-saver', 3);
    win.moveTop();
  }

  hide(): void {
    this.pickingNativeColor = false;
    const win = this.getWindow();
    if (!win) return;
    if (win.isVisible()) {
      win.hide();
    }
  }

  destroy(): void {
    this.allowDestroy = true;
    const win = this.getWindow();
    if (win) {
      win.destroy();
    }
    this.window = null;
  }
}
