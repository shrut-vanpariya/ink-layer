import { describe, expect, it, vi } from 'vitest';

vi.mock('electron', () => ({
  screen: {
    getAllDisplays: () => [],
    getPrimaryDisplay: () => null,
    on: () => {},
    removeListener: () => {},
  },
}));

import {
  clampWindowToWorkAreas,
  computeOverlayTargetBounds,
  computePopoverWindowBounds,
  computeVirtualDesktopBounds,
  findNearestDisplayWorkArea,
  getDefaultToolbarPosition,
  resolveTargetDisplay,
} from '../src/main/displays/displayManager';
import type { MonitorInfo } from '../src/shared/types';

describe('displayManager', () => {
  it('computes union bounds across multi-monitor setup with negative coordinates', () => {
    const bounds = computeVirtualDesktopBounds([
      { bounds: { x: -1920, y: -200, width: 1920, height: 1080 } },
      { bounds: { x: 0, y: 0, width: 2560, height: 1440 } },
      { bounds: { x: 2560, y: 0, width: 1920, height: 1080 } },
    ]);

    expect(bounds).toEqual({
      x: -1920,
      y: -200,
      width: 6400,
      height: 1640,
    });
  });

  it('returns fallback bounds when display list is empty', () => {
    expect(computeVirtualDesktopBounds([])).toEqual({
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
    });
  });

  it('clamps floating toolbar inside nearest display work area', () => {
    const displays: MonitorInfo[] = [
      {
        id: 1,
        bounds: { x: -1920, y: 0, width: 1920, height: 1080 },
        workArea: { x: -1920, y: 0, width: 1920, height: 1040 },
        scaleFactor: 1,
        isPrimary: false,
      },
      {
        id: 2,
        bounds: { x: 0, y: 0, width: 2560, height: 1440 },
        workArea: { x: 0, y: 0, width: 2560, height: 1400 },
        scaleFactor: 1.5,
        isPrimary: true,
      },
    ];

    expect(clampWindowToWorkAreas(-2500, -100, 740, 64, displays)).toEqual({
      x: -1920,
      y: 0,
    });

    expect(clampWindowToWorkAreas(3000, 2000, 740, 64, displays)).toEqual({
      x: 2560 - 740,
      y: 1400 - 64,
    });
  });

  it('centers default toolbar position on the primary display', () => {
    const displays: MonitorInfo[] = [
      {
        id: 1,
        bounds: { x: -1920, y: 0, width: 1920, height: 1080 },
        workArea: { x: -1920, y: 0, width: 1920, height: 1040 },
        scaleFactor: 1,
        isPrimary: false,
      },
      {
        id: 2,
        bounds: { x: 0, y: 0, width: 1920, height: 1080 },
        workArea: { x: 0, y: 0, width: 1920, height: 1032 },
        scaleFactor: 1,
        isPrimary: true,
      },
    ];

    expect(getDefaultToolbarPosition(740, displays)).toEqual({
      x: (1920 - 740) / 2,
      y: 18,
    });
  });

  it('positions standalone popover above horizontal bottom-docked toolbar aligned with trigger button', () => {
    const displays: MonitorInfo[] = [
      {
        id: 1,
        bounds: { x: 0, y: 0, width: 1536, height: 864 },
        workArea: { x: 0, y: 0, width: 1536, height: 816 },
        scaleFactor: 1.25,
        isPrimary: true,
      },
    ];

    const popBounds = computePopoverWindowBounds(
      { x: 400, y: 740, width: 580, height: 58 },
      { x: 380, y: 10, width: 48, height: 36 },
      { width: 256, height: 300 },
      'horizontal',
      displays,
    );

    expect(popBounds.y).toBe(740 - 300 - 4);
    expect(popBounds.x).toBeGreaterThan(600);
    expect(findNearestDisplayWorkArea(400, 740, 580, 58, displays).height).toBe(816);
  });

  it('positions standalone popover window beside vertical right-edge toolbar without moving toolbar', () => {
    const displays: MonitorInfo[] = [
      {
        id: 1,
        bounds: { x: 0, y: 0, width: 1536, height: 864 },
        workArea: { x: 0, y: 0, width: 1536, height: 864 },
        scaleFactor: 1.25,
        isPrimary: true,
      },
    ];

    const popBounds = computePopoverWindowBounds(
      { x: 1466, y: 8, width: 59, height: 776 },
      { x: 10, y: 620, width: 32, height: 32 },
      { width: 272, height: 380 },
      'vertical',
      displays,
    );

    expect(popBounds.x).toBe(1466 - 272 - 4);
    expect(popBounds.y).toBeGreaterThan(400);
    expect(popBounds.y + popBounds.height).toBeLessThanOrEqual(864 - 4);
  });

  it('resolves target display with primary fallback', () => {
    const displays: MonitorInfo[] = [
      {
        id: 10,
        bounds: { x: 0, y: 0, width: 1536, height: 864 },
        workArea: { x: 0, y: 0, width: 1536, height: 816 },
        scaleFactor: 1.25,
        isPrimary: true,
      },
      {
        id: 20,
        bounds: { x: 1536, y: 0, width: 1920, height: 1080 },
        workArea: { x: 1584, y: 0, width: 1872, height: 1080 },
        scaleFactor: 1,
        isPrimary: false,
      },
    ];

    expect(resolveTargetDisplay('primary', displays)?.id).toBe(10);
    expect(computeOverlayTargetBounds(20, displays)).toEqual(displays[1]!.bounds);
    expect(computeOverlayTargetBounds(999, displays)).toEqual(displays[0]!.bounds);
  });
});
