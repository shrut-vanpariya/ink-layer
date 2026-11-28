import { contextBridge, ipcRenderer } from 'electron';
import type { InkLayerBridge } from '../shared/ipc';
import type {
  AppRuntimeStatus,
  AppSettings,
  InteractionMode,
  OverlayCommand,
  OverlayStateSnapshot,
  PersistedScenePayload,
  TriggerAnchorRect,
} from '../shared/types';

// Keep channel strings self-contained here because Electron sandboxed preload
// scripts only permit `require('electron')` at runtime.
const CHANNELS = {
  GET_RUNTIME_STATUS: 'inklayer:get-runtime-status',
  SET_MODE: 'inklayer:set-mode',
  TOGGLE_MODE: 'inklayer:toggle-mode',
  TOGGLE_VISIBILITY: 'inklayer:toggle-visibility',
  SET_VISIBILITY: 'inklayer:set-visibility',
  SEND_OVERLAY_COMMAND: 'inklayer:send-overlay-command',
  OVERLAY_COMMAND_EVENT: 'inklayer:overlay-command',
  OVERLAY_STATE_UPDATE: 'inklayer:overlay-state-update',
  RUNTIME_STATUS_UPDATE: 'inklayer:runtime-status-update',
  SAVE_SCENE: 'inklayer:save-scene',
  LOAD_SCENE: 'inklayer:load-scene',
  EXPORT_PNG: 'inklayer:export-png',
  EXPORT_EXCALIDRAW: 'inklayer:export-excalidraw',
  IMPORT_EXCALIDRAW: 'inklayer:import-excalidraw',
  GET_SETTINGS: 'inklayer:get-settings',
  UPDATE_SETTINGS: 'inklayer:update-settings',
  RESET_SETTINGS: 'inklayer:reset-settings',
  OPEN_SETTINGS: 'inklayer:open-settings',
  HIDE_TOOLBAR: 'inklayer:hide-toolbar',
  RESIZE_TOOLBAR: 'inklayer:resize-toolbar',
  TOGGLE_POPOVER: 'inklayer:toggle-popover',
  CLOSE_POPOVER: 'inklayer:close-popover',
  RESIZE_POPOVER: 'inklayer:resize-popover',
  SET_PICKING_COLOR: 'inklayer:set-picking-color',
  TOOLBAR_DRAG_START: 'inklayer:toolbar-drag-start',
  TOOLBAR_DRAG_MOVE: 'inklayer:toolbar-drag-move',
  TOOLBAR_DRAG_END: 'inklayer:toolbar-drag-end',
  FOCUS_OVERLAY: 'inklayer:focus-overlay',
  QUIT_APP: 'inklayer:quit-app',
} as const;

const api: InkLayerBridge = {
  getRuntimeStatus: () => ipcRenderer.invoke(CHANNELS.GET_RUNTIME_STATUS),

  setMode: (mode: InteractionMode) =>
    ipcRenderer.invoke(CHANNELS.SET_MODE, mode),

  toggleMode: () => ipcRenderer.invoke(CHANNELS.TOGGLE_MODE),

  toggleVisibility: () => ipcRenderer.invoke(CHANNELS.TOGGLE_VISIBILITY),

  setVisibility: (visible: boolean) =>
    ipcRenderer.invoke(CHANNELS.SET_VISIBILITY, visible),

  sendOverlayCommand: (command: OverlayCommand, focusOverlayAfter = true) =>
    ipcRenderer.invoke(
      CHANNELS.SEND_OVERLAY_COMMAND,
      command,
      focusOverlayAfter,
    ),

  reportOverlayState: (snapshot: Partial<OverlayStateSnapshot>) => {
    ipcRenderer.send(CHANNELS.OVERLAY_STATE_UPDATE, snapshot);
  },

  saveScene: (scene: PersistedScenePayload) =>
    ipcRenderer.invoke(CHANNELS.SAVE_SCENE, scene),

  loadScene: () => ipcRenderer.invoke(CHANNELS.LOAD_SCENE),

  exportPng: (pngBase64: string) =>
    ipcRenderer.invoke(CHANNELS.EXPORT_PNG, pngBase64),

  exportExcalidraw: (sceneJson: string) =>
    ipcRenderer.invoke(CHANNELS.EXPORT_EXCALIDRAW, sceneJson),

  importExcalidraw: () => ipcRenderer.invoke(CHANNELS.IMPORT_EXCALIDRAW),

  getSettings: () => ipcRenderer.invoke(CHANNELS.GET_SETTINGS),

  updateSettings: (partial: Partial<AppSettings>) =>
    ipcRenderer.invoke(CHANNELS.UPDATE_SETTINGS, partial),

  resetSettings: () => ipcRenderer.invoke(CHANNELS.RESET_SETTINGS),

  openSettings: () => ipcRenderer.invoke(CHANNELS.OPEN_SETTINGS),

  hideToolbar: () => ipcRenderer.invoke(CHANNELS.HIDE_TOOLBAR),

  resizeToolbar: (pillWidth: number, pillHeight: number) =>
    ipcRenderer.invoke(CHANNELS.RESIZE_TOOLBAR, pillWidth, pillHeight),

  togglePopover: (kind: 'style' | 'more', triggerRect: TriggerAnchorRect) =>
    ipcRenderer.invoke(CHANNELS.TOGGLE_POPOVER, kind, triggerRect),

  closePopover: (focusOverlayAfter = false) =>
    ipcRenderer.invoke(CHANNELS.CLOSE_POPOVER, focusOverlayAfter),

  resizePopover: (width: number, height: number) =>
    ipcRenderer.invoke(CHANNELS.RESIZE_POPOVER, width, height),

  setPickingColor: (picking: boolean) =>
    ipcRenderer.invoke(CHANNELS.SET_PICKING_COLOR, picking),

  startToolbarDrag: (screenX?: number, screenY?: number) =>
    ipcRenderer.invoke(CHANNELS.TOOLBAR_DRAG_START, screenX, screenY),

  moveToolbarDrag: (screenX?: number, screenY?: number) =>
    ipcRenderer.invoke(CHANNELS.TOOLBAR_DRAG_MOVE, screenX, screenY),

  endToolbarDrag: () => ipcRenderer.invoke(CHANNELS.TOOLBAR_DRAG_END),

  focusOverlay: () => ipcRenderer.invoke(CHANNELS.FOCUS_OVERLAY),

  quitApp: () => ipcRenderer.invoke(CHANNELS.QUIT_APP),

  onRuntimeStatus: (listener: (status: AppRuntimeStatus) => void) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      status: AppRuntimeStatus,
    ) => {
      listener(status);
    };
    ipcRenderer.on(CHANNELS.RUNTIME_STATUS_UPDATE, handler);
    return () => {
      ipcRenderer.removeListener(CHANNELS.RUNTIME_STATUS_UPDATE, handler);
    };
  },

  onOverlayCommand: (listener: (command: OverlayCommand) => void) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      command: OverlayCommand,
    ) => {
      listener(command);
    };
    ipcRenderer.on(CHANNELS.OVERLAY_COMMAND_EVENT, handler);
    return () => {
      ipcRenderer.removeListener(CHANNELS.OVERLAY_COMMAND_EVENT, handler);
    };
  },
};

contextBridge.exposeInMainWorld('inklayer', api);
