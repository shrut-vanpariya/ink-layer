import { useCallback, useEffect, useRef, useState } from 'react';
import { Excalidraw, restore } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
  ExcalidrawProps,
} from '@excalidraw/excalidraw/types';
import { DEFAULT_SETTINGS } from '@shared/defaults';
import type {
  AppSettings,
  ExcalidrawToolId,
  InteractionMode,
  OverlayCommand,
  OverlayStateSnapshot,
} from '@shared/types';
import { ZoomMinimapHud } from '../components/Drawing/ZoomMinimapHud';
import {
  buildPersistedScene,
  readUndoRedoAvailability,
} from '../services/excalidrawService';
import {
  applyOverlayCommand,
  getDesiredViewBackgroundColor,
} from '../services/overlayCommandExecutor';
import { StylusTracker } from '../services/stylusTracker';
import '../styles/overlay.css';

const SUPPORTED_TOOLS = new Set<ExcalidrawToolId>([
  'selection',
  'rectangle',
  'diamond',
  'ellipse',
  'arrow',
  'line',
  'freedraw',
  'text',
  'eraser',
  'hand',
  'frame',
  'laser',
]);

function normalizeToolId(toolType: string): ExcalidrawToolId {
  return SUPPORTED_TOOLS.has(toolType as ExcalidrawToolId)
    ? (toolType as ExcalidrawToolId)
    : 'selection';
}

export default function OverlayView() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const stylusTrackerRef = useRef(new StylusTracker());
  const settingsRef = useRef<AppSettings>(DEFAULT_SETTINGS);
  const previousToolBeforeEraserRef = useRef<ExcalidrawToolId | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const isHighlighterRef = useRef(false);
  const lastReportedRef = useRef<string>('');

  const [initialData, setInitialData] = useState<{
    elements: ReturnType<typeof restore>['elements'];
    appState: Partial<AppState>;
    files: BinaryFiles;
  } | null>(null);
  const [excalidrawApi, setExcalidrawApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const [mode, setMode] = useState<InteractionMode>('drawing');
  const [showZoomControls, setShowZoomControls] = useState(true);
  const [theme, setTheme] = useState<AppSettings['theme']>('dark');
  const [canvasBackdropEnabled, setCanvasBackdropEnabled] = useState(false);
  const [viewportHud, setViewportHud] = useState({
    zoomValue: 1,
    scrollX: 0,
    scrollY: 0,
    elementCount: 0,
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const flushSceneSave = useCallback(async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const api = apiRef.current;
    if (!api) return;
    const payload = buildPersistedScene(api);
    await window.inklayer.saveScene(payload);
  }, []);

  const scheduleAutosave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void flushSceneSave();
    }, 600);
  }, [flushSceneSave]);

  const reportSnapshot = useCallback(
    (
      elements: Parameters<NonNullable<ExcalidrawProps['onChange']>>[0],
      appState: AppState,
    ) => {
      const { canUndo, canRedo } = readUndoRedoAvailability(containerRef.current);
      const nonDeletedCount = elements.filter((el) => !el.isDeleted).length;
      const snapshot: Partial<OverlayStateSnapshot> = {
        activeTool: normalizeToolId(appState.activeTool.type),
        toolLocked: appState.activeTool.locked,
        strokeColor: appState.currentItemStrokeColor,
        backgroundColor: appState.currentItemBackgroundColor,
        fillStyle: appState.currentItemFillStyle as OverlayStateSnapshot['fillStyle'],
        strokeWidth: appState.currentItemStrokeWidth,
        strokeStyle: appState.currentItemStrokeStyle as OverlayStateSnapshot['strokeStyle'],
        roughness: (appState.currentItemRoughness === 0 ||
        appState.currentItemRoughness === 2
          ? appState.currentItemRoughness
          : 1) as OverlayStateSnapshot['roughness'],
        fontFamily: appState.currentItemFontFamily,
        fontSize: appState.currentItemFontSize,
        textAlign: appState.currentItemTextAlign as OverlayStateSnapshot['textAlign'],
        arrowType: appState.currentItemArrowType as OverlayStateSnapshot['arrowType'],
        opacity: appState.currentItemOpacity,
        isHighlighterActive: isHighlighterRef.current,
        canUndo,
        canRedo,
        elementCount: nonDeletedCount,
        isEditingText: Boolean(appState.editingTextElement),
        penDetected:
          appState.penDetected || stylusTrackerRef.current.hasDetectedPen(),
      };

      const serialized = JSON.stringify(snapshot);
      if (serialized !== lastReportedRef.current) {
        lastReportedRef.current = serialized;
        window.inklayer.reportOverlayState(snapshot);
      }

      setViewportHud((prev) =>
        prev.zoomValue === appState.zoom.value &&
        prev.scrollX === appState.scrollX &&
        prev.scrollY === appState.scrollY &&
        prev.elementCount === nonDeletedCount
          ? prev
          : {
              zoomValue: appState.zoom.value,
              scrollX: appState.scrollX,
              scrollY: appState.scrollY,
              elementCount: nonDeletedCount,
            },
      );
    },
    [],
  );

  // Sync runtime mode, theme, backdrop, and zoom-control visibility from main process
  useEffect(() => {
    const unsub = window.inklayer.onRuntimeStatus((status) => {
      setMode(status.mode);
      setShowZoomControls(status.settings.showZoomControls);
      setTheme(status.settings.theme);
      setCanvasBackdropEnabled(status.settings.canvasBackdropEnabled);
      settingsRef.current = status.settings;
    });
    return unsub;
  }, []);

  // Load initial settings and persisted scene before mounting Excalidraw
  useEffect(() => {
    let active = true;
    async function bootstrap() {
      const [status, persistedScene] = await Promise.all([
        window.inklayer.getRuntimeStatus(),
        window.inklayer.loadScene(),
      ]);
      if (!active) return;

      settingsRef.current = status.settings;
      setMode(status.mode);
      setShowZoomControls(status.settings.showZoomControls);
      setTheme(status.settings.theme);
      setCanvasBackdropEnabled(status.settings.canvasBackdropEnabled);

      const effectiveViewBg = getDesiredViewBackgroundColor(status.settings);

      const baseAppState: Partial<AppState> = {
        viewBackgroundColor: effectiveViewBg,
        currentItemStrokeColor: status.settings.defaultPenColor,
        currentItemStrokeWidth: status.settings.defaultStrokeWidth,
        currentItemStrokeStyle: status.settings.defaultStrokeStyle,
        currentItemRoughness: status.settings.defaultRoughness,
        currentItemBackgroundColor: status.settings.defaultBackgroundColor,
        currentItemFillStyle: status.settings.defaultFillStyle,
        currentItemOpacity: 100,
        penMode: status.settings.penOnlyMode,
        theme: status.settings.theme,
        activeTool: {
          type: 'freedraw',
          customType: null,
          locked: true,
          lastActiveTool: null,
        },
      };

      if (persistedScene && status.settings.restorePreviousDrawing) {
        const restored = restore(
          {
            elements: persistedScene.elements as never,
            appState: {
              ...persistedScene.appState,
              ...baseAppState,
              viewBackgroundColor: effectiveViewBg,
            } as never,
            files: persistedScene.files as BinaryFiles,
          },
          null,
          null,
        );
        setInitialData({
          elements: restored.elements,
          appState: {
            ...restored.appState,
            viewBackgroundColor: effectiveViewBg,
            theme: status.settings.theme,
          },
          files: restored.files,
        });
      } else {
        setInitialData({
          elements: [],
          appState: baseAppState,
          files: {},
        });
      }
    }
    void bootstrap();

    return () => {
      active = false;
    };
  }, []);

  // Listen to commands from main/toolbar/tray
  useEffect(() => {
    const handleCommand = async (command: OverlayCommand) => {
      const api = apiRef.current;
      if (!api) return;
      await applyOverlayCommand({
        api,
        command,
        container: containerRef.current,
        settingsRef,
        isHighlighterRef,
        flushSceneSave,
        onSettingsApplied: (nextSettings) => {
          setTheme(nextSettings.theme);
          setCanvasBackdropEnabled(nextSettings.canvasBackdropEnabled);
        },
      });
      reportSnapshot(api.getSceneElements(), api.getAppState());
    };

    const unsubCmd = window.inklayer.onOverlayCommand((cmd) => {
      void handleCommand(cmd);
    });

    const handleBeforeUnload = () => {
      void flushSceneSave();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      unsubCmd();
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [flushSceneSave, reportSnapshot]);

  // Capture-phase stylus & XP-Pen tracking (pressure, tilt, coalesced events, barrel eraser)
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const onPointerDownCapture = (event: PointerEvent) => {
      const tracker = stylusTrackerRef.current;
      tracker.inspectPointerEvent(event);

      if (tracker.shouldIgnoreEvent(event, settingsRef.current.penOnlyMode)) {
        event.stopPropagation();
        event.preventDefault();
        return;
      }

      const api = apiRef.current;
      if (api && tracker.isStylusEraserPressed(event)) {
        const currentTool = normalizeToolId(api.getAppState().activeTool.type);
        if (currentTool !== 'eraser') {
          previousToolBeforeEraserRef.current = currentTool;
          tracker.setEraserButtonActive(true);
          api.setActiveTool({ type: 'eraser' });
        }
      }
    };

    const onPointerMoveCapture = (event: PointerEvent) => {
      const tracker = stylusTrackerRef.current;
      tracker.inspectPointerEvent(event);
      if (tracker.shouldIgnoreEvent(event, settingsRef.current.penOnlyMode)) {
        event.stopPropagation();
        event.preventDefault();
      }
    };

    const onPointerUpCapture = (event: PointerEvent) => {
      const tracker = stylusTrackerRef.current;
      tracker.inspectPointerEvent(event);

      const api = apiRef.current;
      if (api && tracker.isEraserButtonActive()) {
        tracker.setEraserButtonActive(false);
        const prev = previousToolBeforeEraserRef.current;
        previousToolBeforeEraserRef.current = null;
        if (prev) {
          api.setActiveTool({
            type: prev,
            locked: api.getAppState().activeTool.locked,
          });
        }
      }
    };

    node.addEventListener('pointerdown', onPointerDownCapture, { capture: true });
    node.addEventListener('pointermove', onPointerMoveCapture, { capture: true });
    node.addEventListener('pointerup', onPointerUpCapture, { capture: true });

    return () => {
      node.removeEventListener('pointerdown', onPointerDownCapture, { capture: true });
      node.removeEventListener('pointermove', onPointerMoveCapture, { capture: true });
      node.removeEventListener('pointerup', onPointerUpCapture, { capture: true });
    };
  }, []);

  if (!initialData) {
    return <div className="inklayer-overlay-root" />;
  }

  return (
    <div
      ref={containerRef}
      data-canvas-backdrop={canvasBackdropEnabled ? 'on' : 'off'}
      className="inklayer-overlay-root"
    >
      <Excalidraw
        excalidrawAPI={(api) => {
          apiRef.current = api;
          setExcalidrawApi(api);
          reportSnapshot(api.getSceneElements(), api.getAppState());
        }}
        initialData={{
          elements: initialData.elements,
          appState: {
            ...initialData.appState,
            viewBackgroundColor:
              initialData.appState.viewBackgroundColor ?? 'transparent',
            theme,
          },
          files: initialData.files,
        }}
        theme={theme}
        autoFocus={true}
        handleKeyboardGlobally={true}
        detectScroll={false}
        UIOptions={{
          canvasActions: {
            changeViewBackgroundColor: false,
            clearCanvas: true,
            export: false,
            loadScene: false,
            saveToActiveFile: false,
            toggleTheme: false,
            saveAsImage: false,
          },
        }}
        onChange={(elements, appState) => {
          const desiredBg = settingsRef.current.canvasBackdropEnabled
            ? settingsRef.current.canvasBackdropColor
            : 'transparent';
          if (appState.viewBackgroundColor !== desiredBg && apiRef.current) {
            apiRef.current.updateScene({
              appState: { viewBackgroundColor: desiredBg },
            });
          }
          reportSnapshot(elements, appState);
          scheduleAutosave();
        }}
      />
      {mode === 'drawing' && showZoomControls && (
        <ZoomMinimapHud
          api={excalidrawApi}
          zoomValue={viewportHud.zoomValue}
          scrollX={viewportHud.scrollX}
          scrollY={viewportHud.scrollY}
          elementCount={viewportHud.elementCount}
          theme={theme}
        />
      )}
    </div>
  );
}
