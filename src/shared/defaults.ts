import type { AppSettings, InkLayerShortcuts } from './types';

export const APP_NAME = 'InkLayer';
export const APP_TAGLINE = 'Your desktop. Your canvas.';
export const APP_ID = 'com.inklayer.desktop';
export const APP_VERSION = '1.0.0';

export const DEFAULT_SHORTCUTS: InkLayerShortcuts = {
  toggleMode: 'F8',
  toggleVisibility: 'F9',
};

/**
 * Exact DEFAULT_ELEMENT_STROKE_PICKS from @excalidraw/excalidraw (v0.18.1).
 */
export const PEN_COLOR_PRESETS = [
  '#1e1e1e', // Excalidraw Black (renders light ink in dark theme)
  '#e03131', // Open Color Red 8
  '#2f9e44', // Open Color Green 8
  '#1971c2', // Open Color Blue 8
  '#f08c00', // Open Color Yellow 8
] as const;

export const HIGHLIGHTER_COLOR_PRESETS = [
  '#ffec99', // Open Color Yellow 2
  '#b2f2bb', // Open Color Green 2
  '#a5d8ff', // Open Color Blue 2
  '#ffc9c9', // Open Color Red 2
  '#f08c00', // Open Color Yellow 8
] as const;

/**
 * Exact DEFAULT_ELEMENT_BACKGROUND_PICKS from @excalidraw/excalidraw (v0.18.1).
 */
export const BACKGROUND_COLOR_PRESETS = [
  'transparent',
  '#ffc9c9', // Open Color Red 2
  '#b2f2bb', // Open Color Green 2
  '#a5d8ff', // Open Color Blue 2
  '#ffec99', // Open Color Yellow 2
] as const;

/**
 * Exact DEFAULT_CANVAS_BACKGROUND_PICKS from @excalidraw/excalidraw (v0.18.1).
 */
export const CANVAS_BACKGROUND_PRESETS = [
  '#ffffff',
  '#f8f9fa',
  '#f5faff',
  '#fffce8',
  '#fdf8f6',
] as const;

/**
 * Exact STROKE_WIDTH presets from @excalidraw/excalidraw (v0.18.1).
 */
export const STROKE_WIDTH_PRESETS = [
  { label: 'Thin', value: 1 },
  { label: 'Bold', value: 2 },
  { label: 'Extra bold', value: 4 },
] as const;

export const FILL_STYLE_PRESETS = [
  { label: 'Hachure', value: 'hachure' },
  { label: 'Cross-hatch', value: 'cross-hatch' },
  { label: 'Solid', value: 'solid' },
] as const;

export const STROKE_STYLE_PRESETS = [
  { label: 'Solid', value: 'solid' },
  { label: 'Dashed', value: 'dashed' },
  { label: 'Dotted', value: 'dotted' },
] as const;

export const SLOPPINESS_PRESETS = [
  { label: 'Architect', value: 0 },
  { label: 'Artist', value: 1 },
  { label: 'Cartoonist', value: 2 },
] as const;

export const CURRENT_SETTINGS_SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: AppSettings = {
  settingsSchemaVersion: CURRENT_SETTINGS_SCHEMA_VERSION,
  startWithWindows: false,
  showToolbarOnLaunch: true,
  restorePreviousDrawing: true,
  rememberToolbarPosition: true,
  startInDrawingMode: true,
  defaultPenColor: '#1e1e1e',
  defaultHighlighterColor: '#f08c00',
  defaultStrokeWidth: 1,
  highlighterStrokeWidth: 8,
  defaultBackgroundColor: 'transparent',
  defaultFillStyle: 'solid',
  defaultStrokeStyle: 'solid',
  defaultRoughness: 1,
  penOnlyMode: false,
  toolbarPosition: null,
  toolbarCollapsed: false,
  toolbarOrientation: 'horizontal',
  targetDisplay: 'primary',
  showZoomControls: true,
  theme: 'dark',
  canvasBackdropEnabled: false,
  canvasBackdropColor: '#ffffff',
  shortcuts: { ...DEFAULT_SHORTCUTS },
};
