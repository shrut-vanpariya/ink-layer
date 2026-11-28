import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/shared/defaults';
import {
  StorageManager,
  sanitizeScenePayload,
  sanitizeSettings,
} from '../src/main/storage/storageManager';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'inklayer-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('StorageManager & sanitization', () => {
  it('initializes default settings and persists updates atomically', () => {
    const dir = createTempDir();
    const storage = new StorageManager(dir);

    const initial = storage.loadSettings();
    expect(initial).toEqual(DEFAULT_SETTINGS);
    expect(initial.startWithWindows).toBe(false);

    const updated = storage.saveSettings({
      ...initial,
      defaultPenColor: '#e03131',
      defaultStrokeWidth: 0.25,
      penOnlyMode: true,
      toolbarPosition: { x: -420, y: 36 },
      toolbarOrientation: 'vertical',
      theme: 'light',
      canvasBackdropEnabled: true,
      canvasBackdropColor: '#fffce8',
    });

    expect(updated.defaultPenColor).toBe('#e03131');
    expect(updated.defaultStrokeWidth).toBe(0.25);
    expect(updated.penOnlyMode).toBe(true);
    expect(updated.toolbarPosition).toEqual({ x: -420, y: 36 });
    expect(updated.toolbarOrientation).toBe('vertical');
    expect(updated.theme).toBe('light');
    expect(updated.canvasBackdropEnabled).toBe(true);
    expect(updated.canvasBackdropColor).toBe('#fffce8');

    const reloaded = storage.loadSettings();
    expect(reloaded).toEqual(updated);
  });

  it('rejects reserved Excalidraw shortcuts when sanitizing settings', () => {
    const clean = sanitizeSettings({
      shortcuts: {
        toggleMode: 'Escape',
        toggleVisibility: 'P',
      },
    });

    expect(clean.shortcuts.toggleMode).toBe('F8');
    expect(clean.shortcuts.toggleVisibility).toBe('F9');
  });

  it('enforces transparent viewBackgroundColor on scene persistence and import', () => {
    const dir = createTempDir();
    const storage = new StorageManager(dir);

    storage.saveScene({
      type: 'excalidraw',
      version: 2,
      source: 'inklayer',
      elements: [{ id: 'el-1', type: 'freedraw' }],
      appState: { viewBackgroundColor: '#ffffff', zoom: { value: 1 } },
      files: {},
    });

    const loaded = storage.loadScene();
    expect(loaded).not.toBeNull();
    expect(loaded?.elements).toHaveLength(1);
    expect(loaded?.appState.viewBackgroundColor).toBe('transparent');
  });

  it('migrates legacy pre-alignment #22D3EE pen default to #1e1e1e and schema v2 width 2 to Thin (1)', () => {
    const clean = sanitizeSettings({
      defaultPenColor: '#22D3EE',
      defaultHighlighterColor: '#FACC15',
    });

    expect(clean.defaultPenColor).toBe('#1e1e1e');
    expect(clean.defaultHighlighterColor).toBe('#f08c00');
    expect(clean.defaultStrokeWidth).toBe(1);

    const v2Clean = sanitizeSettings({
      settingsSchemaVersion: 2,
      defaultStrokeWidth: 2,
    });
    expect(v2Clean.defaultStrokeWidth).toBe(1);
  });

  it('returns null for malformed scene payloads', () => {
    expect(sanitizeScenePayload(null)).toBeNull();
    expect(sanitizeScenePayload({ elements: 'invalid' })).toBeNull();
  });
});
