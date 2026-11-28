import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ShieldCheck, Sparkles } from 'lucide-react';
import { APP_NAME, APP_TAGLINE, APP_VERSION } from '@shared/defaults';
import type { AppRuntimeStatus } from '@shared/types';
import { BrandMark } from '../BrandMark';

interface AboutTabProps {
  status: AppRuntimeStatus;
}

export function AboutTab({ status }: AboutTabProps) {
  const [copiedDiagnostics, setCopiedDiagnostics] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyVersionInfo = () => {
    const summary = [
      `${APP_NAME} v${APP_VERSION}`,
      `Theme: ${status.settings.theme}`,
      `Displays: ${status.desktopLayout.displays.length} (${status.desktopLayout.virtualBounds.width}x${status.desktopLayout.virtualBounds.height})`,
    ].join('\n');
    void navigator.clipboard?.writeText(summary);
    setCopiedDiagnostics(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopiedDiagnostics(false);
    }, 1800);
  };

  return (
    <div className="space-y-4">
      <div className="ex-island p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandMark className="h-14 w-14 shrink-0" />
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-semibold tracking-tight text-[var(--ex-on-surface)]">
                  {APP_NAME}
                </h2>
                <span className="rounded-full bg-[var(--ex-primary-container)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ex-on-primary-container)]">
                  v{APP_VERSION}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-[var(--ex-primary)]">
                {APP_TAGLINE}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyVersionInfo}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--ex-border-variant)] bg-[var(--ex-surface-mid)] px-3 py-1.5 text-xs font-medium text-[var(--ex-on-surface)] transition-colors hover:bg-[var(--ex-surface-high)]"
          >
            {copiedDiagnostics ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#69db7c]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[var(--ex-text-muted)]" />
                Copy Version Info
              </>
            )}
          </button>
        </div>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--ex-text-muted)]">
          An instant, transparent desktop annotation canvas for live walkthroughs,
          teaching, design critiques, and everyday sketching right over any workspace.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="ex-island p-4">
          <div className="mb-1.5 flex items-center gap-2 text-sm font-medium text-[var(--ex-on-surface)]">
            <ShieldCheck className="h-4 w-4 text-[var(--ex-primary)]" />
            Private &amp; Local-First
          </div>
          <p className="text-xs leading-relaxed text-[var(--ex-text-muted)]">
            Your drawings, styles, and settings stay strictly on your device. No
            accounts, no cloud sync, and no usage tracking.
          </p>
        </div>

        <div className="ex-island p-4">
          <div className="mb-1.5 flex items-center gap-2 text-sm font-medium text-[var(--ex-on-surface)]">
            <Sparkles className="h-4 w-4 text-[var(--ex-primary)]" />
            Ready for Any Workflow
          </div>
          <p className="text-xs leading-relaxed text-[var(--ex-text-muted)]">
            Switch seamlessly between annotating and clicking apps underneath, using a
            mouse, trackpad, touch screen, or drawing tablet.
          </p>
        </div>
      </div>

      <div className="ex-island divide-y divide-[var(--ex-dialog-border)] text-xs">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-[var(--ex-text-muted)]">Active shortcuts</span>
          <span className="font-medium text-[var(--ex-on-surface)]">
            {status.settings.shortcuts.toggleMode} (Draw / Desktop) ·{' '}
            {status.settings.shortcuts.toggleVisibility} (Show / Hide)
          </span>
        </div>
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-[var(--ex-text-muted)]">Detected workspace</span>
          <span className="font-medium text-[var(--ex-on-surface)]">
            {status.desktopLayout.displays.length}{' '}
            {status.desktopLayout.displays.length === 1 ? 'display' : 'displays'} ·{' '}
            {status.desktopLayout.virtualBounds.width}×
            {status.desktopLayout.virtualBounds.height}
          </span>
        </div>
        <div className="flex items-center justify-between px-4 py-3 text-[var(--ex-text-muted)]">
          <span>Drawing canvas powered by Excalidraw</span>
          <span>
            {APP_NAME} v{APP_VERSION}
          </span>
        </div>
      </div>
    </div>
  );
}
