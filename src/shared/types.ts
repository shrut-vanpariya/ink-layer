export type InteractionMode = 'drawing' | 'click-through';

export type ExcalidrawToolId =
  | 'selection'
  | 'rectangle'
  | 'diamond'
  | 'ellipse'
  | 'arrow'
  | 'line'
  | 'freedraw'
  | 'text'
  | 'eraser'
  | 'hand'
  | 'frame'
  | 'laser';

export type WindowRole = 'overlay' | 'toolbar' | 'popover' | 'settings';
export type ActivePopoverKind = 'none' | 'style' | 'more';

export interface DisplayRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MonitorInfo {
  id: number;
  bounds: DisplayRect;
  workArea: DisplayRect;
  scaleFactor: number;
  isPrimary: boolean;
}

export interface DesktopLayout {
  virtualBounds: DisplayRect;
  displays: MonitorInfo[];
}

export interface ToolbarPosition {
  x: number;
  y: number;
}

export type ToolbarOrientation = 'horizontal' | 'vertical';
export type TargetDisplayPreference = 'primary' | number;

export interface TriggerAnchorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type FillStyle = 'hachure' | 'cross-hatch' | 'solid';
export type StrokeStyle = 'solid' | 'dashed' | 'dotted';
export type RoughnessLevel = 0 | 1 | 2;
export type TextAlign = 'left' | 'center' | 'right';
export type ArrowType = 'sharp' | 'round' | 'elbow';
export type ThemeMode = 'dark' | 'light';

export interface InkLayerShortcuts {
  toggleMode: string;
  toggleVisibility: string;
}

export interface AppSettings {
  settingsSchemaVersion: number;
  startWithWindows: boolean;
  showToolbarOnLaunch: boolean;
  restorePreviousDrawing: boolean;
  rememberToolbarPosition: boolean;
  startInDrawingMode: boolean;
  defaultPenColor: string;
  defaultHighlighterColor: string;
  defaultStrokeWidth: number;
  highlighterStrokeWidth: number;
  defaultBackgroundColor: string;
  defaultFillStyle: FillStyle;
  defaultStrokeStyle: StrokeStyle;
  defaultRoughness: RoughnessLevel;
  penOnlyMode: boolean;
  toolbarPosition: ToolbarPosition | null;
  toolbarCollapsed: boolean;
  toolbarOrientation: ToolbarOrientation;
  targetDisplay: TargetDisplayPreference;
  showZoomControls: boolean;
  theme: ThemeMode;
  canvasBackdropEnabled: boolean;
  canvasBackdropColor: string;
  shortcuts: InkLayerShortcuts;
}

export interface ShortcutRegistrationStatus {
  toggleMode: boolean;
  toggleVisibility: boolean;
}

export interface OverlayStateSnapshot {
  mode: InteractionMode;
  annotationsVisible: boolean;
  activeTool: ExcalidrawToolId;
  toolLocked: boolean;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: FillStyle;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  roughness: RoughnessLevel;
  fontFamily: number;
  fontSize: number;
  textAlign: TextAlign;
  arrowType: ArrowType;
  opacity: number;
  isHighlighterActive: boolean;
  canUndo: boolean;
  canRedo: boolean;
  elementCount: number;
  isEditingText: boolean;
  penDetected: boolean;
  lastSavedAt: number | null;
}

export interface PersistedScenePayload {
  type: 'excalidraw';
  version: number;
  source: string;
  elements: unknown[];
  appState: Record<string, unknown>;
  files: Record<string, unknown>;
  savedAt?: number;
}

export type OverlayCommand =
  | { type: 'set-tool'; tool: ExcalidrawToolId }
  | { type: 'toggle-tool-lock' }
  | { type: 'set-stroke-color'; color: string }
  | { type: 'set-background-color'; color: string }
  | { type: 'set-fill-style'; fillStyle: FillStyle }
  | { type: 'set-stroke-width'; width: number }
  | { type: 'set-stroke-style'; strokeStyle: StrokeStyle }
  | { type: 'set-roughness'; roughness: RoughnessLevel }
  | { type: 'set-font-family'; fontFamily: number }
  | { type: 'set-font-size'; fontSize: number }
  | { type: 'set-text-align'; textAlign: TextAlign }
  | { type: 'set-arrow-type'; arrowType: ArrowType }
  | { type: 'set-opacity'; opacity: number }
  | { type: 'activate-highlighter' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'clear-canvas' }
  | { type: 'toggle-help-dialog' }
  | { type: 'apply-settings'; settings: AppSettings }
  | { type: 'load-scene'; scene: PersistedScenePayload }
  | { type: 'request-export-png' }
  | { type: 'request-export-excalidraw' }
  | { type: 'flush-scene-save' };

export interface AppRuntimeStatus {
  version: string;
  mode: InteractionMode;
  annotationsVisible: boolean;
  toolbarVisible: boolean;
  activePopover: ActivePopoverKind;
  shortcutStatus: ShortcutRegistrationStatus;
  desktopLayout: DesktopLayout;
  activeDisplay: MonitorInfo | null;
  settings: AppSettings;
  overlayState: OverlayStateSnapshot;
}
