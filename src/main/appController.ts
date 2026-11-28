import { app, BrowserWindow } from 'electron';
import { APP_VERSION } from '../shared/defaults';
import { IPC_CHANNELS } from '../shared/ipc';
import type {
  ActivePopoverKind,
  AppRuntimeStatus,
  AppSettings,
  InteractionMode,
  OverlayCommand,
  OverlayStateSnapshot,
  PersistedScenePayload,
  TriggerAnchorRect,
} from '../shared/types';
import {
  computeOverlayTargetBounds,
  computePopoverWindowBounds,
  DisplayManager,
  resolveTargetDisplay,
} from './displays/displayManager';
import { ShortcutManager } from './shortcuts/shortcutManager';
import { StorageManager } from './storage/storageManager';
import { TrayManager } from './tray/trayManager';
import { OverlayWindowController } from './windows/overlayWindow';
import { PopoverWindowController } from './windows/popoverWindow';
import { SettingsWindowController } from './windows/settingsWindow';
import { ToolbarWindowController } from './windows/toolbarWindow';

export class AppController {
  readonly displayManager = new DisplayManager();
  readonly shortcutManager = new ShortcutManager();
  readonly storageManager: StorageManager;
  readonly overlayController: OverlayWindowController;
  readonly toolbarController = new ToolbarWindowController();
  readonly popoverController = new PopoverWindowController();
  readonly settingsController = new SettingsWindowController();
  readonly trayManager: TrayManager;

  private settings: AppSettings;
  private mode: InteractionMode;
  private annotationsVisible = true;
  private activePopover: ActivePopoverKind = 'none';
  private popoverTriggerRect: TriggerAnchorRect | null = null;
  private lastPopoverBlur: { kind: ActivePopoverKind; at: number } | null = null;
  private overlayState: OverlayStateSnapshot;
  private isQuitting = false;
  private pendingFlushResolvers: Array<() => void> = [];

  constructor(userDataPath: string) {
    this.storageManager = new StorageManager(userDataPath);
    this.settings = this.storageManager.loadSettings();
    this.mode = this.settings.startInDrawingMode ? 'drawing' : 'click-through';

    const layout = this.displayManager.getDesktopLayout();
    this.overlayController = new OverlayWindowController(
      computeOverlayTargetBounds(this.settings.targetDisplay, layout.displays),
    );

    this.overlayState = {
      mode: this.mode,
      annotationsVisible: this.annotationsVisible,
      activeTool: 'freedraw',
      toolLocked: false,
      strokeColor: this.settings.defaultPenColor,
      backgroundColor: this.settings.defaultBackgroundColor,
      fillStyle: this.settings.defaultFillStyle,
      strokeWidth: this.settings.defaultStrokeWidth,
      strokeStyle: this.settings.defaultStrokeStyle,
      roughness: this.settings.defaultRoughness,
      fontFamily: 5,
      fontSize: 20,
      textAlign: 'left',
      arrowType: 'round',
      opacity: 100,
      isHighlighterActive: false,
      canUndo: false,
      canRedo: false,
      elementCount: 0,
      isEditingText: false,
      penDetected: false,
      lastSavedAt: null,
    };

    this.trayManager = new TrayManager({
      onOpenInkLayer: () => this.openInkLayer(),
      onToggleMode: () => this.toggleMode(),
      onToggleVisibility: () => this.toggleVisibility(),
      onSelectDisplay: (targetDisplay) => void this.updateSettings({ targetDisplay }),
      onSaveAnnotations: () => {
        this.sendOverlayCommand({ type: 'request-export-excalidraw' }, false);
      },
      onOpenSettings: () => this.openSettings(),
      onExit: () => this.quit(),
    });
  }

  start(): void {
    const layout = this.displayManager.getDesktopLayout();
    const keepToolbarAboveOverlay = () => {
      this.toolbarController.ensureOnTop();
      setImmediate(() => this.toolbarController.ensureOnTop());
    };

    this.overlayController.create(
      this.mode,
      () => {
        keepToolbarAboveOverlay();
        this.broadcastStatus();
      },
      keepToolbarAboveOverlay,
    );

    const activeDisplay = resolveTargetDisplay(
      this.settings.targetDisplay,
      layout.displays,
    );
    const savedPos = this.settings.rememberToolbarPosition
      ? this.settings.toolbarPosition
      : null;

    this.toolbarController.create(
      activeDisplay ? [activeDisplay] : layout.displays,
      savedPos,
      this.settings.showToolbarOnLaunch,
      {
        orientation: this.settings.toolbarOrientation,
        collapsed: this.settings.toolbarCollapsed,
      },
    );

    this.popoverController.create(() => {
      if (this.activePopover !== 'none') {
        this.lastPopoverBlur = { kind: this.activePopover, at: Date.now() };
        this.activePopover = 'none';
        this.popoverController.hide();
        this.broadcastStatus();
      }
    });

    this.trayManager.init(
      this.mode,
      this.annotationsVisible,
      this.settings.shortcuts,
      layout.displays,
      this.settings.targetDisplay,
    );
    this.registerShortcuts();
    this.applyLoginItemSetting(this.settings.startWithWindows);

    this.displayManager.onLayoutChanged((nextLayout) => {
      this.syncOverlayAndToolbarToTargetDisplay(nextLayout.displays, false);
      this.broadcastStatus();
    });
  }

  private registerShortcuts(): void {
    this.shortcutManager.register(this.settings.shortcuts, {
      onToggleMode: () => this.toggleMode(),
      onToggleVisibility: () => this.toggleVisibility(),
    });
  }

  private applyLoginItemSetting(openAtLogin: boolean): void {
    if (!app.isPackaged) return;
    try {
      app.setLoginItemSettings({
        openAtLogin,
        path: process.execPath,
      });
    } catch {
      // Ignore login item errors in restricted environments
    }
  }

  getRuntimeStatus(): AppRuntimeStatus {
    const toolbarWin = this.toolbarController.getWindow();
    const desktopLayout = this.displayManager.getDesktopLayout();
    const activeDisplay = resolveTargetDisplay(
      this.settings.targetDisplay,
      desktopLayout.displays,
    );
    return {
      version: APP_VERSION,
      mode: this.mode,
      annotationsVisible: this.annotationsVisible,
      toolbarVisible: Boolean(toolbarWin && toolbarWin.isVisible()),
      activePopover: this.activePopover,
      shortcutStatus: this.shortcutManager.getStatus(),
      desktopLayout,
      activeDisplay,
      settings: this.settings,
      overlayState: {
        ...this.overlayState,
        mode: this.mode,
        annotationsVisible: this.annotationsVisible,
      },
    };
  }

  broadcastStatus(refreshTray = true): void {
    const status = this.getRuntimeStatus();
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.webContents.send(IPC_CHANNELS.RUNTIME_STATUS_UPDATE, status);
      }
    }
    if (refreshTray) {
      this.trayManager.updateMenu(
        this.mode,
        this.annotationsVisible,
        this.settings.shortcuts,
        status.desktopLayout.displays,
        this.settings.targetDisplay,
      );
    }
  }

  openInkLayer(): void {
    if (!this.annotationsVisible) {
      this.annotationsVisible = true;
    }
    this.overlayController.applyInteractionMode(this.mode, this.annotationsVisible);
    this.toolbarController.show();
    if (this.mode === 'drawing') {
      this.overlayController.focus();
      this.toolbarController.ensureOnTop();
    }
    this.broadcastStatus();
  }

  setMode(nextMode: InteractionMode): void {
    this.closePopover(false);
    this.mode = nextMode;
    if (nextMode === 'drawing' && !this.annotationsVisible) {
      this.annotationsVisible = true;
    }
    this.overlayController.applyInteractionMode(this.mode, this.annotationsVisible);
    this.toolbarController.ensureOnTop();
    setImmediate(() => this.toolbarController.ensureOnTop());
    this.broadcastStatus();
  }

  toggleMode(): void {
    this.setMode(this.mode === 'drawing' ? 'click-through' : 'drawing');
  }

  setVisibility(visible: boolean): void {
    this.closePopover(false);
    this.annotationsVisible = visible;
    this.overlayController.applyInteractionMode(this.mode, this.annotationsVisible);
    this.toolbarController.ensureOnTop();
    setImmediate(() => this.toolbarController.ensureOnTop());
    this.broadcastStatus();
  }

  toggleVisibility(): void {
    this.setVisibility(!this.annotationsVisible);
  }

  sendOverlayCommand(command: OverlayCommand, focusOverlayAfter = true): void {
    const overlayWin = this.overlayController.getWindow();
    if (!overlayWin) return;
    overlayWin.webContents.send(IPC_CHANNELS.OVERLAY_COMMAND_EVENT, command);

    if (
      focusOverlayAfter &&
      this.mode === 'drawing' &&
      this.annotationsVisible &&
      !this.overlayState.isEditingText
    ) {
      this.overlayController.focus();
      this.toolbarController.ensureOnTop();
    }
  }

  updateOverlayState(partial: Partial<OverlayStateSnapshot>): void {
    this.overlayState = {
      ...this.overlayState,
      ...partial,
      mode: this.mode,
      annotationsVisible: this.annotationsVisible,
    };
    this.broadcastStatus(false);
  }

  saveScene(scene: PersistedScenePayload): { savedAt: number } {
    const result = this.storageManager.saveScene(scene);
    this.overlayState = {
      ...this.overlayState,
      lastSavedAt: result.savedAt,
    };
    while (this.pendingFlushResolvers.length > 0) {
      this.pendingFlushResolvers.shift()?.();
    }
    this.broadcastStatus(false);
    return result;
  }

  loadScene(): PersistedScenePayload | null {
    if (!this.settings.restorePreviousDrawing) {
      return null;
    }
    return this.storageManager.loadScene();
  }

  getSettings(): AppSettings {
    return this.settings;
  }

  private syncOverlayAndToolbarToTargetDisplay(
    displays: ReturnType<DisplayManager['getDesktopLayout']>['displays'],
    moveToolbarIfOutside: boolean,
  ): void {
    const targetBounds = computeOverlayTargetBounds(
      this.settings.targetDisplay,
      displays,
    );
    this.overlayController.updateBounds(targetBounds);

    const activeDisplay = resolveTargetDisplay(this.settings.targetDisplay, displays);
    if (activeDisplay && moveToolbarIfOutside) {
      const nextPos = this.toolbarController.moveToDisplay(activeDisplay);
      if (nextPos && this.settings.rememberToolbarPosition) {
        this.settings = this.storageManager.saveSettings({
          ...this.settings,
          toolbarPosition: nextPos,
        });
      }
    } else {
      this.toolbarController.clampToDisplays(
        activeDisplay ? [activeDisplay] : displays,
      );
    }
    this.toolbarController.ensureOnTop();
  }

  updateSettings(partial: Partial<AppSettings>): AppSettings {
    const prevShortcuts = this.settings.shortcuts;
    const prevStartWithWindows = this.settings.startWithWindows;
    const prevTargetDisplay = this.settings.targetDisplay;

    const merged: AppSettings = {
      ...this.settings,
      ...partial,
      shortcuts: partial.shortcuts
        ? { ...this.settings.shortcuts, ...partial.shortcuts }
        : this.settings.shortcuts,
    };

    this.settings = this.storageManager.saveSettings(merged);

    if (
      prevShortcuts.toggleMode !== this.settings.shortcuts.toggleMode ||
      prevShortcuts.toggleVisibility !== this.settings.shortcuts.toggleVisibility
    ) {
      this.registerShortcuts();
    }

    if (prevStartWithWindows !== this.settings.startWithWindows) {
      this.applyLoginItemSetting(this.settings.startWithWindows);
    }

    if (prevTargetDisplay !== this.settings.targetDisplay) {
      this.closePopover(false);
      const layout = this.displayManager.getDesktopLayout();
      this.syncOverlayAndToolbarToTargetDisplay(layout.displays, true);
    }

    this.sendOverlayCommand({ type: 'apply-settings', settings: this.settings }, false);
    this.broadcastStatus();
    return this.settings;
  }

  resetSettings(): AppSettings {
    const prevTargetDisplay = this.settings.targetDisplay;
    this.settings = this.storageManager.resetSettings({
      toolbarPosition: this.settings.toolbarPosition,
    });
    this.registerShortcuts();
    this.applyLoginItemSetting(this.settings.startWithWindows);
    if (prevTargetDisplay !== this.settings.targetDisplay) {
      const layout = this.displayManager.getDesktopLayout();
      this.syncOverlayAndToolbarToTargetDisplay(layout.displays, true);
    }
    this.sendOverlayCommand({ type: 'apply-settings', settings: this.settings }, false);
    this.broadcastStatus();
    return this.settings;
  }

  openSettings(): void {
    this.settingsController.open();
  }

  hideToolbar(): void {
    this.closePopover(false);
    this.toolbarController.hide();
    this.broadcastStatus();
  }

  togglePopover(kind: 'style' | 'more', triggerRect: TriggerAnchorRect): void {
    if (this.activePopover === kind) {
      this.closePopover(false);
      return;
    }
    if (
      this.lastPopoverBlur &&
      this.lastPopoverBlur.kind === kind &&
      Date.now() - this.lastPopoverBlur.at < 260
    ) {
      this.lastPopoverBlur = null;
      return;
    }
    this.lastPopoverBlur = null;
    this.activePopover = kind;
    this.popoverTriggerRect = triggerRect;
    this.broadcastStatus();
  }

  closePopover(focusOverlayAfter = false): void {
    if (this.activePopover !== 'none') {
      this.activePopover = 'none';
      this.popoverTriggerRect = null;
      this.popoverController.hide();
      this.broadcastStatus();
    }
    if (focusOverlayAfter) {
      this.focusOverlay();
    }
  }

  resizePopover(width: number, height: number): void {
    if (this.activePopover === 'none') {
      this.popoverController.hide();
      return;
    }
    const layout = this.displayManager.getDesktopLayout();
    const toolbarBounds = this.toolbarController.getToolbarBounds();
    const bounds = computePopoverWindowBounds(
      toolbarBounds,
      this.popoverTriggerRect,
      { width, height },
      this.settings.toolbarOrientation,
      layout.displays,
    );
    this.popoverController.showAtBounds(bounds);
  }

  setPickingColor(picking: boolean): void {
    this.popoverController.setPickingColor(picking);
    this.overlayController.setSuspendedForSystemPicker(picking);
    if (!picking) {
      this.toolbarController.ensureOnTop();
    }
  }

  resizeToolbar(pillWidth: number, pillHeight: number): void {
    const layout = this.displayManager.getDesktopLayout();
    const boundsChanged = this.toolbarController.resize(
      pillWidth,
      pillHeight,
      layout.displays,
    );
    if (boundsChanged) {
      this.toolbarController.ensureOnTop();
    }
  }

  startToolbarDrag(screenX?: number, screenY?: number): void {
    this.closePopover(false);
    this.toolbarController.startDrag(
      screenX,
      screenY,
      () => this.displayManager.getDesktopLayout().displays,
    );
  }

  moveToolbarDrag(screenX?: number, screenY?: number): void {
    const layout = this.displayManager.getDesktopLayout();
    this.toolbarController.moveDrag(layout.displays, screenX, screenY);
  }

  endToolbarDrag(): void {
    const pos = this.toolbarController.endDrag();
    if (pos && this.settings.rememberToolbarPosition) {
      this.settings = this.storageManager.saveSettings({
        ...this.settings,
        toolbarPosition: pos,
      });
    }
    this.toolbarController.ensureOnTop();
  }

  focusOverlay(): void {
    if (this.mode === 'drawing' && this.annotationsVisible) {
      this.overlayController.focus();
      this.toolbarController.ensureOnTop();
    }
  }

  private flushSceneBeforeQuit(timeoutMs = 300): Promise<void> {
    const overlayWin = this.overlayController.getWindow();
    if (!overlayWin || overlayWin.isDestroyed()) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(done, timeoutMs);
      this.pendingFlushResolvers.push(done);
      overlayWin.webContents.send(IPC_CHANNELS.OVERLAY_COMMAND_EVENT, {
        type: 'flush-scene-save',
      });
    });
  }

  quit(): void {
    void this.performQuit();
  }

  private async performQuit(): Promise<void> {
    if (this.isQuitting) return;
    this.isQuitting = true;
    await this.flushSceneBeforeQuit(300);
    this.cleanup();
    app.quit();
  }

  cleanup(): void {
    this.shortcutManager.unregisterAll();
    this.displayManager.dispose();
    this.trayManager.destroy();
    this.popoverController.destroy();
    this.settingsController.destroy();
    this.toolbarController.destroy();
    this.overlayController.destroy();
  }
}
