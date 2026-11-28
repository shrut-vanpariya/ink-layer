import { describe, expect, it } from 'vitest';
import {
  EXCALIDRAW_NATIVE_SHORTCUTS,
  isReservedExcalidrawShortcut,
} from '../src/shared/excalidrawShortcuts';

describe('Excalidraw keyboard shortcut preservation', () => {
  it('blocks Excalidraw native shortcuts from being overridden by InkLayer', () => {
    expect(isReservedExcalidrawShortcut('Escape')).toBe(true);
    expect(isReservedExcalidrawShortcut('Ctrl+Z')).toBe(true);
    expect(isReservedExcalidrawShortcut('Ctrl+Shift+Z')).toBe(true);
    expect(isReservedExcalidrawShortcut('P')).toBe(true);
    expect(isReservedExcalidrawShortcut('E')).toBe(true);
    expect(isReservedExcalidrawShortcut('V')).toBe(true);
    expect(isReservedExcalidrawShortcut('?')).toBe(true);
  });

  it('allows non-conflicting global shortcuts like F8, F9, and Ctrl+Alt+D', () => {
    expect(isReservedExcalidrawShortcut('F8')).toBe(false);
    expect(isReservedExcalidrawShortcut('F9')).toBe(false);
    expect(isReservedExcalidrawShortcut('Ctrl+Alt+D')).toBe(false);
  });

  it('contains verified Excalidraw tool, view, and editor shortcuts', () => {
    const actions = new Set(EXCALIDRAW_NATIVE_SHORTCUTS.map((s) => s.action));
    expect(actions.has('Draw (Freehand)')).toBe(true);
    expect(actions.has('Selection')).toBe(true);
    expect(actions.has('Eraser')).toBe(true);
    expect(actions.has('Undo')).toBe(true);
    expect(actions.has('Redo')).toBe(true);
    expect(actions.has('Keyboard shortcuts help')).toBe(true);
  });
});
