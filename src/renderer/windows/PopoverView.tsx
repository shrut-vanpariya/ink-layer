import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { AppRuntimeStatus, OverlayCommand } from '@shared/types';
import { MorePopover, StylePopover } from '../components/Toolbar/ToolbarPopovers';
import { dispatchOverlayCommandWithSettingsSync } from '../services/commandService';

export default function PopoverView() {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<AppRuntimeStatus | null>(null);

  useEffect(() => {
    let active = true;
    void window.inklayer.getRuntimeStatus().then((initial) => {
      if (active) setStatus(initial);
    });
    const unsub = window.inklayer.onRuntimeStatus((next) => {
      setStatus(next);
    });
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        void window.inklayer.closePopover(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      active = false;
      unsub();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const theme = status?.settings.theme ?? 'dark';
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const activePopover = status?.activePopover ?? 'none';

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el || activePopover === 'none') return;

    const reportSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        void window.inklayer.resizePopover(
          Math.ceil(rect.width) + 8,
          Math.ceil(rect.height) + 8,
        );
      }
    };

    reportSize();
    const observer = new ResizeObserver(reportSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [
    activePopover,
    status?.overlayState.activeTool,
    status?.overlayState.backgroundColor,
    status?.settings.canvasBackdropEnabled,
    status?.desktopLayout.displays.length,
  ]);

  if (!status || activePopover === 'none') {
    return <div className="h-screen w-screen bg-transparent" />;
  }

  const overlay = status.overlayState;
  const isHighlighterActive = overlay.isHighlighterActive;
  const showZoomControls = status.settings.showZoomControls;
  const canvasBackdropEnabled = status.settings.canvasBackdropEnabled;
  const canvasBackdropColor = status.settings.canvasBackdropColor;

  const sendCommand = (cmd: OverlayCommand, focusOverlayAfter = true) => {
    dispatchOverlayCommandWithSettingsSync(cmd, isHighlighterActive, focusOverlayAfter);
  };

  return (
    <div
      style={{ touchAction: 'none' }}
      className="flex h-screen w-screen items-start justify-start overflow-hidden bg-transparent p-1"
    >
      <div ref={boxRef} className="inline-block">
        {activePopover === 'style' && (
          <StylePopover
            activeTool={overlay.activeTool}
            strokeColor={overlay.strokeColor}
            backgroundColor={overlay.backgroundColor}
            fillStyle={overlay.fillStyle}
            strokeWidth={overlay.strokeWidth}
            strokeStyle={overlay.strokeStyle}
            roughness={overlay.roughness}
            fontFamily={overlay.fontFamily}
            fontSize={overlay.fontSize}
            textAlign={overlay.textAlign}
            arrowType={overlay.arrowType}
            opacity={overlay.opacity}
            isHighlighterActive={isHighlighterActive}
            onPickingNativeColor={(picking) =>
              void window.inklayer.setPickingColor(picking)
            }
            onCommand={sendCommand}
            onClose={() => void window.inklayer.closePopover(true)}
          />
        )}

        {activePopover === 'more' && (
          <MorePopover
            activeTool={overlay.activeTool}
            toolLocked={overlay.toolLocked}
            showZoomControls={showZoomControls}
            theme={theme}
            canvasBackdropEnabled={canvasBackdropEnabled}
            canvasBackdropColor={canvasBackdropColor}
            displays={status.desktopLayout.displays}
            targetDisplay={status.settings.targetDisplay}
            onSelectDisplay={(target) => {
              void window.inklayer.updateSettings({ targetDisplay: target });
              void window.inklayer.closePopover(true);
            }}
            onCommand={(cmd, focusAfter) => {
              sendCommand(cmd, focusAfter);
              void window.inklayer.closePopover(focusAfter !== false);
            }}
            onToggleZoomControls={() =>
              void window.inklayer.updateSettings({
                showZoomControls: !showZoomControls,
              })
            }
            onToggleTheme={() =>
              void window.inklayer.updateSettings({
                theme: theme === 'dark' ? 'light' : 'dark',
              })
            }
            onToggleCanvasBackdrop={() =>
              void window.inklayer.updateSettings({
                canvasBackdropEnabled: !canvasBackdropEnabled,
              })
            }
            onSelectCanvasBackdropColor={(color) =>
              void window.inklayer.updateSettings({
                canvasBackdropEnabled: true,
                canvasBackdropColor: color,
              })
            }
            onImport={() => {
              void window.inklayer.closePopover(false);
              void window.inklayer.importExcalidraw();
            }}
            onOpenSettings={() => {
              void window.inklayer.closePopover(false);
              void window.inklayer.openSettings();
            }}
            onHideToolbar={() => {
              void window.inklayer.closePopover(false);
              void window.inklayer.hideToolbar();
            }}
            onQuit={() => void window.inklayer.quitApp()}
            onClose={() => void window.inklayer.closePopover(true)}
          />
        )}
      </div>
    </div>
  );
}
