import { vi } from 'vitest';
import { APP_VERSION, DEFAULT_SETTINGS } from '../src/shared/defaults';
import type { InkLayerBridge } from '../src/shared/ipc';
import type { AppRuntimeStatus } from '../src/shared/types';

export function createMockStatus(
  overrides: Partial<AppRuntimeStatus> = {},
): AppRuntimeStatus {
  return {
    version: APP_VERSION,
    mode: 'drawing',
    annotationsVisible: true,
    toolbarVisible: true,
    activePopover: 'none',
    shortcutStatus: { toggleMode: true, toggleVisibility: true },
    desktopLayout: {
      virtualBounds: { x: 0, y: 0, width: 1920, height: 1080 },
      displays: [
        {
          id: 1,
          bounds: { x: 0, y: 0, width: 1920, height: 1080 },
          workArea: { x: 0, y: 0, width: 1920, height: 1032 },
          scaleFactor: 1,
          isPrimary: true,
        },
      ],
    },
    activeDisplay: {
      id: 1,
      bounds: { x: 0, y: 0, width: 1920, height: 1080 },
      workArea: { x: 0, y: 0, width: 1920, height: 1032 },
      scaleFactor: 1,
      isPrimary: true,
    },
    settings: { ...DEFAULT_SETTINGS },
    overlayState: {
      mode: 'drawing',
      annotationsVisible: true,
      activeTool: 'freedraw',
      toolLocked: true,
      strokeColor: '#1e1e1e',
      backgroundColor: 'transparent',
      fillStyle: 'solid',
      strokeWidth: 1,
      strokeStyle: 'solid',
      roughness: 1,
      fontFamily: 5,
      fontSize: 20,
      textAlign: 'left',
      arrowType: 'round',
      opacity: 100,
      isHighlighterActive: false,
      canUndo: true,
      canRedo: true,
      elementCount: 3,
      isEditingText: false,
      penDetected: false,
      lastSavedAt: null,
    },
    ...overrides,
  };
}

export function createMockBridge(
  initialStatus: AppRuntimeStatus = createMockStatus(),
): InkLayerBridge {
  return {
    getRuntimeStatus: vi.fn().mockResolvedValue(initialStatus),
    setMode: vi.fn().mockResolvedValue(undefined),
    toggleMode: vi.fn().mockResolvedValue(undefined),
    toggleVisibility: vi.fn().mockResolvedValue(undefined),
    setVisibility: vi.fn().mockResolvedValue(undefined),
    sendOverlayCommand: vi.fn().mockResolvedValue(undefined),
    reportOverlayState: vi.fn(),
    saveScene: vi.fn().mockResolvedValue({ savedAt: Date.now() }),
    loadScene: vi.fn().mockResolvedValue(null),
    exportPng: vi.fn().mockResolvedValue({ canceled: true }),
    exportExcalidraw: vi.fn().mockResolvedValue({ canceled: true }),
    importExcalidraw: vi.fn().mockResolvedValue({ canceled: true }),
    getSettings: vi.fn().mockResolvedValue(initialStatus.settings),
    updateSettings: vi.fn().mockResolvedValue(initialStatus.settings),
    resetSettings: vi.fn().mockResolvedValue(initialStatus.settings),
    openSettings: vi.fn().mockResolvedValue(undefined),
    hideToolbar: vi.fn().mockResolvedValue(undefined),
    resizeToolbar: vi.fn().mockResolvedValue(undefined),
    togglePopover: vi.fn().mockResolvedValue(undefined),
    closePopover: vi.fn().mockResolvedValue(undefined),
    resizePopover: vi.fn().mockResolvedValue(undefined),
    setPickingColor: vi.fn().mockResolvedValue(undefined),
    startToolbarDrag: vi.fn().mockResolvedValue(undefined),
    moveToolbarDrag: vi.fn().mockResolvedValue(undefined),
    endToolbarDrag: vi.fn().mockResolvedValue(undefined),
    focusOverlay: vi.fn().mockResolvedValue(undefined),
    quitApp: vi.fn().mockResolvedValue(undefined),
    onRuntimeStatus: vi.fn().mockReturnValue(() => {}),
    onOverlayCommand: vi.fn().mockReturnValue(() => {}),
  };
}
