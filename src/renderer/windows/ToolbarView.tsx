import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Eraser,
  Eye,
  EyeOff,
  GripHorizontal,
  GripVertical,
  Highlighter,
  LayoutPanelLeft,
  LayoutPanelTop,
  MoreHorizontal,
  MoreVertical,
  MousePointer2,
  MousePointerClick,
  Pen,
  Redo2,
  Square,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import type {
  AppRuntimeStatus,
  ExcalidrawToolId,
  OverlayCommand,
  ToolbarOrientation,
  TriggerAnchorRect,
} from '@shared/types';
import { BrandMark } from '../components/BrandMark';
import { dispatchOverlayCommandWithSettingsSync } from '../services/commandService';

interface ToolButtonDef {
  id: ExcalidrawToolId;
  label: string;
  keyHint: string;
  shortcut: string;
  icon: typeof Pen;
}

const PRIMARY_TOOLS: ToolButtonDef[] = [
  { id: 'selection', label: 'Select', keyHint: '1', shortcut: 'V / 1', icon: MousePointer2 },
  { id: 'freedraw', label: 'Pen', keyHint: '7', shortcut: 'P / 7', icon: Pen },
  { id: 'rectangle', label: 'Rectangle', keyHint: '2', shortcut: 'R / 2', icon: Square },
  { id: 'ellipse', label: 'Ellipse', keyHint: '4', shortcut: 'O / 4', icon: Circle },
  { id: 'arrow', label: 'Arrow', keyHint: '5', shortcut: 'A / 5', icon: ArrowUpRight },
  { id: 'text', label: 'Text', keyHint: '8', shortcut: 'T / 8', icon: Type },
  { id: 'eraser', label: 'Eraser', keyHint: '0', shortcut: 'E / 0', icon: Eraser },
];

export default function ToolbarView() {
  const pillRef = useRef<HTMLDivElement | null>(null);
  const styleBtnRef = useRef<HTMLButtonElement | null>(null);
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  const draggingRef = useRef(false);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const [status, setStatus] = useState<AppRuntimeStatus | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [orientation, setOrientation] = useState<ToolbarOrientation>('horizontal');

  const finishDrag = useCallback(() => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    dragCleanupRef.current?.();
    dragCleanupRef.current = null;
    void window.inklayer.endToolbarDrag();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishDrag();
        void window.inklayer.closePopover(true);
        void window.inklayer.focusOverlay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      finishDrag();
    };
  }, [finishDrag]);

  useEffect(() => {
    let active = true;
    void window.inklayer.getRuntimeStatus().then((initial) => {
      if (!active) return;
      setStatus(initial);
      setCollapsed(initial.settings.toolbarCollapsed);
      setOrientation(initial.settings.toolbarOrientation);
    });

    const unsub = window.inklayer.onRuntimeStatus((next) => {
      setStatus(next);
      setCollapsed(next.settings.toolbarCollapsed);
      setOrientation(next.settings.toolbarOrientation);
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const isLoaded = status !== null;

  // Resize only the toolbar window pill when collapsed or orientation changes (never on popover state)
  useLayoutEffect(() => {
    const pillEl = pillRef.current;
    if (!pillEl || !isLoaded) return;

    const syncSize = () => {
      const pillRect = pillEl.getBoundingClientRect();
      if (pillRect.width > 0 && pillRect.height > 0) {
        void window.inklayer.resizeToolbar(
          Math.ceil(pillRect.width) + 12,
          Math.ceil(pillRect.height) + 12,
        );
      }
    };

    syncSize();
    const observer = new ResizeObserver(syncSize);
    observer.observe(pillEl);
    return () => observer.disconnect();
  }, [isLoaded, collapsed, orientation]);

  const isHighlighterActiveState = status?.overlayState.isHighlighterActive ?? false;

  const sendCommand = useCallback(
    (command: OverlayCommand, focusOverlayAfter = true) => {
      dispatchOverlayCommandWithSettingsSync(
        command,
        isHighlighterActiveState,
        focusOverlayAfter,
      );
    },
    [isHighlighterActiveState],
  );

  const measureButtonAnchor = (
    btn: HTMLButtonElement | null,
  ): TriggerAnchorRect => {
    const pillEl = pillRef.current;
    if (!btn || !pillEl) {
      return { x: 0, y: 0, width: 32, height: 32 };
    }
    const pRect = pillEl.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    return {
      x: Math.round(bRect.left - pRect.left) + 6,
      y: Math.round(bRect.top - pRect.top) + 6,
      width: Math.round(bRect.width),
      height: Math.round(bRect.height),
    };
  };

  const handleTogglePopover = (kind: 'style' | 'more') => {
    const btn = kind === 'style' ? styleBtnRef.current : moreBtnRef.current;
    void window.inklayer.togglePopover(kind, measureButtonAnchor(btn));
  };

  const handleToggleCollapse = useCallback(() => {
    const next = !collapsed;
    setCollapsed(next);
    void window.inklayer.closePopover(false);
    void window.inklayer.updateSettings({ toolbarCollapsed: next });
  }, [collapsed]);

  const handleToggleOrientation = useCallback(() => {
    const next: ToolbarOrientation =
      orientation === 'horizontal' ? 'vertical' : 'horizontal';
    setOrientation(next);
    void window.inklayer.closePopover(false);
    void window.inklayer.updateSettings({ toolbarOrientation: next });
  }, [orientation]);

  const handleDragPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.buttons !== 1) return;
    e.preventDefault();
    draggingRef.current = true;

    const targetEl = e.currentTarget;
    try {
      targetEl.setPointerCapture(e.pointerId);
    } catch {
      // Pen drivers may reject capture before focus settles; win.focus + window listeners still track
    }

    const onWindowUp = () => {
      finishDrag();
    };

    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowUp);
    window.addEventListener('blur', onWindowUp);
    dragCleanupRef.current = () => {
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);
      window.removeEventListener('blur', onWindowUp);
    };

    // Let main poll OS screen.getCursorScreenPoint() directly so moving the HWND under
    // high-rate Windows Ink stylus input never feeds back stale Blink screenX/screenY coords.
    void window.inklayer.startToolbarDrag();
  };

  const handleDragPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    finishDrag();
  };

  const isVertical = orientation === 'vertical';
  const mode = status?.mode ?? 'drawing';
  const annotationsVisible = status?.annotationsVisible ?? true;
  const activePopover = status?.activePopover ?? 'none';
  const overlay = status?.overlayState;
  const activeTool = overlay?.activeTool ?? 'freedraw';
  const isHighlighterActive = overlay?.isHighlighterActive ?? false;
  const strokeColor = overlay?.strokeColor ?? '#1e1e1e';
  const strokeWidth = overlay?.strokeWidth ?? 1;
  const canUndo = overlay?.canUndo ?? false;
  const canRedo = overlay?.canRedo ?? false;
  const shortcuts = status?.settings.shortcuts ?? {
    toggleMode: 'F8',
    toggleVisibility: 'F9',
  };

  const dividerClass = isVertical
    ? 'my-0.5 h-px w-6 bg-[var(--ex-surface-high)]'
    : 'mx-0.5 h-5 w-px bg-[var(--ex-surface-high)]';

  const theme = status?.settings.theme ?? 'dark';

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Avoid measuring/resizing a placeholder horizontal bar before saved orientation & collapsed state arrive
  if (!isLoaded) {
    return null;
  }

  return (
    <div
      style={{ touchAction: 'none' }}
      className="flex h-screen w-screen items-start justify-start overflow-hidden bg-transparent p-1.5"
    >
      <div
        ref={pillRef}
        data-orientation={orientation}
        style={{ touchAction: 'none' }}
        className={`ex-island flex shrink-0 items-center gap-1 ${
          isVertical ? 'flex-col px-1 py-1.5' : 'flex-row px-1.5 py-1'
        }`}
      >
        {/* Drag Handle & Brand Icon */}
        <div
          onPointerDown={handleDragPointerDown}
          onPointerUp={handleDragPointerUp}
          onPointerCancel={handleDragPointerUp}
          onLostPointerCapture={finishDrag}
          style={{ touchAction: 'none' }}
          className={`flex touch-none cursor-grab items-center gap-1 rounded-md text-[var(--ex-keybinding-color)] active:cursor-grabbing hover:text-[var(--ex-on-surface)] ${
            isVertical ? 'flex-col px-1.5 py-1' : 'flex-row py-1 pl-1 pr-1.5'
          }`}
          title="Drag InkLayer toolbar"
        >
          {isVertical ? (
            <GripHorizontal className="h-3.5 w-3.5" />
          ) : (
            <GripVertical className="h-3.5 w-3.5" />
          )}
          <BrandMark className="pointer-events-none h-6 w-6 shrink-0" />
        </div>

        <div className={dividerClass} />

        {/* Mode Toggle: Draw vs Desktop Click-Through */}
        <div
          className={`flex items-center rounded-lg bg-[var(--ex-surface-mid)] p-0.5 ${
            isVertical ? 'flex-col gap-0.5' : 'flex-row'
          }`}
        >
          <button
            type="button"
            onClick={() => void window.inklayer.setMode('drawing')}
            title={`Drawing Mode (${shortcuts.toggleMode})`}
            className={`flex items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors ${
              isVertical ? 'h-8 w-8' : 'h-7 px-2'
            } ${
              mode === 'drawing'
                ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                : 'text-[var(--ex-text-muted)] hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)]'
            }`}
          >
            <Pen className="h-3.5 w-3.5 shrink-0" />
            {!isVertical && <span>Draw</span>}
          </button>
          <button
            type="button"
            onClick={() => void window.inklayer.setMode('click-through')}
            title={`Desktop Click-Through Mode (${shortcuts.toggleMode})`}
            className={`flex items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors ${
              isVertical ? 'h-8 w-8' : 'h-7 px-2'
            } ${
              mode === 'click-through'
                ? 'bg-[var(--ex-surface-high)] text-[var(--ex-on-surface)] ring-1 ring-[var(--ex-border-outline)]/60'
                : 'text-[var(--ex-text-muted)] hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)]'
            }`}
          >
            <MousePointerClick className="h-3.5 w-3.5 shrink-0" />
            {!isVertical && <span>Desktop</span>}
          </button>
        </div>

        {!collapsed && (
          <>
            <div className={dividerClass} />

            {/* Primary Excalidraw ToolIcon Strip */}
            <div
              className={`flex items-center gap-0.5 ${
                isVertical ? 'flex-col' : 'flex-row'
              }`}
            >
              {PRIMARY_TOOLS.map(({ id, label, keyHint, shortcut, icon: Icon }) => {
                const isPenSelected =
                  id === 'freedraw' && activeTool === 'freedraw' && !isHighlighterActive;
                const isActive =
                  id === 'freedraw' ? isPenSelected : activeTool === id;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      void window.inklayer.closePopover(false);
                      if (mode !== 'drawing') {
                        void window.inklayer.setMode('drawing');
                      }
                      sendCommand({ type: 'set-tool', tool: id });
                    }}
                    title={`${label} (${shortcut})`}
                    className={`relative flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                      isActive
                        ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                        : 'text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span
                      className={`pointer-events-none absolute bottom-[3px] right-[4px] text-[9px] leading-none ${
                        isActive
                          ? 'text-[var(--ex-on-primary-container)]'
                          : 'text-[var(--ex-keybinding-color)]'
                      }`}
                    >
                      {keyHint}
                    </span>
                  </button>
                );
              })}

              {/* Highlighter preset */}
              <button
                type="button"
                onClick={() => {
                  void window.inklayer.closePopover(false);
                  if (mode !== 'drawing') {
                    void window.inklayer.setMode('drawing');
                  }
                  sendCommand({ type: 'activate-highlighter' });
                }}
                title="Highlighter (Translucent Freehand)"
                className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                  activeTool === 'freedraw' && isHighlighterActive
                    ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                    : 'text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]'
                }`}
              >
                <Highlighter className="h-4 w-4" />
              </button>
            </div>

            <div className={dividerClass} />

            {/* Color & Stroke Width Trigger */}
            <button
              ref={styleBtnRef}
              type="button"
              onClick={() => handleTogglePopover('style')}
              title="Stroke color, thickness & fill"
              className={`flex items-center justify-center gap-1.5 rounded-lg transition-colors ${
                isVertical ? 'h-9 w-9 flex-col gap-0.5 px-1' : 'h-9 px-2'
              } ${
                activePopover === 'style'
                  ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                  : 'text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]'
              }`}
            >
              <span
                className="ex-swatch h-4 w-4 rounded-[4px] border border-[var(--ex-border-outline)]"
                style={{ backgroundColor: strokeColor }}
              />
              {!isVertical && (
                <span className="text-[11px] font-medium">{strokeWidth}</span>
              )}
            </button>

            <div className={dividerClass} />

            {/* Undo / Redo / Clear */}
            <div
              className={`flex items-center gap-0.5 ${
                isVertical ? 'flex-col' : 'flex-row'
              }`}
            >
              <button
                type="button"
                disabled={!canUndo}
                onClick={() => sendCommand({ type: 'undo' })}
                title="Undo (Ctrl+Z)"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ex-on-surface)] transition-colors hover:bg-[var(--ex-surface-high)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={() => sendCommand({ type: 'redo' })}
                title="Redo (Ctrl+Shift+Z)"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ex-on-surface)] transition-colors hover:bg-[var(--ex-surface-high)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Redo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => sendCommand({ type: 'clear-canvas' })}
                title="Clear all annotations"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ex-on-surface)] transition-colors hover:bg-[var(--ex-danger-bg)] hover:text-[var(--ex-danger-text)]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </>
        )}

        <div className={dividerClass} />

        {/* Visibility Toggle + Orientation + More (3-dots) + Collapse */}
        <div
          className={`flex items-center gap-0.5 ${
            isVertical ? 'flex-col' : 'flex-row'
          }`}
        >
          <button
            type="button"
            onClick={() => void window.inklayer.toggleVisibility()}
            title={
              annotationsVisible
                ? `Hide annotations (${shortcuts.toggleVisibility})`
                : `Show annotations (${shortcuts.toggleVisibility})`
            }
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              annotationsVisible
                ? 'text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]'
                : 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
            }`}
          >
            {annotationsVisible ? (
              <Eye className="h-4 w-4" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={handleToggleOrientation}
              title={
                isVertical
                  ? 'Switch to horizontal toolbar'
                  : 'Switch to vertical toolbar'
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ex-text-muted)] transition-colors hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)]"
            >
              {isVertical ? (
                <LayoutPanelTop className="h-4 w-4" />
              ) : (
                <LayoutPanelLeft className="h-4 w-4" />
              )}
            </button>
          )}

          <button
            ref={moreBtnRef}
            type="button"
            onClick={() => handleTogglePopover('more')}
            title="More Excalidraw tools & export"
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              activePopover === 'more'
                ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                : 'text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]'
            }`}
          >
            {isVertical ? (
              <MoreHorizontal className="h-4 w-4" />
            ) : (
              <MoreVertical className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleCollapse}
            title={collapsed ? 'Expand toolbar' : 'Collapse toolbar'}
            className={`flex items-center justify-center rounded-lg text-[var(--ex-keybinding-color)] transition-colors hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)] ${
              isVertical ? 'h-7 w-8' : 'h-8 w-7'
            }`}
          >
            {isVertical ? (
              collapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )
            ) : collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
