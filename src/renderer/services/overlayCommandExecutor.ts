import type { MutableRefObject } from 'react';
import { CaptureUpdateAction, restore } from '@excalidraw/excalidraw';
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
} from '@excalidraw/excalidraw/types';
import type { AppSettings, OverlayCommand } from '@shared/types';
import {
  buildPersistedScene,
  exportSceneToTransparentPngBase64,
  triggerNativeRedo,
  triggerNativeUndo,
} from './excalidrawService';

export interface OverlayCommandContext {
  api: ExcalidrawImperativeAPI;
  command: OverlayCommand;
  container: HTMLElement | null;
  settingsRef: MutableRefObject<AppSettings>;
  isHighlighterRef: MutableRefObject<boolean>;
  flushSceneSave: () => Promise<void>;
  onSettingsApplied: (settings: AppSettings) => void;
}

/** Resolves effective Excalidraw background color from user whiteboard preferences. */
export function getDesiredViewBackgroundColor(settings: AppSettings): string {
  return settings.canvasBackdropEnabled
    ? settings.canvasBackdropColor
    : 'transparent';
}

/** Executes a single overlay command against Excalidraw's imperative API. */
export async function applyOverlayCommand({
  api,
  command,
  container,
  settingsRef,
  isHighlighterRef,
  flushSceneSave,
  onSettingsApplied,
}: OverlayCommandContext): Promise<void> {
  const appState = api.getAppState();

  switch (command.type) {
    case 'set-tool': {
      isHighlighterRef.current = false;
      if (appState.currentItemOpacity < 100) {
        api.updateScene({
          appState: {
            currentItemOpacity: 100,
            currentItemStrokeColor:
              appState.currentItemStrokeColor ===
              settingsRef.current.defaultHighlighterColor
                ? settingsRef.current.defaultPenColor
                : appState.currentItemStrokeColor,
            currentItemStrokeWidth:
              appState.currentItemStrokeWidth ===
              settingsRef.current.highlighterStrokeWidth
                ? settingsRef.current.defaultStrokeWidth
                : appState.currentItemStrokeWidth,
          },
        });
      }
      api.setActiveTool({
        type: command.tool,
        locked: appState.activeTool.locked,
      });
      break;
    }

    case 'activate-highlighter': {
      isHighlighterRef.current = true;
      api.updateScene({
        appState: {
          currentItemStrokeColor: settingsRef.current.defaultHighlighterColor,
          currentItemStrokeWidth: settingsRef.current.highlighterStrokeWidth,
          currentItemOpacity: 45,
        },
      });
      api.setActiveTool({
        type: 'freedraw',
        locked: true,
      });
      break;
    }

    case 'toggle-tool-lock': {
      api.updateScene({
        appState: {
          activeTool: {
            ...appState.activeTool,
            locked: !appState.activeTool.locked,
          },
        },
      });
      break;
    }

    case 'set-stroke-color': {
      api.updateScene({
        appState: {
          currentItemStrokeColor: command.color,
        },
      });
      break;
    }

    case 'set-background-color': {
      api.updateScene({
        appState: {
          currentItemBackgroundColor: command.color,
        },
      });
      break;
    }

    case 'set-fill-style': {
      api.updateScene({
        appState: {
          currentItemFillStyle: command.fillStyle,
        },
      });
      break;
    }

    case 'set-stroke-width': {
      api.updateScene({
        appState: {
          currentItemStrokeWidth: command.width,
        },
      });
      break;
    }

    case 'set-stroke-style': {
      api.updateScene({
        appState: {
          currentItemStrokeStyle: command.strokeStyle,
        },
      });
      break;
    }

    case 'set-roughness': {
      api.updateScene({
        appState: {
          currentItemRoughness: command.roughness,
        },
      });
      break;
    }

    case 'set-font-family': {
      api.updateScene({
        appState: {
          currentItemFontFamily:
            command.fontFamily as AppState['currentItemFontFamily'],
        },
      });
      break;
    }

    case 'set-font-size': {
      api.updateScene({
        appState: {
          currentItemFontSize: command.fontSize,
        },
      });
      break;
    }

    case 'set-text-align': {
      api.updateScene({
        appState: {
          currentItemTextAlign: command.textAlign,
        },
      });
      break;
    }

    case 'set-arrow-type': {
      api.updateScene({
        appState: {
          currentItemArrowType: command.arrowType,
        },
      });
      break;
    }

    case 'set-opacity': {
      isHighlighterRef.current = command.opacity < 100;
      api.updateScene({
        appState: {
          currentItemOpacity: command.opacity,
        },
      });
      break;
    }

    case 'undo': {
      triggerNativeUndo(container);
      break;
    }

    case 'redo': {
      triggerNativeRedo(container);
      break;
    }

    case 'clear-canvas': {
      api.updateScene({
        elements: [],
        appState: {
          selectedElementIds: {},
          viewBackgroundColor: getDesiredViewBackgroundColor(settingsRef.current),
        },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      await flushSceneSave();
      break;
    }

    case 'toggle-help-dialog': {
      const isOpen = appState.openDialog?.name === 'help';
      api.updateScene({
        appState: {
          openDialog: isOpen ? null : { name: 'help' },
        },
      });
      break;
    }

    case 'apply-settings': {
      settingsRef.current = command.settings;
      onSettingsApplied(command.settings);
      api.updateScene({
        appState: {
          penMode: command.settings.penOnlyMode,
          theme: command.settings.theme,
          currentItemStrokeColor: isHighlighterRef.current
            ? command.settings.defaultHighlighterColor
            : command.settings.defaultPenColor,
          currentItemStrokeWidth: isHighlighterRef.current
            ? command.settings.highlighterStrokeWidth
            : command.settings.defaultStrokeWidth,
          currentItemBackgroundColor: command.settings.defaultBackgroundColor,
          currentItemFillStyle: command.settings.defaultFillStyle,
          currentItemStrokeStyle: command.settings.defaultStrokeStyle,
          currentItemRoughness: command.settings.defaultRoughness,
          viewBackgroundColor: getDesiredViewBackgroundColor(command.settings),
        },
      });
      break;
    }

    case 'load-scene': {
      const nextViewBg = getDesiredViewBackgroundColor(settingsRef.current);
      const restored = restore(
        {
          elements: command.scene.elements as never,
          appState: {
            ...command.scene.appState,
            viewBackgroundColor: nextViewBg,
          } as never,
          files: command.scene.files as BinaryFiles,
        },
        null,
        null,
      );
      api.updateScene({
        elements: restored.elements,
        appState: {
          ...restored.appState,
          viewBackgroundColor: nextViewBg,
          theme: settingsRef.current.theme,
        },
      });
      if (restored.files) {
        api.addFiles(Object.values(restored.files));
      }
      await flushSceneSave();
      break;
    }

    case 'request-export-png': {
      const base64 = await exportSceneToTransparentPngBase64(api, {
        backgroundColor: getDesiredViewBackgroundColor(settingsRef.current),
      });
      await window.inklayer.exportPng(base64);
      break;
    }

    case 'request-export-excalidraw': {
      const payload = buildPersistedScene(api);
      await window.inklayer.exportExcalidraw(JSON.stringify(payload, null, 2));
      break;
    }

    case 'flush-scene-save': {
      await flushSceneSave();
      break;
    }
  }
}
