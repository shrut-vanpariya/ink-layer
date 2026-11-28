import { dialog, ipcMain } from 'electron';
import fs from 'node:fs';
import { IPC_CHANNELS } from '../../shared/ipc';
import type {
  AppSettings,
  InteractionMode,
  OverlayCommand,
  OverlayStateSnapshot,
  TriggerAnchorRect,
} from '../../shared/types';
import type { AppController } from '../appController';
import { sanitizeScenePayload } from '../storage/storageManager';

function parseTriggerAnchorRect(raw: unknown): TriggerAnchorRect | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<TriggerAnchorRect>;
  if (
    typeof candidate.x === 'number' &&
    Number.isFinite(candidate.x) &&
    typeof candidate.y === 'number' &&
    Number.isFinite(candidate.y) &&
    typeof candidate.width === 'number' &&
    Number.isFinite(candidate.width) &&
    typeof candidate.height === 'number' &&
    Number.isFinite(candidate.height)
  ) {
    return candidate as TriggerAnchorRect;
  }
  return null;
}

export function registerIpcHandlers(controller: AppController): void {
  ipcMain.handle(IPC_CHANNELS.GET_RUNTIME_STATUS, () => {
    return controller.getRuntimeStatus();
  });

  ipcMain.handle(IPC_CHANNELS.SET_MODE, (_event, mode: unknown) => {
    if (mode !== 'drawing' && mode !== 'click-through') {
      throw new Error('Invalid interaction mode');
    }
    controller.setMode(mode as InteractionMode);
  });

  ipcMain.handle(IPC_CHANNELS.TOGGLE_MODE, () => {
    controller.toggleMode();
  });

  ipcMain.handle(IPC_CHANNELS.TOGGLE_VISIBILITY, () => {
    controller.toggleVisibility();
  });

  ipcMain.handle(IPC_CHANNELS.SET_VISIBILITY, (_event, visible: unknown) => {
    controller.setVisibility(Boolean(visible));
  });

  ipcMain.handle(
    IPC_CHANNELS.SEND_OVERLAY_COMMAND,
    (_event, command: unknown, focusOverlayAfter: unknown) => {
      if (
        !command ||
        typeof command !== 'object' ||
        typeof (command as { type?: unknown }).type !== 'string'
      ) {
        throw new Error('Invalid overlay command');
      }
      controller.sendOverlayCommand(
        command as OverlayCommand,
        focusOverlayAfter !== false,
      );
    },
  );

  ipcMain.on(IPC_CHANNELS.OVERLAY_STATE_UPDATE, (_event, snapshot: unknown) => {
    if (!snapshot || typeof snapshot !== 'object') return;
    controller.updateOverlayState(snapshot as Partial<OverlayStateSnapshot>);
  });

  ipcMain.handle(IPC_CHANNELS.SAVE_SCENE, (_event, scene: unknown) => {
    const clean = sanitizeScenePayload(scene);
    if (!clean) {
      throw new Error('Invalid scene payload');
    }
    return controller.saveScene(clean);
  });

  ipcMain.handle(IPC_CHANNELS.LOAD_SCENE, () => {
    return controller.loadScene();
  });

  ipcMain.handle(IPC_CHANNELS.EXPORT_PNG, async (_event, pngBase64: unknown) => {
    if (typeof pngBase64 !== 'string' || pngBase64.length === 0) {
      throw new Error('Invalid PNG data');
    }
    const base64Body = pngBase64.replace(/^data:image\/png;base64,/, '');
    const result = await dialog.showSaveDialog({
      title: 'Export Transparent Annotation PNG',
      defaultPath: `inklayer-annotation-${new Date().toISOString().slice(0, 10)}.png`,
      filters: [{ name: 'PNG Image', extensions: ['png'] }],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    await fs.promises.writeFile(result.filePath, Buffer.from(base64Body, 'base64'));
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle(IPC_CHANNELS.EXPORT_EXCALIDRAW, async (_event, sceneJson: unknown) => {
    if (typeof sceneJson !== 'string' || sceneJson.length === 0) {
      throw new Error('Invalid scene JSON');
    }
    const result = await dialog.showSaveDialog({
      title: 'Save Excalidraw Annotations',
      defaultPath: `inklayer-scene-${new Date().toISOString().slice(0, 10)}.excalidraw`,
      filters: [
        { name: 'Excalidraw Scene', extensions: ['excalidraw'] },
        { name: 'JSON File', extensions: ['json'] },
      ],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    await fs.promises.writeFile(result.filePath, sceneJson, 'utf8');
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle(IPC_CHANNELS.IMPORT_EXCALIDRAW, async () => {
    const result = await dialog.showOpenDialog({
      title: 'Import Excalidraw Drawing',
      properties: ['openFile'],
      filters: [
        { name: 'Excalidraw Files', extensions: ['excalidraw', 'json'] },
      ],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }
    try {
      const content = fs.readFileSync(result.filePaths[0]!, 'utf8');
      const parsed = JSON.parse(content);
      const clean = sanitizeScenePayload(parsed);
      if (!clean) {
        return { canceled: false, error: 'Selected file is not a valid Excalidraw scene.' };
      }
      controller.sendOverlayCommand({ type: 'load-scene', scene: clean }, true);
      return { canceled: false, scene: clean };
    } catch (err) {
      return {
        canceled: false,
        error: err instanceof Error ? err.message : 'Failed to read scene file.',
      };
    }
  });

  ipcMain.handle(IPC_CHANNELS.GET_SETTINGS, () => {
    return controller.getSettings();
  });

  ipcMain.handle(IPC_CHANNELS.UPDATE_SETTINGS, (_event, partial: unknown) => {
    if (!partial || typeof partial !== 'object') {
      throw new Error('Invalid settings payload');
    }
    return controller.updateSettings(partial as Partial<AppSettings>);
  });

  ipcMain.handle(IPC_CHANNELS.RESET_SETTINGS, () => {
    return controller.resetSettings();
  });

  ipcMain.handle(IPC_CHANNELS.OPEN_SETTINGS, () => {
    controller.openSettings();
  });

  ipcMain.handle(IPC_CHANNELS.HIDE_TOOLBAR, () => {
    controller.hideToolbar();
  });

  ipcMain.handle(
    IPC_CHANNELS.RESIZE_TOOLBAR,
    (_event, pillWidth: unknown, pillHeight: unknown) => {
      if (typeof pillWidth === 'number' && typeof pillHeight === 'number') {
        controller.resizeToolbar(pillWidth, pillHeight);
      }
    },
  );

  ipcMain.handle(
    IPC_CHANNELS.TOGGLE_POPOVER,
    (_event, kind: unknown, triggerRect: unknown) => {
      if (kind !== 'style' && kind !== 'more') return;
      const validTrigger =
        parseTriggerAnchorRect(triggerRect) ?? { x: 0, y: 0, width: 32, height: 32 };
      controller.togglePopover(kind, validTrigger);
    },
  );

  ipcMain.handle(
    IPC_CHANNELS.CLOSE_POPOVER,
    (_event, focusOverlayAfter: unknown) => {
      controller.closePopover(Boolean(focusOverlayAfter));
    },
  );

  ipcMain.handle(
    IPC_CHANNELS.RESIZE_POPOVER,
    (_event, width: unknown, height: unknown) => {
      if (typeof width === 'number' && typeof height === 'number') {
        controller.resizePopover(width, height);
      }
    },
  );

  ipcMain.handle(IPC_CHANNELS.SET_PICKING_COLOR, (_event, picking: unknown) => {
    controller.setPickingColor(Boolean(picking));
  });

  ipcMain.handle(
    IPC_CHANNELS.TOOLBAR_DRAG_START,
    (_event, screenX: unknown, screenY: unknown) => {
      controller.startToolbarDrag(
        typeof screenX === 'number' ? screenX : undefined,
        typeof screenY === 'number' ? screenY : undefined,
      );
    },
  );

  ipcMain.handle(
    IPC_CHANNELS.TOOLBAR_DRAG_MOVE,
    (_event, screenX: unknown, screenY: unknown) => {
      controller.moveToolbarDrag(
        typeof screenX === 'number' ? screenX : undefined,
        typeof screenY === 'number' ? screenY : undefined,
      );
    },
  );

  ipcMain.handle(IPC_CHANNELS.TOOLBAR_DRAG_END, () => {
    controller.endToolbarDrag();
  });

  ipcMain.handle(IPC_CHANNELS.FOCUS_OVERLAY, () => {
    controller.focusOverlay();
  });

  ipcMain.handle(IPC_CHANNELS.QUIT_APP, () => {
    controller.quit();
  });
}
