import { BrowserWindow } from 'electron';
import type { DisplayRect, InteractionMode } from '../../shared/types';
import { getAssetPath, getPreloadPath, hardenWindowNavigation, loadRendererWindow } from '../utils/paths';

export class OverlayWindowController {
  private window: BrowserWindow | null = null;
  private currentBounds: DisplayRect;

  constructor(initialBounds: DisplayRect) {
    this.currentBounds = { ...initialBounds };
  }

  create(
    initialMode: InteractionMode,
    onReady?: () => void,
    onActivate?: () => void,
  ): BrowserWindow {
    if (this.window && !this.window.isDestroyed()) {
      return this.window;
    }

    const win = new BrowserWindow({
      x: this.currentBounds.x,
      y: this.currentBounds.y,
      width: this.currentBounds.width,
      height: this.currentBounds.height,
      transparent: true,
      frame: false,
      hasShadow: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      enableLargerThanScreen: true,
      backgroundColor: '#00000000',
      show: false,
      focusable: initialMode === 'drawing',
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
    win.setAlwaysOnTop(true, 'screen-saver', 1);
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

    win.once('ready-to-show', () => {
      if (win.isDestroyed()) return;
      win.setBounds(this.currentBounds);
      this.applyInteractionMode(initialMode, true);
      onReady?.();
    });

    // Keep floating toolbar above overlay whenever Windows activates the overlay
    win.on('focus', () => {
      onActivate?.();
    });
    win.on('show', () => {
      onActivate?.();
    });

    win.on('closed', () => {
      this.window = null;
    });

    this.window = win;
    loadRendererWindow(win, 'overlay');
    return win;
  }

  getWindow(): BrowserWindow | null {
    if (!this.window || this.window.isDestroyed()) {
      return null;
    }
    return this.window;
  }

  updateBounds(bounds: DisplayRect): void {
    this.currentBounds = { ...bounds };
    const win = this.getWindow();
    if (!win) return;
    win.setBounds(this.currentBounds);
    // Re-apply once on the next tick so Windows WM_DPICHANGED updates mixed-DPI display bounds cleanly
    setImmediate(() => {
      const latest = this.getWindow();
      if (latest) {
        latest.setBounds(this.currentBounds);
      }
    });
  }

  applyInteractionMode(mode: InteractionMode, annotationsVisible: boolean): void {
    const win = this.getWindow();
    if (!win) return;

    if (!annotationsVisible) {
      win.setIgnoreMouseEvents(true, { forward: true });
      win.setFocusable(false);
      if (win.isVisible()) {
        win.hide();
      }
      return;
    }

    if (mode === 'drawing') {
      win.setFocusable(true);
      win.setIgnoreMouseEvents(false);
      if (!win.isVisible()) {
        win.show();
      } else {
        win.focus();
      }
      win.setAlwaysOnTop(true, 'screen-saver', 1);
    } else {
      win.setIgnoreMouseEvents(true, { forward: true });
      win.setFocusable(false);
      if (!win.isVisible()) {
        win.showInactive();
      } else if (win.isFocused()) {
        win.blur();
      }
      win.setAlwaysOnTop(true, 'screen-saver', 1);
    }
  }

  focus(): void {
    const win = this.getWindow();
    if (!win || !win.isVisible()) return;
    win.setFocusable(true);
    win.focus();
  }

  setSuspendedForSystemPicker(suspended: boolean): void {
    const win = this.getWindow();
    if (!win) return;
    if (suspended) {
      win.setAlwaysOnTop(false);
    } else {
      win.setAlwaysOnTop(true, 'screen-saver', 1);
    }
  }

  destroy(): void {
    const win = this.getWindow();
    if (win) {
      win.destroy();
    }
    this.window = null;
  }
}
