import { Menu, Tray, nativeImage } from 'electron';
import type {
  InteractionMode,
  MonitorInfo,
  TargetDisplayPreference,
} from '../../shared/types';
import { getAssetPath } from '../utils/paths';

export interface TrayCallbacks {
  onOpenInkLayer: () => void;
  onToggleMode: () => void;
  onToggleVisibility: () => void;
  onSelectDisplay: (target: TargetDisplayPreference) => void;
  onSaveAnnotations: () => void;
  onOpenSettings: () => void;
  onExit: () => void;
}

export class TrayManager {
  private tray: Tray | null = null;
  private callbacks: TrayCallbacks;

  constructor(callbacks: TrayCallbacks) {
    this.callbacks = callbacks;
  }

  init(
    mode: InteractionMode,
    annotationsVisible: boolean,
    shortcuts: { toggleMode: string; toggleVisibility: string },
    displays: ReadonlyArray<MonitorInfo> = [],
    targetDisplay: TargetDisplayPreference = 'primary',
  ): void {
    if (this.tray) return;

    const iconPath = getAssetPath('icons', 'tray.png');
    let image = nativeImage.createFromPath(iconPath);
    if (image.isEmpty()) {
      image = nativeImage.createFromPath(getAssetPath('icons', 'icon.png'));
    }
    this.tray = new Tray(image);
    this.tray.setToolTip('InkLayer: Your desktop. Your canvas.');

    this.tray.on('click', () => {
      this.callbacks.onOpenInkLayer();
    });

    this.updateMenu(mode, annotationsVisible, shortcuts, displays, targetDisplay);
  }

  updateMenu(
    mode: InteractionMode,
    annotationsVisible: boolean,
    shortcuts: { toggleMode: string; toggleVisibility: string },
    displays: ReadonlyArray<MonitorInfo> = [],
    targetDisplay: TargetDisplayPreference = 'primary',
  ): void {
    if (!this.tray) return;

    const modeLabel =
      mode === 'drawing'
        ? `Switch to Click-Through (${shortcuts.toggleMode})`
        : `Switch to Drawing Mode (${shortcuts.toggleMode})`;

    const visibilityLabel = annotationsVisible
      ? `Hide Annotations (${shortcuts.toggleVisibility})`
      : `Show Annotations (${shortcuts.toggleVisibility})`;

    const displaySubmenu: Electron.MenuItemConstructorOptions[] =
      displays.length > 1
        ? [
            {
              label: 'Active Display',
              submenu: [
                {
                  label: 'Primary Display (Auto)',
                  type: 'radio',
                  checked: targetDisplay === 'primary',
                  click: () => this.callbacks.onSelectDisplay('primary'),
                },
                { type: 'separator' },
                ...displays.map((d, index) => ({
                  label: `Display ${index + 1}${d.isPrimary ? ' (Primary)' : ''} · ${d.bounds.width}×${d.bounds.height}`,
                  type: 'radio' as const,
                  checked: targetDisplay === d.id,
                  click: () => this.callbacks.onSelectDisplay(d.id),
                })),
              ],
            },
          ]
        : [];

    const menu = Menu.buildFromTemplate([
      {
        label: 'Open InkLayer',
        click: () => this.callbacks.onOpenInkLayer(),
      },
      { type: 'separator' },
      {
        label: modeLabel,
        type: 'checkbox',
        checked: mode === 'drawing',
        click: () => this.callbacks.onToggleMode(),
      },
      {
        label: visibilityLabel,
        type: 'checkbox',
        checked: annotationsVisible,
        click: () => this.callbacks.onToggleVisibility(),
      },
      ...displaySubmenu,
      {
        label: 'Save Annotations...',
        click: () => this.callbacks.onSaveAnnotations(),
      },
      { type: 'separator' },
      {
        label: 'Settings...',
        click: () => this.callbacks.onOpenSettings(),
      },
      { type: 'separator' },
      {
        label: 'Exit InkLayer',
        click: () => this.callbacks.onExit(),
      },
    ]);

    this.tray.setContextMenu(menu);
  }

  destroy(): void {
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
    }
  }
}
