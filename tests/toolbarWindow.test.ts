import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MonitorInfo } from '../src/shared/types';

const electronState = vi.hoisted(() => ({
  cursor: { x: 400, y: 40 },
  focused: false,
  boundsLog: [] as Array<{ x: number; y: number; width: number; height: number }>,
  setBounds: vi.fn((rect: { x: number; y: number; width: number; height: number }) => {
    electronState.boundsLog.push(rect);
  }),
  setMinimumSize: vi.fn(),
  focus: vi.fn(() => {
    electronState.focused = true;
  }),
  destroy: vi.fn(),
}));

vi.mock('electron', () => {
  class MockBrowserWindow {
    webContents = {
      setWindowOpenHandler: vi.fn(),
      on: vi.fn(),
    };
    isDestroyed = () => false;
    isFocused = () => electronState.focused;
    focus = electronState.focus;
    setAlwaysOnTop = vi.fn();
    setVisibleOnAllWorkspaces = vi.fn();
    once = vi.fn();
    on = vi.fn();
    loadFile = vi.fn();
    loadURL = vi.fn();
    setMinimumSize = electronState.setMinimumSize;
    setBounds = electronState.setBounds;
    getBounds = () =>
      electronState.boundsLog.at(-1) ?? { x: 240, y: 24, width: 858, height: 59 };
    isVisible = () => true;
    showInactive = vi.fn();
    hide = vi.fn();
    moveTop = vi.fn();
    destroy = electronState.destroy;
  }

  return {
    app: {
      isPackaged: false,
      getAppPath: () => process.cwd(),
    },
    BrowserWindow: MockBrowserWindow,
    screen: {
      getCursorScreenPoint: () => ({ ...electronState.cursor }),
    },
    shell: { openExternal: vi.fn() },
  };
});

import { ToolbarWindowController } from '../src/main/windows/toolbarWindow';

const DISPLAYS: MonitorInfo[] = [
  {
    id: 1,
    bounds: { x: 0, y: 0, width: 1920, height: 1080 },
    workArea: { x: 0, y: 0, width: 1920, height: 1032 },
    scaleFactor: 1.25,
    isPrimary: true,
  },
];

describe('ToolbarWindowController main-process drag polling', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    electronState.cursor = { x: 400, y: 40 };
    electronState.focused = false;
    electronState.boundsLog = [];
    electronState.setBounds.mockClear();
    electronState.focus.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('tracks OS cursor directly across interval ticks, ignores resize while dragging, and stops cleanly on endDrag', () => {
    const controller = new ToolbarWindowController();
    controller.create(DISPLAYS, { x: 300, y: 20 }, true);
    electronState.setBounds.mockClear();

    controller.startDrag(undefined, undefined, () => DISPLAYS);
    expect(electronState.focus).toHaveBeenCalledTimes(1);

    // Identical cursor coordinates do not emit redundant setBounds calls
    vi.advanceTimersByTime(16);
    expect(electronState.setBounds).not.toHaveBeenCalled();

    // Moving cursor smoothly updates bounds monotonically in integer DIPs
    electronState.cursor = { x: 455.6, y: 92.2 };
    vi.advanceTimersByTime(10);
    expect(electronState.boundsLog.at(-1)).toEqual({
      x: 356,
      y: 72,
      width: 858,
      height: 59,
    });

    // Active drag blocks ResizeObserver bounds jitter
    const changed = controller.resize(860, 60, DISPLAYS);
    expect(changed).toBe(false);

    const endPos = controller.endDrag();
    expect(endPos).toEqual({ x: 356, y: 72 });

    // Further cursor movement after endDrag does not move the window
    electronState.setBounds.mockClear();
    electronState.cursor = { x: 800, y: 300 };
    vi.advanceTimersByTime(40);
    expect(electronState.setBounds).not.toHaveBeenCalled();
  });
});
