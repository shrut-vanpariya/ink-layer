export interface StylusSample {
  pointerId: number;
  pointerType: string;
  pressure: number;
  tiltX: number;
  tiltY: number;
  buttons: number;
  coalescedCount: number;
  timestamp: number;
}

export class StylusTracker {
  private penDetected = false;
  private lastSample: StylusSample | null = null;
  private eraserButtonActive = false;

  inspectPointerEvent(event: PointerEvent): StylusSample {
    const coalesced =
      typeof event.getCoalescedEvents === 'function'
        ? event.getCoalescedEvents()
        : [];

    if (event.pointerType === 'pen') {
      this.penDetected = true;
    }

    const sample: StylusSample = {
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      pressure: event.pressure,
      tiltX: event.tiltX,
      tiltY: event.tiltY,
      buttons: event.buttons,
      coalescedCount: coalesced.length > 0 ? coalesced.length : 1,
      timestamp: event.timeStamp,
    };

    this.lastSample = sample;
    return sample;
  }

  hasDetectedPen(): boolean {
    return this.penDetected;
  }

  getLastSample(): StylusSample | null {
    return this.lastSample;
  }

  shouldIgnoreEvent(event: PointerEvent, penOnlyMode: boolean): boolean {
    if (!penOnlyMode) return false;
    return event.pointerType !== 'pen';
  }

  isStylusEraserPressed(event: PointerEvent): boolean {
    return event.pointerType === 'pen' && (event.buttons & 32) === 32;
  }

  setEraserButtonActive(active: boolean): void {
    this.eraserButtonActive = active;
  }

  isEraserButtonActive(): boolean {
    return this.eraserButtonActive;
  }
}
