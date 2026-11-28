import { globalShortcut } from 'electron';
import { isReservedExcalidrawShortcut } from '../../shared/excalidrawShortcuts';
import type { InkLayerShortcuts, ShortcutRegistrationStatus } from '../../shared/types';

export interface ShortcutHandlers {
  onToggleMode: () => void;
  onToggleVisibility: () => void;
}

export class ShortcutManager {
  private registeredAccelerators: string[] = [];
  private status: ShortcutRegistrationStatus = {
    toggleMode: false,
    toggleVisibility: false,
  };

  register(shortcuts: InkLayerShortcuts, handlers: ShortcutHandlers): ShortcutRegistrationStatus {
    this.unregisterAll();

    const modeOk = this.tryRegister(shortcuts.toggleMode, handlers.onToggleMode);
    const visOk = this.tryRegister(shortcuts.toggleVisibility, handlers.onToggleVisibility);

    this.status = {
      toggleMode: modeOk,
      toggleVisibility: visOk,
    };

    return { ...this.status };
  }

  getStatus(): ShortcutRegistrationStatus {
    return { ...this.status };
  }

  private tryRegister(accelerator: string, callback: () => void): boolean {
    const trimmed = accelerator.trim();
    if (!trimmed || isReservedExcalidrawShortcut(trimmed)) {
      return false;
    }

    try {
      const success = globalShortcut.register(trimmed, callback);
      if (success) {
        this.registeredAccelerators.push(trimmed);
      }
      return success;
    } catch {
      return false;
    }
  }

  unregisterAll(): void {
    for (const accel of this.registeredAccelerators) {
      try {
        globalShortcut.unregister(accel);
      } catch {
        // Ignore cleanup errors during shutdown
      }
    }
    this.registeredAccelerators = [];
    this.status = { toggleMode: false, toggleVisibility: false };
  }
}
