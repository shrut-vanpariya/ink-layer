import type { OverlayCommand } from '@shared/types';

export function dispatchOverlayCommandWithSettingsSync(
  command: OverlayCommand,
  isHighlighterActive: boolean,
  focusOverlayAfter = true,
): void {
  void window.inklayer.sendOverlayCommand(command, focusOverlayAfter);

  switch (command.type) {
    case 'set-stroke-color':
      void window.inklayer.updateSettings(
        isHighlighterActive
          ? { defaultHighlighterColor: command.color }
          : { defaultPenColor: command.color },
      );
      break;
    case 'set-background-color':
      void window.inklayer.updateSettings({ defaultBackgroundColor: command.color });
      break;
    case 'set-fill-style':
      void window.inklayer.updateSettings({ defaultFillStyle: command.fillStyle });
      break;
    case 'set-stroke-width':
      void window.inklayer.updateSettings(
        isHighlighterActive
          ? { highlighterStrokeWidth: command.width }
          : { defaultStrokeWidth: command.width },
      );
      break;
    case 'set-stroke-style':
      void window.inklayer.updateSettings({ defaultStrokeStyle: command.strokeStyle });
      break;
    case 'set-roughness':
      void window.inklayer.updateSettings({ defaultRoughness: command.roughness });
      break;
  }
}
