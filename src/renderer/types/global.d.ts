import type { InkLayerBridge } from '@shared/ipc';

declare global {
  interface Window {
    inklayer: InkLayerBridge;
  }
}

export {};
