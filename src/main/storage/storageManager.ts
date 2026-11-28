import fs from 'node:fs';
import path from 'node:path';
import {
  CURRENT_SETTINGS_SCHEMA_VERSION,
  DEFAULT_SETTINGS,
  DEFAULT_SHORTCUTS,
} from '../../shared/defaults';
import { isReservedExcalidrawShortcut } from '../../shared/excalidrawShortcuts';
import type { AppSettings, PersistedScenePayload } from '../../shared/types';

export function sanitizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS, shortcuts: { ...DEFAULT_SHORTCUTS } };
  }
  const input = raw as Partial<AppSettings>;
  const rawShortcuts =
    input.shortcuts && typeof input.shortcuts === 'object'
      ? input.shortcuts
      : DEFAULT_SHORTCUTS;

  const toggleMode =
    typeof rawShortcuts.toggleMode === 'string' &&
    rawShortcuts.toggleMode.trim().length > 0 &&
    !isReservedExcalidrawShortcut(rawShortcuts.toggleMode)
      ? rawShortcuts.toggleMode.trim()
      : DEFAULT_SHORTCUTS.toggleMode;

  const toggleVisibility =
    typeof rawShortcuts.toggleVisibility === 'string' &&
    rawShortcuts.toggleVisibility.trim().length > 0 &&
    !isReservedExcalidrawShortcut(rawShortcuts.toggleVisibility) &&
    rawShortcuts.toggleVisibility.trim().toUpperCase() !== toggleMode.toUpperCase()
      ? rawShortcuts.toggleVisibility.trim()
      : DEFAULT_SHORTCUTS.toggleVisibility;

  const toolbarPos =
    input.toolbarPosition &&
    typeof input.toolbarPosition.x === 'number' &&
    Number.isFinite(input.toolbarPosition.x) &&
    typeof input.toolbarPosition.y === 'number' &&
    Number.isFinite(input.toolbarPosition.y)
      ? { x: Math.round(input.toolbarPosition.x), y: Math.round(input.toolbarPosition.y) }
      : null;

  const schemaVersion =
    typeof input.settingsSchemaVersion === 'number'
      ? input.settingsSchemaVersion
      : 1;

  const rawStrokeWidth =
    typeof input.defaultStrokeWidth === 'number' &&
    input.defaultStrokeWidth >= 0.25 &&
    input.defaultStrokeWidth <= 20
      ? input.defaultStrokeWidth
      : DEFAULT_SETTINGS.defaultStrokeWidth;
  const strokeWidth =
    schemaVersion < CURRENT_SETTINGS_SCHEMA_VERSION && rawStrokeWidth === 2
      ? DEFAULT_SETTINGS.defaultStrokeWidth
      : rawStrokeWidth;

  const highlighterWidth =
    typeof input.highlighterStrokeWidth === 'number' &&
    input.highlighterStrokeWidth >= 0.5 &&
    input.highlighterStrokeWidth <= 32
      ? input.highlighterStrokeWidth
      : DEFAULT_SETTINGS.highlighterStrokeWidth;

  const fillStyle =
    input.defaultFillStyle === 'hachure' ||
    input.defaultFillStyle === 'cross-hatch' ||
    input.defaultFillStyle === 'solid'
      ? input.defaultFillStyle
      : DEFAULT_SETTINGS.defaultFillStyle;

  const strokeStyle =
    input.defaultStrokeStyle === 'solid' ||
    input.defaultStrokeStyle === 'dashed' ||
    input.defaultStrokeStyle === 'dotted'
      ? input.defaultStrokeStyle
      : DEFAULT_SETTINGS.defaultStrokeStyle;

  const roughness =
    input.defaultRoughness === 0 ||
    input.defaultRoughness === 1 ||
    input.defaultRoughness === 2
      ? input.defaultRoughness
      : DEFAULT_SETTINGS.defaultRoughness;

  const isLegacyPalette = schemaVersion < 2;
  const rawPenColor =
    typeof input.defaultPenColor === 'string' && input.defaultPenColor.trim().length > 0
      ? input.defaultPenColor.trim()
      : DEFAULT_SETTINGS.defaultPenColor;
  const defaultPenColor =
    isLegacyPalette && rawPenColor.toUpperCase() === '#22D3EE'
      ? DEFAULT_SETTINGS.defaultPenColor
      : rawPenColor;

  const rawHighlighterColor =
    typeof input.defaultHighlighterColor === 'string' &&
    input.defaultHighlighterColor.trim().length > 0
      ? input.defaultHighlighterColor.trim()
      : DEFAULT_SETTINGS.defaultHighlighterColor;
  const defaultHighlighterColor =
    isLegacyPalette && rawHighlighterColor.toUpperCase() === '#FACC15'
      ? DEFAULT_SETTINGS.defaultHighlighterColor
      : rawHighlighterColor;

  return {
    settingsSchemaVersion: CURRENT_SETTINGS_SCHEMA_VERSION,
    startWithWindows: Boolean(input.startWithWindows ?? DEFAULT_SETTINGS.startWithWindows),
    showToolbarOnLaunch: Boolean(input.showToolbarOnLaunch ?? DEFAULT_SETTINGS.showToolbarOnLaunch),
    restorePreviousDrawing: Boolean(
      input.restorePreviousDrawing ?? DEFAULT_SETTINGS.restorePreviousDrawing,
    ),
    rememberToolbarPosition: Boolean(
      input.rememberToolbarPosition ?? DEFAULT_SETTINGS.rememberToolbarPosition,
    ),
    startInDrawingMode: Boolean(input.startInDrawingMode ?? DEFAULT_SETTINGS.startInDrawingMode),
    defaultPenColor,
    defaultHighlighterColor,
    defaultStrokeWidth: strokeWidth,
    highlighterStrokeWidth: highlighterWidth,
    defaultBackgroundColor:
      typeof input.defaultBackgroundColor === 'string' &&
      input.defaultBackgroundColor.trim().length > 0
        ? input.defaultBackgroundColor.trim()
        : DEFAULT_SETTINGS.defaultBackgroundColor,
    defaultFillStyle: fillStyle,
    defaultStrokeStyle: strokeStyle,
    defaultRoughness: roughness,
    penOnlyMode: Boolean(input.penOnlyMode ?? DEFAULT_SETTINGS.penOnlyMode),
    toolbarPosition: toolbarPos,
    toolbarCollapsed: Boolean(input.toolbarCollapsed ?? DEFAULT_SETTINGS.toolbarCollapsed),
    toolbarOrientation:
      input.toolbarOrientation === 'vertical' ? 'vertical' : 'horizontal',
    showZoomControls: Boolean(
      input.showZoomControls ?? DEFAULT_SETTINGS.showZoomControls,
    ),
    theme: input.theme === 'light' ? 'light' : 'dark',
    canvasBackdropEnabled: Boolean(
      input.canvasBackdropEnabled ?? DEFAULT_SETTINGS.canvasBackdropEnabled,
    ),
    canvasBackdropColor:
      typeof input.canvasBackdropColor === 'string' &&
      input.canvasBackdropColor.trim().length > 0 &&
      input.canvasBackdropColor.trim().toLowerCase() !== 'transparent'
        ? input.canvasBackdropColor.trim()
        : DEFAULT_SETTINGS.canvasBackdropColor,
    shortcuts: {
      toggleMode,
      toggleVisibility,
    },
  };
}

export function sanitizeScenePayload(raw: unknown): PersistedScenePayload | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.elements)) {
    return null;
  }

  const appState =
    obj.appState && typeof obj.appState === 'object' && !Array.isArray(obj.appState)
      ? ({ ...(obj.appState as Record<string, unknown>) })
      : {};

  // Always enforce transparent desktop canvas background on load
  appState.viewBackgroundColor = 'transparent';

  const files =
    obj.files && typeof obj.files === 'object' && !Array.isArray(obj.files)
      ? ({ ...(obj.files as Record<string, unknown>) })
      : {};

  return {
    type: 'excalidraw',
    version: typeof obj.version === 'number' ? obj.version : 2,
    source: typeof obj.source === 'string' ? obj.source : 'inklayer',
    elements: obj.elements,
    appState,
    files,
    savedAt: typeof obj.savedAt === 'number' ? obj.savedAt : Date.now(),
  };
}

function writeFileAtomic(filePath: string, content: string): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, content, 'utf8');
  try {
    fs.renameSync(tempPath, filePath);
  } catch (err) {
    try {
      fs.unlinkSync(tempPath);
    } catch {
      // Best-effort cleanup if rename failed
    }
    throw err;
  }
}

export class StorageManager {
  private readonly settingsPath: string;
  private readonly scenePath: string;

  constructor(baseDir: string) {
    fs.mkdirSync(baseDir, { recursive: true });
    this.settingsPath = path.join(baseDir, 'settings.json');
    this.scenePath = path.join(baseDir, 'scene.excalidraw');
  }

  loadSettings(): AppSettings {
    try {
      if (!fs.existsSync(this.settingsPath)) {
        const defaults = sanitizeSettings(DEFAULT_SETTINGS);
        this.saveSettings(defaults);
        return defaults;
      }
      const raw = JSON.parse(fs.readFileSync(this.settingsPath, 'utf8'));
      const sanitized = sanitizeSettings(raw);
      if (
        raw &&
        typeof raw === 'object' &&
        (raw as Partial<AppSettings>).settingsSchemaVersion !==
          CURRENT_SETTINGS_SCHEMA_VERSION
      ) {
        this.saveSettings(sanitized);
      }
      return sanitized;
    } catch {
      return sanitizeSettings(DEFAULT_SETTINGS);
    }
  }

  saveSettings(settings: AppSettings): AppSettings {
    const clean = sanitizeSettings(settings);
    writeFileAtomic(this.settingsPath, JSON.stringify(clean, null, 2));
    return clean;
  }

  resetSettings(overrides: Partial<AppSettings> = {}): AppSettings {
    const defaults = sanitizeSettings({
      ...DEFAULT_SETTINGS,
      ...overrides,
    });
    return this.saveSettings(defaults);
  }

  loadScene(): PersistedScenePayload | null {
    try {
      if (!fs.existsSync(this.scenePath)) {
        return null;
      }
      const raw = JSON.parse(fs.readFileSync(this.scenePath, 'utf8'));
      return sanitizeScenePayload(raw);
    } catch {
      return null;
    }
  }

  saveScene(payload: PersistedScenePayload): { savedAt: number } {
    const clean = sanitizeScenePayload(payload);
    if (!clean) {
      throw new Error('Invalid scene payload');
    }
    const savedAt = Date.now();
    clean.savedAt = savedAt;
    writeFileAtomic(this.scenePath, JSON.stringify(clean));
    return { savedAt };
  }
}
