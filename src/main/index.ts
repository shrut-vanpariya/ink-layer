import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { app } from 'electron';
import { APP_ID } from '../shared/defaults';
import { AppController } from './appController';
import { registerIpcHandlers } from './ipc/ipcHandlers';
import { runSmokeTest } from './smokeTest';

const isSmokeTest = process.env.INKLAYER_SMOKE_TEST === '1';
if (isSmokeTest) {
  const smokeDir = path.join(os.tmpdir(), `inklayer-smoke-${process.pid}`);
  fs.mkdirSync(smokeDir, { recursive: true });
  app.setPath('userData', smokeDir);
}

// Ensure single instance on Windows (isolated userData lets smoke tests run safely alongside live sessions)
const gotLock = isSmokeTest || app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.setAppUserModelId(APP_ID);

  let controller: AppController | null = null;

  app.on('second-instance', () => {
    controller?.openInkLayer();
  });

  app.whenReady().then(() => {
    controller = new AppController(app.getPath('userData'));
    registerIpcHandlers(controller);
    controller.start();

    if (isSmokeTest) {
      void runSmokeTest(controller).catch((err) => {
        console.error('Smoke test failed:', err);
        controller?.cleanup();
        app.exit(1);
      });
    }
  });

  // InkLayer lives in the system tray; closing Settings or hiding Toolbar must not quit
  app.on('window-all-closed', () => {
    // Keep app running until explicit Exit from Tray or Toolbar
  });

  app.on('will-quit', () => {
    controller?.cleanup();
  });
}
