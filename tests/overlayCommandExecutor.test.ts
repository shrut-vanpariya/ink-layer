import { describe, expect, it, vi } from 'vitest';

vi.mock('@excalidraw/excalidraw', () => ({
  CaptureUpdateAction: { IMMEDIATELY: 'IMMEDIATELY' },
  restore: vi.fn((scene: { elements: unknown[]; appState: Record<string, unknown>; files: Record<string, unknown> }) => scene),
  exportToBlob: vi.fn(),
  serializeAsJSON: vi.fn(),
}));

import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { DEFAULT_SETTINGS } from '../src/shared/defaults';
import {
  applyOverlayCommand,
  getDesiredViewBackgroundColor,
} from '../src/renderer/services/overlayCommandExecutor';

function createFakeContext(settingsOverrides: Partial<typeof DEFAULT_SETTINGS> = {}) {
  const settingsRef = {
    current: { ...DEFAULT_SETTINGS, ...settingsOverrides },
  };
  const isHighlighterRef = { current: false };
  let appState = {
    activeTool: { type: 'freedraw', locked: true },
    currentItemOpacity: 100,
    currentItemStrokeColor: settingsRef.current.defaultPenColor,
    currentItemStrokeWidth: settingsRef.current.defaultStrokeWidth,
    openDialog: null as { name: string } | null,
  };

  const updateScene = vi.fn((patch: { appState?: Record<string, unknown> }) => {
    if (patch.appState) {
      appState = { ...appState, ...patch.appState };
    }
  });
  const setActiveTool = vi.fn((next: { type: string; locked?: boolean }) => {
    appState = {
      ...appState,
      activeTool: { type: next.type, locked: Boolean(next.locked) },
    };
  });
  const flushSceneSave = vi.fn().mockResolvedValue(undefined);
  const onSettingsApplied = vi.fn();

  const api = {
    getAppState: () => appState,
    getSceneElements: () => [],
    getFiles: () => ({}),
    updateScene,
    setActiveTool,
    addFiles: vi.fn(),
  } as unknown as ExcalidrawImperativeAPI;

  return {
    api,
    settingsRef,
    isHighlighterRef,
    flushSceneSave,
    onSettingsApplied,
    updateScene,
    setActiveTool,
  };
}

describe('overlayCommandExecutor', () => {
  it('switches cleanly between translucent highlighter and normal pen settings', async () => {
    const ctx = createFakeContext();

    await applyOverlayCommand({
      api: ctx.api,
      command: { type: 'activate-highlighter' },
      container: null,
      settingsRef: ctx.settingsRef,
      isHighlighterRef: ctx.isHighlighterRef,
      flushSceneSave: ctx.flushSceneSave,
      onSettingsApplied: ctx.onSettingsApplied,
    });

    expect(ctx.isHighlighterRef.current).toBe(true);
    expect(ctx.updateScene).toHaveBeenCalledWith({
      appState: {
        currentItemStrokeColor: DEFAULT_SETTINGS.defaultHighlighterColor,
        currentItemStrokeWidth: DEFAULT_SETTINGS.highlighterStrokeWidth,
        currentItemOpacity: 45,
      },
    });

    await applyOverlayCommand({
      api: ctx.api,
      command: { type: 'set-tool', tool: 'rectangle' },
      container: null,
      settingsRef: ctx.settingsRef,
      isHighlighterRef: ctx.isHighlighterRef,
      flushSceneSave: ctx.flushSceneSave,
      onSettingsApplied: ctx.onSettingsApplied,
    });

    expect(ctx.isHighlighterRef.current).toBe(false);
    expect(ctx.setActiveTool).toHaveBeenCalledWith({ type: 'rectangle', locked: true });
    expect(ctx.updateScene).toHaveBeenLastCalledWith({
      appState: {
        currentItemOpacity: 100,
        currentItemStrokeColor: DEFAULT_SETTINGS.defaultPenColor,
        currentItemStrokeWidth: DEFAULT_SETTINGS.defaultStrokeWidth,
      },
    });
  });

  it('preserves active whiteboard background color when clearing canvas', async () => {
    const ctx = createFakeContext({
      canvasBackdropEnabled: true,
      canvasBackdropColor: '#fffce8',
    });

    expect(getDesiredViewBackgroundColor(ctx.settingsRef.current)).toBe('#fffce8');

    await applyOverlayCommand({
      api: ctx.api,
      command: { type: 'clear-canvas' },
      container: null,
      settingsRef: ctx.settingsRef,
      isHighlighterRef: ctx.isHighlighterRef,
      flushSceneSave: ctx.flushSceneSave,
      onSettingsApplied: ctx.onSettingsApplied,
    });

    expect(ctx.updateScene).toHaveBeenCalledWith(
      expect.objectContaining({
        elements: [],
        appState: {
          selectedElementIds: {},
          viewBackgroundColor: '#fffce8',
        },
      }),
    );
    expect(ctx.flushSceneSave).toHaveBeenCalledTimes(1);
  });
});
