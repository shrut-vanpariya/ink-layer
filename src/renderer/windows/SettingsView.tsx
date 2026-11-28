import { useEffect, useState } from 'react';
import {
  Info,
  Keyboard,
  Monitor,
  PenTool,
  RotateCcw,
  Settings as SettingsIcon,
} from 'lucide-react';
import { APP_NAME, APP_TAGLINE } from '@shared/defaults';
import type { AppRuntimeStatus, AppSettings } from '@shared/types';
import { BrandMark } from '../components/BrandMark';
import { AboutTab } from '../components/Settings/AboutTab';
import { DrawingTab } from '../components/Settings/DrawingTab';
import { GeneralTab } from '../components/Settings/GeneralTab';
import { ShortcutsTab } from '../components/Settings/ShortcutsTab';

type SettingsTab = 'general' | 'drawing' | 'shortcuts' | 'about';

const SETTINGS_TABS: Array<{
  id: SettingsTab;
  label: string;
  icon: typeof SettingsIcon;
}> = [
  { id: 'general', label: 'General', icon: SettingsIcon },
  { id: 'drawing', label: 'Drawing', icon: PenTool },
  { id: 'shortcuts', label: 'Keyboard Shortcuts', icon: Keyboard },
  { id: 'about', label: 'About', icon: Info },
];

export default function SettingsView() {
  const [tab, setTab] = useState<SettingsTab>('general');
  const [status, setStatus] = useState<AppRuntimeStatus | null>(null);

  useEffect(() => {
    let active = true;
    void window.inklayer.getRuntimeStatus().then((initial) => {
      if (active) setStatus(initial);
    });
    const unsub = window.inklayer.onRuntimeStatus((next) => {
      setStatus(next);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const settings = status?.settings;

  useEffect(() => {
    document.documentElement.dataset.theme = settings?.theme ?? 'dark';
  }, [settings?.theme]);

  const updateSettings = (partial: Partial<AppSettings>) => {
    void window.inklayer.updateSettings(partial);
  };

  if (!settings || !status) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--ex-default-bg)] text-sm text-[var(--ex-text-muted)]">
        Loading InkLayer settings...
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col bg-[var(--ex-default-bg)] text-[var(--ex-on-surface)]">
      <header className="flex items-center justify-between border-b border-[var(--ex-dialog-border)] bg-[var(--ex-island-bg)] px-6 py-4">
        <div className="flex items-center gap-3">
          <BrandMark className="h-9 w-9" />
          <div>
            <h1 className="text-base font-semibold tracking-tight text-[var(--ex-on-surface)]">
              {APP_NAME} Settings
            </h1>
            <p className="text-xs text-[var(--ex-text-muted)]">{APP_TAGLINE}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void window.inklayer.resetSettings()}
          className="flex items-center gap-1.5 rounded-lg border border-[var(--ex-border-variant)] bg-[var(--ex-surface-mid)] px-3 py-1.5 text-xs font-medium text-[var(--ex-on-surface)] transition-colors hover:bg-[var(--ex-surface-high)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Defaults
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav className="w-52 shrink-0 border-r border-[var(--ex-dialog-border)] bg-[var(--ex-surface-mid)] p-3">
          <ul className="space-y-1">
            {SETTINGS_TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setTab(id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                        : 'text-[var(--ex-text-muted)] hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="ex-island mt-6 p-3 text-xs text-[var(--ex-text-muted)]">
            <div className="mb-1.5 flex items-center gap-1.5 font-medium text-[var(--ex-on-surface)]">
              <Monitor className="h-3.5 w-3.5 text-[var(--ex-primary)]" />
              Desktop Surface
            </div>
            <div>
              Displays:{' '}
              <span className="text-[var(--ex-on-surface)]">
                {status.desktopLayout.displays.length}
              </span>
            </div>
            <div>
              Span:{' '}
              <span className="text-[var(--ex-on-surface)]">
                {status.desktopLayout.virtualBounds.width}×
                {status.desktopLayout.virtualBounds.height}
              </span>
            </div>
            <div className="mt-1">
              Stylus:{' '}
              <span
                className={
                  status.overlayState.penDetected
                    ? 'text-[var(--ex-primary)]'
                    : 'text-[var(--ex-on-surface)]'
                }
              >
                {status.overlayState.penDetected ? 'Detected' : 'Waiting for pen'}
              </span>
            </div>
          </div>
        </nav>

        <main className="flex-1 overflow-y-auto p-6">
          {tab === 'general' && (
            <GeneralTab
              settings={settings}
              displays={status.desktopLayout.displays}
              onUpdate={updateSettings}
            />
          )}
          {tab === 'drawing' && (
            <DrawingTab settings={settings} onUpdate={updateSettings} />
          )}
          {tab === 'shortcuts' && (
            <ShortcutsTab
              settings={settings}
              shortcutStatus={status.shortcutStatus}
              onUpdate={updateSettings}
            />
          )}
          {tab === 'about' && <AboutTab status={status} />}
        </main>
      </div>
    </div>
  );
}
