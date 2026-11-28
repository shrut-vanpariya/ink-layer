import { BrowserWindow, screen } from 'electron';
import type {
  DisplayRect,
  MonitorInfo,
  ToolbarOrientation,
  ToolbarPosition,
} from '../../shared/types';
import {
  clampWindowToWorkAreas,
  getDefaultToolbarPosition,
} from '../displays/displayManager';
import {
  getAssetPath,
  getPreloadPath,
  hardenWindowNavigation,
  loadRendererWindow,
} from '../utils/paths';

const DEFAULT_TOOLBAR_WIDTH = 740;
const DEFAULT_TOOLBAR_HEIGHT = 64;

export class ToolbarWindowController {
  private window: BrowserWindow | null = null;
  private dragStartAnchor: ToolbarPosition | null = null;
  private dragStartCursor: { x: number; y: number } | null = null;
  private dragPollTimer: ReturnType<typeof setInterval> | null = null;
  private pillSize = {
    width: DEFAULT_TOOLBAR_WIDTH,
    height: DEFAULT_TOOLBAR_HEIGHT,
  };
  private anchorPos: ToolbarPosition = { x: 240, y: 24 };
  private lastBounds: DisplayRect | null = null;
  private allowDestroy = false;

  create(
    displays: ReadonlyArray<MonitorInfo>,
    savedPosition: ToolbarPosition | null,
    showOnLaunch: boolean,
    options?: { orientation?: ToolbarOrientation; collapsed?: boolean },
  ): BrowserWindow {
    if (this.window && !this.window.isDestroyed()) {
      return this.window;
    }

    const isVertical = options?.orientation === 'vertical';
    const isCollapsed = options?.collapsed === true;
    const initWidth = isVertical ? 60 : isCollapsed ? 340 : 858;
    const initHeight = isVertical ? (isCollapsed ? 220 : 776) : 59;

    this.pillSize = { width: initWidth, height: initHeight };

    const rawPos =
      savedPosition ?? getDefaultToolbarPosition(initWidth, displays);
    const pos = clampWindowToWorkAreas(
      rawPos.x,
      rawPos.y,
      initWidth,
      initHeight,
      displays,
    );
    this.anchorPos = { ...pos };
    this.lastBounds = {
      x: pos.x,
      y: pos.y,
      width: initWidth,
      height: initHeight,
    };

    const win = new BrowserWindow({
      x: pos.x,
      y: pos.y,
      width: initWidth,
      height: initHeight,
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
      },
    });

    hardenWindowNavigation(win);
    win.setAlwaysOnTop(true, 'screen-saver', 2);
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

    win.once('ready-to-show', () => {
      if (win.isDestroyed()) return;
      if (showOnLaunch) {
        win.showInactive();
        win.moveTop();
      }
    });

    // Closing toolbar via Alt+F4 or system close hides it instead of quitting InkLayer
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
    loadRendererWindow(win, 'toolbar');
    return win;
  }

  getWindow(): BrowserWindow | null {
    if (!this.window || this.window.isDestroyed()) {
      return null;
    }
    return this.window;
  }

  getToolbarBounds(): DisplayRect {
    const win = this.getWindow();
    if (win) {
      return win.getBounds();
    }
    return {
      x: this.anchorPos.x,
      y: this.anchorPos.y,
      width: this.pillSize.width,
      height: this.pillSize.height,
    };
  }

  show(): void {
    const win = this.getWindow();
    if (!win) return;
    if (!win.isVisible()) {
      win.showInactive();
    }
    win.setAlwaysOnTop(true, 'screen-saver', 2);
    win.moveTop();
  }

  hide(): void {
    const win = this.getWindow();
    if (!win) return;
    if (win.isVisible()) {
      win.hide();
    }
  }

  ensureOnTop(): void {
    const win = this.getWindow();
    if (!win || !win.isVisible()) return;
    win.setAlwaysOnTop(true, 'screen-saver', 2);
    win.moveTop();
  }

  private applyBounds(win: BrowserWindow, next: DisplayRect): boolean {
    if (
      this.lastBounds &&
      this.lastBounds.x === next.x &&
      this.lastBounds.y === next.y &&
      this.lastBounds.width === next.width &&
      this.lastBounds.height === next.height
    ) {
      return false;
    }
    this.lastBounds = { ...next };
    win.setMinimumSize(1, 1);
    win.setBounds(next);
    return true;
  }

  resize(
    pillWidth: number,
    pillHeight: number,
    displays: ReadonlyArray<MonitorInfo>,
  ): boolean {
    const safePillW = Math.max(40, Math.min(1280, Math.round(pillWidth)));
    const safePillH = Math.max(40, Math.min(1280, Math.round(pillHeight)));

    this.pillSize = { width: safePillW, height: safePillH };

    const clamped = clampWindowToWorkAreas(
      this.anchorPos.x,
      this.anchorPos.y,
      safePillW,
      safePillH,
      displays,
    );
    this.anchorPos = clamped;

    const win = this.getWindow();
    // Never fight an active pointer/stylus drag with ResizeObserver layout updates
    if (!win || this.dragStartAnchor) {
      return false;
    }

    return this.applyBounds(win, {
      x: clamped.x,
      y: clamped.y,
      width: safePillW,
      height: safePillH,
    });
  }

  clampToDisplays(displays: ReadonlyArray<MonitorInfo>): void {
    const win = this.getWindow();
    if (!win) return;
    const clamped = clampWindowToWorkAreas(
      this.anchorPos.x,
      this.anchorPos.y,
      this.pillSize.width,
      this.pillSize.height,
      displays,
    );
    this.anchorPos = clamped;
    this.applyBounds(win, {
      x: clamped.x,
      y: clamped.y,
      width: this.pillSize.width,
      height: this.pillSize.height,
    });
  }

  /** Moves the floating toolbar onto `display` if its center is currently outside that monitor. */
  moveToDisplay(display: MonitorInfo): ToolbarPosition | null {
    const win = this.getWindow();
    const wa = display.workArea;
    const centerX = this.anchorPos.x + this.pillSize.width / 2;
    const centerY = this.anchorPos.y + this.pillSize.height / 2;
    const insideDisplay =
      centerX >= wa.x &&
      centerX <= wa.x + wa.width &&
      centerY >= wa.y &&
      centerY <= wa.y + wa.height;

    const targetPos = insideDisplay
      ? clampWindowToWorkAreas(
          this.anchorPos.x,
          this.anchorPos.y,
          this.pillSize.width,
          this.pillSize.height,
          [display],
        )
      : getDefaultToolbarPosition(this.pillSize.width, [display]);

    this.anchorPos = targetPos;
    if (win) {
      this.applyBounds(win, {
        x: targetPos.x,
        y: targetPos.y,
        width: this.pillSize.width,
        height: this.pillSize.height,
      });
    }
    return { ...this.anchorPos };
  }

  private stopDragPolling(): void {
    if (this.dragPollTimer !== null) {
      clearInterval(this.dragPollTimer);
      this.dragPollTimer = null;
    }
  }

  startDrag(
    screenX?: number,
    screenY?: number,
    getDisplays?: () => ReadonlyArray<MonitorInfo>,
  ): void {
    const win = this.getWindow();
    if (!win) return;
    this.stopDragPolling();
    // Focus toolbar briefly during drag so Windows Ink stylus capture remains active outside the bar
    if (!win.isFocused()) {
      win.focus();
    }
    const useSystemCursor =
      typeof screenX !== 'number' ||
      !Number.isFinite(screenX) ||
      typeof screenY !== 'number' ||
      !Number.isFinite(screenY);
    const rawCursor = useSystemCursor
      ? screen.getCursorScreenPoint()
      : { x: screenX, y: screenY };
    this.dragStartAnchor = { ...this.anchorPos };
    this.dragStartCursor = {
      x: Math.round(rawCursor.x),
      y: Math.round(rawCursor.y),
    };

    // Poll OS cursor coordinates in the main process rather than reading Chromium
    // PointerEvent.screenX/screenY, which oscillates against async setBounds() updates
    // during high-rate Windows Ink stylus drags.
    if (useSystemCursor && getDisplays) {
      this.dragPollTimer = setInterval(() => {
        if (!this.getWindow() || !this.dragStartAnchor || !this.dragStartCursor) {
          this.stopDragPolling();
          return;
        }
        const point = screen.getCursorScreenPoint();
        this.moveDrag(getDisplays(), point.x, point.y);
      }, 8);
    }
  }

  moveDrag(
    displays: ReadonlyArray<MonitorInfo>,
    screenX?: number,
    screenY?: number,
  ): void {
    const win = this.getWindow();
    if (!win || !this.dragStartAnchor || !this.dragStartCursor) return;
    const cursor =
      typeof screenX === 'number' &&
      Number.isFinite(screenX) &&
      typeof screenY === 'number' &&
      Number.isFinite(screenY)
        ? { x: Math.round(screenX), y: Math.round(screenY) }
        : screen.getCursorScreenPoint();
    const nextX = Math.round(this.dragStartAnchor.x + (cursor.x - this.dragStartCursor.x));
    const nextY = Math.round(this.dragStartAnchor.y + (cursor.y - this.dragStartCursor.y));
    const clamped = clampWindowToWorkAreas(
      nextX,
      nextY,
      this.pillSize.width,
      this.pillSize.height,
      displays,
    );
    this.anchorPos = clamped;
    // Use setBounds with pillSize instead of setPosition to prevent
    // Electron/Windows fractional-DPI (+1px per move) width expansion.
    this.applyBounds(win, {
      x: clamped.x,
      y: clamped.y,
      width: this.pillSize.width,
      height: this.pillSize.height,
    });
  }

  endDrag(): ToolbarPosition | null {
    this.stopDragPolling();
    this.dragStartAnchor = null;
    this.dragStartCursor = null;
    if (!this.getWindow()) return null;
    return { ...this.anchorPos };
  }

  destroy(): void {
    this.stopDragPolling();
    this.allowDestroy = true;
    const win = this.getWindow();
    if (win) {
      win.destroy();
    }
    this.window = null;
  }
}
