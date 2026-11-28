import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { IPC_CHANNELS } from '../src/shared/ipc';

describe('IPC channel parity between shared and sandboxed preload', () => {
  it('defines every shared IPC channel identically inside preload/index.ts', () => {
    const preloadSource = fs.readFileSync(
      path.resolve(__dirname, '../src/preload/index.ts'),
      'utf8',
    );

    for (const [key, channel] of Object.entries(IPC_CHANNELS)) {
      expect(preloadSource).toContain(`${key}: '${channel}'`);
    }
  });
});
