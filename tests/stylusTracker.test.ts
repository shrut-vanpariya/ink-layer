import { describe, expect, it } from 'vitest';
import { StylusTracker } from '../src/renderer/services/stylusTracker';

function makePointerEvent(overrides: Partial<PointerEvent> = {}): PointerEvent {
  return {
    pointerId: 1,
    pointerType: 'mouse',
    pressure: 0.5,
    tiltX: 0,
    tiltY: 0,
    buttons: 1,
    timeStamp: 100,
    getCoalescedEvents: () => [],
    ...overrides,
  } as unknown as PointerEvent;
}

describe('StylusTracker', () => {
  it('captures pen pressure, tilt, and coalesced event count', () => {
    const tracker = new StylusTracker();
    expect(tracker.hasDetectedPen()).toBe(false);

    const penEvent = makePointerEvent({
      pointerId: 7,
      pointerType: 'pen',
      pressure: 0.78,
      tiltX: 14,
      tiltY: -9,
      getCoalescedEvents: () =>
        [
          makePointerEvent({ pointerType: 'pen', pressure: 0.72 }),
          makePointerEvent({ pointerType: 'pen', pressure: 0.78 }),
        ] as unknown as PointerEvent[],
    });

    const sample = tracker.inspectPointerEvent(penEvent);
    expect(tracker.hasDetectedPen()).toBe(true);
    expect(sample.pointerType).toBe('pen');
    expect(sample.pressure).toBe(0.78);
    expect(sample.tiltX).toBe(14);
    expect(sample.tiltY).toBe(-9);
    expect(sample.coalescedCount).toBe(2);
  });

  it('filters touch and mouse events when penOnlyMode is enabled', () => {
    const tracker = new StylusTracker();
    const touchEvt = makePointerEvent({ pointerType: 'touch' });
    const mouseEvt = makePointerEvent({ pointerType: 'mouse' });
    const penEvt = makePointerEvent({ pointerType: 'pen', pressure: 0.4 });

    expect(tracker.shouldIgnoreEvent(touchEvt, true)).toBe(true);
    expect(tracker.shouldIgnoreEvent(mouseEvt, true)).toBe(true);
    expect(tracker.shouldIgnoreEvent(penEvt, true)).toBe(false);
    expect(tracker.shouldIgnoreEvent(mouseEvt, false)).toBe(false);
  });

  it('detects stylus hardware eraser button (buttons & 32)', () => {
    const tracker = new StylusTracker();
    expect(
      tracker.isStylusEraserPressed(makePointerEvent({ pointerType: 'pen', buttons: 32 })),
    ).toBe(true);
    expect(
      tracker.isStylusEraserPressed(makePointerEvent({ pointerType: 'pen', buttons: 1 })),
    ).toBe(false);
  });
});
