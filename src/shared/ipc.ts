import type {
  AppRuntimeStatus,
  AppSettings,
  DesktopLayout,
  InteractionMode,
  OverlayCommand,
  OverlayStateSnapshot,
  PersistedScenePayload,
  TriggerAnchorRect,
} from './types';

export const IPC_CHANNELS = {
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

export interface InkLayerBridge {
  getRuntimeStatus(): Promise<AppRuntimeStatus>;
  setMode(mode: InteractionMode): Promise<void>;
  toggleMode(): Promise<void>;
  toggleVisibility(): Promise<void>;
  setVisibility(visible: boolean): Promise<void>;
  sendOverlayCommand(command: OverlayCommand, focusOverlayAfter?: boolean): Promise<void>;
  reportOverlayState(snapshot: Partial<OverlayStateSnapshot>): void;
  saveScene(scene: PersistedScenePayload): Promise<{ savedAt: number }>;
  loadScene(): Promise<PersistedScenePayload | null>;
  exportPng(pngBase64: string): Promise<{ canceled: boolean; filePath?: string }>;
  exportExcalidraw(sceneJson: string): Promise<{ canceled: boolean; filePath?: string }>;
  importExcalidraw(): Promise<{ canceled: boolean; scene?: PersistedScenePayload; error?: string }>;
  getSettings(): Promise<AppSettings>;
  updateSettings(partial: Partial<AppSettings>): Promise<AppSettings>;
  resetSettings(): Promise<AppSettings>;
  openSettings(): Promise<void>;
  hideToolbar(): Promise<void>;
  resizeToolbar(pillWidth: number, pillHeight: number): Promise<void>;
  togglePopover(kind: 'style' | 'more', triggerRect: TriggerAnchorRect): Promise<void>;
  closePopover(focusOverlayAfter?: boolean): Promise<void>;
  resizePopover(width: number, height: number): Promise<void>;
  setPickingColor(picking: boolean): Promise<void>;
  startToolbarDrag(screenX?: number, screenY?: number): Promise<void>;
  moveToolbarDrag(screenX?: number, screenY?: number): Promise<void>;
  endToolbarDrag(): Promise<void>;
  focusOverlay(): Promise<void>;
  quitApp(): Promise<void>;
  onRuntimeStatus(listener: (status: AppRuntimeStatus) => void): () => void;
  onOverlayCommand(listener: (command: OverlayCommand) => void): () => void;
  onDesktopLayout?(listener: (layout: DesktopLayout) => void): () => void;
}
