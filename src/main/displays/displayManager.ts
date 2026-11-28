import { screen } from 'electron';
import type {
  DesktopLayout,
  DisplayRect,
  MonitorInfo,
  TargetDisplayPreference,
  ToolbarOrientation,
  TriggerAnchorRect,
} from '../../shared/types';

/**
 * Computes the exact union bounding box across all connected displays.
 * Supports negative coordinates (monitors placed left of or above primary).
 */
export function resolveTargetDisplay(
  target: TargetDisplayPreference,
  displays: ReadonlyArray<MonitorInfo>,
): MonitorInfo | null {
  if (displays.length === 0) {
    return null;
  }
  const primary = displays.find((d) => d.isPrimary) ?? displays[0]!;
  if (typeof target === 'number') {
    return displays.find((d) => d.id === target) ?? primary;
  }
  return primary;
}

export function computeOverlayTargetBounds(
  target: TargetDisplayPreference,
  displays: ReadonlyArray<MonitorInfo>,
): DisplayRect {
  return (
    resolveTargetDisplay(target, displays)?.bounds ?? {
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
    }
  );
}

export function computeVirtualDesktopBounds(
  displays: ReadonlyArray<{ bounds: DisplayRect }>,
): DisplayRect {
  if (displays.length === 0) {
    return { x: 0, y: 0, width: 1920, height: 1080 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const display of displays) {
    const { x, y, width, height } = display.bounds;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x + width > maxX) maxX = x + width;
    if (y + height > maxY) maxY = y + height;
  }

  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

function findNearestDisplay(
  x: number,
  y: number,
  width: number,
  height: number,
  displays: ReadonlyArray<MonitorInfo>,
): MonitorInfo | null {
  if (displays.length === 0) {
    return null;
  }

  const centerX = x + width / 2;
  const centerY = y + height / 2;

  let bestDisplay = displays[0]!;
  let bestDist = Infinity;

  for (const d of displays) {
    const wa = d.workArea;
    const dx =
      centerX < wa.x
        ? wa.x - centerX
        : centerX > wa.x + wa.width
          ? centerX - (wa.x + wa.width)
          : 0;
    const dy =
      centerY < wa.y
        ? wa.y - centerY
        : centerY > wa.y + wa.height
          ? centerY - (wa.y + wa.height)
          : 0;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) {
      bestDist = dist;
      bestDisplay = d;
    }
  }

  return bestDisplay;
}

/**
 * Clamps a floating window position so it stays visible within the nearest display workArea.
 */
export function clampWindowToWorkAreas(
  x: number,
  y: number,
  width: number,
  height: number,
  displays: ReadonlyArray<MonitorInfo>,
): { x: number; y: number } {
  const nearest = findNearestDisplay(x, y, width, height, displays);
  if (!nearest) {
    return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
  }

  const wa = nearest.workArea;
  const maxX = Math.max(wa.x, wa.x + wa.width - width);
  const maxY = Math.max(wa.y, wa.y + wa.height - height);

  return {
    x: Math.round(Math.min(Math.max(x, wa.x), maxX)),
    y: Math.round(Math.min(Math.max(y, wa.y), maxY)),
  };
}

export function getDefaultToolbarPosition(
  toolbarWidth: number,
  displays: ReadonlyArray<MonitorInfo>,
): { x: number; y: number } {
  const primary = displays.find((d) => d.isPrimary) ?? displays[0];
  if (!primary) {
    return { x: 240, y: 24 };
  }
  const wa = primary.workArea;
  return {
    x: Math.round(wa.x + Math.max(16, (wa.width - toolbarWidth) / 2)),
    y: Math.round(wa.y + 18),
  };
}

export function findNearestDisplayWorkArea(
  x: number,
  y: number,
  width: number,
  height: number,
  displays: ReadonlyArray<MonitorInfo>,
): DisplayRect {
  return (
    findNearestDisplay(x, y, width, height, displays)?.workArea ?? {
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
    }
  );
}

/**
 * Computes exact screen bounds for the standalone Popover BrowserWindow so it opens
 * directly beside (vertical) or above/below (horizontal) its trigger button without
 * ever resizing or disturbing the floating toolbar window.
 */
export function computePopoverWindowBounds(
  toolbarBounds: DisplayRect,
  triggerRect: TriggerAnchorRect | null,
  popoverSize: { width: number; height: number },
  orientation: ToolbarOrientation,
  displays: ReadonlyArray<MonitorInfo>,
): DisplayRect {
  const wa = findNearestDisplayWorkArea(
    toolbarBounds.x,
    toolbarBounds.y,
    toolbarBounds.width,
    toolbarBounds.height,
    displays,
  );

  const popW = Math.max(40, Math.round(popoverSize.width));
  const popH = Math.max(40, Math.round(popoverSize.height));
  const margin = 4;

  if (orientation === 'vertical') {
    const spaceRight = wa.x + wa.width - (toolbarBounds.x + toolbarBounds.width);
    const spaceLeft = toolbarBounds.x - wa.x;
    const openRight = spaceRight >= popW + margin || spaceRight >= spaceLeft;

    const rawX = openRight
      ? toolbarBounds.x + toolbarBounds.width + margin
      : toolbarBounds.x - popW - margin;
    const x = Math.round(
      Math.min(Math.max(rawX, wa.x + margin), wa.x + wa.width - popW - margin),
    );

    const desiredY = triggerRect
      ? toolbarBounds.y + triggerRect.y + triggerRect.height / 2 - popH / 2
      : toolbarBounds.y + margin;
    const maxY = Math.max(wa.y + margin, wa.y + wa.height - popH - margin);
    const y = Math.round(Math.min(Math.max(desiredY, wa.y + margin), maxY));

    return { x, y, width: popW, height: popH };
  }

  // Horizontal toolbar
  const spaceBelow = wa.y + wa.height - (toolbarBounds.y + toolbarBounds.height);
  const spaceAbove = toolbarBounds.y - wa.y;
  const openBelow = spaceBelow >= popH + margin || spaceBelow >= spaceAbove;

  const desiredX = triggerRect
    ? toolbarBounds.x + triggerRect.x + triggerRect.width / 2 - popW / 2
    : toolbarBounds.x + toolbarBounds.width - popW;
  const maxX = Math.max(wa.x + margin, wa.x + wa.width - popW - margin);
  const x = Math.round(Math.min(Math.max(desiredX, wa.x + margin), maxX));

  const rawY = openBelow
    ? toolbarBounds.y + toolbarBounds.height + margin
    : toolbarBounds.y - popH - margin;
  const maxY = Math.max(wa.y + margin, wa.y + wa.height - popH - margin);
  const y = Math.round(Math.min(Math.max(rawY, wa.y + margin), maxY));

  return { x, y, width: popW, height: popH };
}

export class DisplayManager {
  private listeners: Array<() => void> = [];

  getDesktopLayout(): DesktopLayout {
    const allDisplays = screen.getAllDisplays();
    const primary = screen.getPrimaryDisplay();

    const displays: MonitorInfo[] = allDisplays.map((d) => ({
      id: d.id,
      bounds: { ...d.bounds },
      workArea: { ...d.workArea },
      scaleFactor: d.scaleFactor,
      isPrimary: d.id === primary.id,
    }));

    return {
      virtualBounds: computeVirtualDesktopBounds(displays),
      displays,
    };
  }

  onLayoutChanged(callback: (layout: DesktopLayout) => void): () => void {
    const notify = () => {
      callback(this.getDesktopLayout());
    };

    screen.on('display-added', notify);
    screen.on('display-removed', notify);
    screen.on('display-metrics-changed', notify);

    const unsubscribe = () => {
      screen.removeListener('display-added', notify);
      screen.removeListener('display-removed', notify);
      screen.removeListener('display-metrics-changed', notify);
    };
    this.listeners.push(unsubscribe);
    return unsubscribe;
  }

  dispose(): void {
    for (const unsub of this.listeners) {
      unsub();
    }
    this.listeners = [];
  }
}
