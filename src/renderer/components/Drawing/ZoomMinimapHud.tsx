import { useEffect, useRef, useState } from 'react';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import type { ThemeMode } from '@shared/types';
import { Minus, Plus } from 'lucide-react';
import { MinimapIcon, ZoomResetIcon, ZoomToFitIcon } from '../Toolbar/ExcalidrawIcons';

interface ZoomMinimapHudProps {
  api: ExcalidrawImperativeAPI | null;
  zoomValue: number;
  scrollX: number;
  scrollY: number;
  elementCount: number;
  theme: ThemeMode;
}

const MINIMAP_W = 224;
const MINIMAP_H = 148;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 30;

export function ZoomMinimapHud({
  api,
  zoomValue,
  scrollX,
  scrollY,
  elementCount,
  theme,
}: ZoomMinimapHudProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);

  const [zoomMenuOpen, setZoomMenuOpen] = useState(false);
  const [minimapOpen, setMinimapOpen] = useState(false);
  const minimapBoundsRef = useRef({
    minX: 0,
    minY: 0,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  });

  const zoomPercent = Math.round(zoomValue * 100);
  const canZoomOut = zoomValue > MIN_ZOOM + 0.001;
  const canZoomIn = zoomValue < MAX_ZOOM - 0.001;

  // Close zoom dropdown when clicking outside the HUD or pressing Escape
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (hudRef.current && !hudRef.current.contains(e.target as Node)) {
        setZoomMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Draw Excalidraw-style muted element silhouettes + translucent viewport box
  useEffect(() => {
    if (!minimapOpen || !api) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = MINIMAP_W * dpr;
    canvas.height = MINIMAP_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, MINIMAP_W, MINIMAP_H);

    const appState = api.getAppState();
    const elements = api.getSceneElements().filter((el) => !el.isDeleted);

    const viewW = (appState.width || window.innerWidth) / appState.zoom.value;
    const viewH = (appState.height || window.innerHeight) / appState.zoom.value;
    const viewLeft = -appState.scrollX;
    const viewTop = -appState.scrollY;

    let minX = viewLeft;
    let minY = viewTop;
    let maxX = viewLeft + viewW;
    let maxY = viewTop + viewH;

    for (const el of elements) {
      if (el.x < minX) minX = el.x;
      if (el.y < minY) minY = el.y;
      if (el.x + el.width > maxX) maxX = el.x + el.width;
      if (el.y + el.height > maxY) maxY = el.y + el.height;
    }

    const pad = 120;
    minX -= pad;
    minY -= pad;
    maxX += pad;
    maxY += pad;

    const worldW = Math.max(1, maxX - minX);
    const worldH = Math.max(1, maxY - minY);
    const scale = Math.min((MINIMAP_W - 16) / worldW, (MINIMAP_H - 16) / worldH);
    const offsetX = (MINIMAP_W - worldW * scale) / 2;
    const offsetY = (MINIMAP_H - worldH * scale) / 2;

    minimapBoundsRef.current = { minX, minY, scale, offsetX, offsetY };

    const silhouetteFill =
      theme === 'dark' ? 'rgba(180, 180, 190, 0.45)' : 'rgba(110, 110, 125, 0.35)';
    const silhouetteStroke =
      theme === 'dark' ? 'rgba(195, 195, 206, 0.65)' : 'rgba(95, 95, 110, 0.55)';

    for (const el of elements) {
      const ex = offsetX + (el.x - minX) * scale;
      const ey = offsetY + (el.y - minY) * scale;
      const ew = Math.max(1.5, el.width * scale);
      const eh = Math.max(1.5, el.height * scale);

      if (
        (el.type === 'freedraw' || el.type === 'line' || el.type === 'arrow') &&
        'points' in el &&
        Array.isArray(el.points) &&
        el.points.length > 1
      ) {
        ctx.strokeStyle = silhouetteStroke;
        ctx.lineWidth = Math.max(1.2, Math.min(2.5, (el.strokeWidth || 1) * 0.7));
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        el.points.forEach((pt, idx) => {
          const px = offsetX + (el.x + pt[0] - minX) * scale;
          const py = offsetY + (el.y + pt[1] - minY) * scale;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      } else if (el.type === 'ellipse') {
        ctx.fillStyle = silhouetteFill;
        ctx.beginPath();
        ctx.ellipse(ex + ew / 2, ey + eh / 2, ew / 2, eh / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = silhouetteFill;
        ctx.fillRect(ex, ey, ew, eh);
      }
    }

    // Current viewport highlight (soft rounded indigo box matching Excalidraw's minimap)
    const vx = offsetX + (viewLeft - minX) * scale;
    const vy = offsetY + (viewTop - minY) * scale;
    const vw = viewW * scale;
    const vh = viewH * scale;
    ctx.fillStyle =
      theme === 'dark' ? 'rgba(145, 142, 225, 0.24)' : 'rgba(105, 101, 219, 0.16)';
    ctx.beginPath();
    ctx.roundRect(vx, vy, vw, vh, 4);
    ctx.fill();
  }, [api, minimapOpen, zoomValue, scrollX, scrollY, elementCount, theme]);

  const setZoomCentered = (nextZoom: number) => {
    if (!api) return;
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(nextZoom.toFixed(2))));
    const s = api.getAppState();
    const vpW = s.width || window.innerWidth;
    const vpH = s.height || window.innerHeight;
    const centerSceneX = vpW / 2 / s.zoom.value - s.scrollX;
    const centerSceneY = vpH / 2 / s.zoom.value - s.scrollY;
    const nextScrollX = vpW / 2 / clamped - centerSceneX;
    const nextScrollY = vpH / 2 / clamped - centerSceneY;

    api.updateScene({
      appState: {
        zoom: { value: clamped as typeof s.zoom.value },
        scrollX: nextScrollX,
        scrollY: nextScrollY,
      },
    });
  };

  const panFromMinimapPointer = (clientX: number, clientY: number) => {
    if (!api || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const { minX, minY, scale, offsetX, offsetY } = minimapBoundsRef.current;
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const sceneX = minX + (px - offsetX) / scale;
    const sceneY = minY + (py - offsetY) / scale;
    const s = api.getAppState();
    const vpW = (s.width || window.innerWidth) / s.zoom.value;
    const vpH = (s.height || window.innerHeight) / s.zoom.value;
    api.updateScene({
      appState: {
        scrollX: -(sceneX - vpW / 2),
        scrollY: -(sceneY - vpH / 2),
      },
    });
  };

  const triggerZoomShortcut = (key: string, shiftKey = false) => {
    setZoomMenuOpen(false);
    if (key === '0') {
      setZoomCentered(1);
      api?.updateScene({ appState: { scrollX: 0, scrollY: 0 } });
      return;
    }
    if (key === '1' && shiftKey) {
      api?.scrollToContent(api.getSceneElements(), { fitToContent: true });
      return;
    }
    if (key === '2' && shiftKey) {
      const s = api?.getAppState();
      const selected = api
        ?.getSceneElements()
        .filter((el) => s?.selectedElementIds[el.id]);
      if (selected && selected.length > 0) {
        api?.scrollToContent(selected, { fitToContent: true });
      }
    }
  };

  return (
    <div
      ref={hudRef}
      style={{ touchAction: 'none' }}
      onPointerDownCapture={(e) => e.stopPropagation()}
      onPointerMoveCapture={(e) => e.stopPropagation()}
      onPointerUpCapture={(e) => e.stopPropagation()}
      className="fixed bottom-4 left-4 z-50 flex flex-col items-start gap-2.5 select-none"
    >
      {/* Headerless Excalidraw Minimap Island Card (visible when minimap button is active & menu closed) */}
      {minimapOpen && !zoomMenuOpen && (
        <div
          aria-label="Canvas minimap"
          className="ex-island overflow-hidden rounded-xl p-1"
        >
          <canvas
            ref={canvasRef}
            style={{ width: MINIMAP_W, height: MINIMAP_H, touchAction: 'none' }}
            onWheel={(e) => {
              e.stopPropagation();
              const delta = e.deltaY < 0 ? 0.1 : -0.1;
              setZoomCentered(zoomValue + delta);
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              panFromMinimapPointer(e.clientX, e.clientY);
              const onMove = (ev: PointerEvent) =>
                panFromMinimapPointer(ev.clientX, ev.clientY);
              const onUp = () => {
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
              };
              window.addEventListener('pointermove', onMove);
              window.addEventListener('pointerup', onUp);
            }}
            className="block cursor-crosshair rounded-lg"
          />
        </div>
      )}

      {/* Excalidraw Zoom Dropdown Menu */}
      {zoomMenuOpen && (
        <div className="ex-island w-[232px] rounded-xl p-1.5 text-[13px]">
          <button
            type="button"
            disabled={!canZoomIn}
            onClick={() => {
              setZoomCentered(zoomValue + 0.1);
            }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[var(--ex-on-surface)] transition-colors hover:bg-[var(--ex-surface-high)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="flex items-center gap-2.5">
              <Plus className="h-4 w-4 text-[var(--ex-text-muted)]" />
              Zoom in
            </span>
            <span className="text-xs text-[var(--ex-text-muted)]">Ctrl++</span>
          </button>
          <button
            type="button"
            disabled={!canZoomOut}
            onClick={() => {
              setZoomCentered(zoomValue - 0.1);
            }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[var(--ex-on-surface)] transition-colors hover:bg-[var(--ex-surface-high)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="flex items-center gap-2.5">
              <Minus className="h-4 w-4 text-[var(--ex-text-muted)]" />
              Zoom out
            </span>
            <span className="text-xs text-[var(--ex-text-muted)]">Ctrl+-</span>
          </button>

          <div className="my-1.5 h-px bg-[var(--ex-border-variant)]/50" />

          <button
            type="button"
            onClick={() => triggerZoomShortcut('1', true)}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[var(--ex-on-surface)] transition-colors hover:bg-[var(--ex-surface-high)]"
          >
            <span className="flex items-center gap-2.5">
              <ZoomToFitIcon className="h-4 w-4 text-[var(--ex-text-muted)]" />
              Zoom to fit
            </span>
            <span className="text-xs text-[var(--ex-text-muted)]">Shift+1</span>
          </button>
          <button
            type="button"
            onClick={() => triggerZoomShortcut('2', true)}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[var(--ex-on-surface)] transition-colors hover:bg-[var(--ex-surface-high)]"
          >
            <span className="flex items-center gap-2.5">
              <ZoomToFitIcon className="h-4 w-4 text-[var(--ex-text-muted)]" />
              Zoom to selection
            </span>
            <span className="text-xs text-[var(--ex-text-muted)]">Shift+2</span>
          </button>
          <button
            type="button"
            onClick={() => triggerZoomShortcut('0')}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[var(--ex-on-surface)] transition-colors hover:bg-[var(--ex-surface-high)]"
          >
            <span className="flex items-center gap-2.5">
              <ZoomResetIcon className="h-4 w-4 text-[var(--ex-text-muted)]" />
              Reset zoom
            </span>
            <span className="text-xs text-[var(--ex-text-muted)]">Shift+0</span>
          </button>
        </div>
      )}

      {/* Exact Excalidraw Two-Button Capsule: [ 100% | Minimap ] */}
      <div className="flex h-9 items-center overflow-hidden rounded-lg border border-[var(--ex-dialog-border)] bg-[var(--ex-island-bg)] shadow-[var(--ex-shadow-island)]">
        <button
          type="button"
          onClick={() => setZoomMenuOpen((o) => !o)}
          onDoubleClick={() => triggerZoomShortcut('0')}
          title="Zoom options (Double-click to reset to 100%)"
          aria-label="Zoom menu"
          aria-expanded={zoomMenuOpen}
          className={`flex h-9 min-w-[56px] items-center justify-center px-3 text-[13px] font-medium tabular-nums transition-colors ${
            zoomMenuOpen
              ? 'text-[var(--ex-primary)]'
              : 'text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]'
          }`}
        >
          {zoomPercent}%
        </button>

        <button
          type="button"
          onClick={() => {
            setZoomMenuOpen(false);
            setMinimapOpen((o) => !o);
          }}
          title={minimapOpen ? 'Hide minimap' : 'Show minimap'}
          aria-label="Toggle minimap"
          aria-pressed={minimapOpen}
          className={`flex h-9 w-9 items-center justify-center transition-colors ${
            minimapOpen
              ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
              : 'text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]'
          }`}
        >
          <MinimapIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
