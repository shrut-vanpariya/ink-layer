import { exportToBlob, serializeAsJSON } from '@excalidraw/excalidraw';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import type { ExcalidrawToolId, PersistedScenePayload } from '@shared/types';

export function mapToolToExcalidraw(tool: ExcalidrawToolId): { type: ExcalidrawToolId } {
  return { type: tool };
}

export function triggerNativeUndo(container: HTMLElement | null): boolean {
  const undoBtn = container?.querySelector<HTMLButtonElement>(
    '.undo-button-container button',
  );
  if (undoBtn) {
    if (!undoBtn.disabled) {
      undoBtn.click();
    }
    return true;
  }
  return false;
}

export function triggerNativeRedo(container: HTMLElement | null): boolean {
  const redoBtn = container?.querySelector<HTMLButtonElement>(
    '.redo-button-container button',
  );
  if (redoBtn) {
    if (!redoBtn.disabled) {
      redoBtn.click();
    }
    return true;
  }
  return false;
}

export function readUndoRedoAvailability(container: HTMLElement | null): {
  canUndo: boolean;
  canRedo: boolean;
} {
  const undoBtn = container?.querySelector<HTMLButtonElement>(
    '.undo-button-container button',
  );
  const redoBtn = container?.querySelector<HTMLButtonElement>(
    '.redo-button-container button',
  );
  return {
    canUndo: undoBtn ? !undoBtn.disabled : false,
    canRedo: redoBtn ? !redoBtn.disabled : false,
  };
}

export function buildPersistedScene(
  api: ExcalidrawImperativeAPI,
): PersistedScenePayload {
  const elements = api.getSceneElements();
  const appState = api.getAppState();
  const files = api.getFiles();
  const jsonStr = serializeAsJSON(elements, appState, files, 'local');
  const parsed = JSON.parse(jsonStr) as PersistedScenePayload;
  parsed.appState = {
    ...(parsed.appState ?? {}),
    viewBackgroundColor: 'transparent',
  };
  return parsed;
}

export async function exportSceneToTransparentPngBase64(
  api: ExcalidrawImperativeAPI,
  options?: { backgroundColor?: string },
): Promise<string> {
  const elements = api.getSceneElements();
  const appState = api.getAppState();
  const files = api.getFiles();
  const bg = options?.backgroundColor;
  const hasBackdrop = Boolean(bg && bg.toLowerCase() !== 'transparent');

  const blob = await exportToBlob({
    elements,
    appState: {
      ...appState,
      exportBackground: hasBackdrop,
      viewBackgroundColor: hasBackdrop ? bg! : 'transparent',
    },
    files,
    mimeType: 'image/png',
  });

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode exported PNG'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('PNG read failed'));
    reader.readAsDataURL(blob);
  });
}
