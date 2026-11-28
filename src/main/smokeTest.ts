import type { AppController } from './appController';

export async function runSmokeTest(controller: AppController): Promise<void> {
  const overlayWin = controller.overlayController.getWindow();
  const toolbarWin = controller.toolbarController.getWindow();

  if (!overlayWin || !toolbarWin) {
    throw new Error('Overlay or Toolbar window was not created');
  }

  const unexpectedConsoleErrors: string[] = [];
  overlayWin.webContents.on('console-message', (_e, level, message) => {
    // Excalidraw appends esm.sh as a secondary fallback URL in @font-face src;
    // our strict CSP intentionally blocks external esm.sh requests.
    if (message.includes('https://esm.sh/')) {
      return;
    }
    if (level >= 2 || message.includes('violates the following Content Security Policy')) {
      unexpectedConsoleErrors.push(message);
    }
  });

  await Promise.all([waitForLoad(overlayWin), waitForLoad(toolbarWin)]);
  await delay(1800);

  const overlayChecks = await overlayWin.webContents.executeJavaScript(`
    (() => {
      const root = document.querySelector('.inklayer-overlay-root');
      const excalidraw = document.querySelector('.excalidraw');
      const canvases = document.querySelectorAll('.excalidraw canvas');
      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const excalidrawBg = excalidraw ? getComputedStyle(excalidraw).backgroundColor : null;
      return {
        hasRoot: Boolean(root),
        hasExcalidraw: Boolean(excalidraw),
        canvasCount: canvases.length,
        bodyBg,
        excalidrawBg,
        assetPath: window.EXCALIDRAW_ASSET_PATH || null,
      };
    })()
  `);

  const toolbarChecks = await toolbarWin.webContents.executeJavaScript(`
    (() => {
      const drawBtn = document.querySelector('button[title*="Drawing Mode"]');
      const desktopBtn = document.querySelector('button[title*="Click-Through"]');
      const pill = document.querySelector('.ex-island');
      return {
        hasDrawBtn: Boolean(drawBtn),
        hasDesktopBtn: Boolean(desktopBtn),
        pillRect: pill ? pill.getBoundingClientRect().toJSON() : null,
      };
    })()
  `);
  const toolbarBounds = toolbarWin.getBounds();

  if (!overlayChecks.hasRoot || !overlayChecks.hasExcalidraw || overlayChecks.canvasCount < 1) {
    throw new Error(`Overlay failed to mount Excalidraw: ${JSON.stringify(overlayChecks)}`);
  }

  if (
    overlayChecks.bodyBg !== 'rgba(0, 0, 0, 0)' ||
    overlayChecks.excalidrawBg !== 'rgba(0, 0, 0, 0)'
  ) {
    throw new Error(`Overlay background is not transparent: ${JSON.stringify(overlayChecks)}`);
  }

  if (unexpectedConsoleErrors.length > 0) {
    throw new Error(`Console/CSP errors detected: ${unexpectedConsoleErrors.slice(0, 3).join('; ')}`);
  }

  if (!toolbarChecks.hasDrawBtn || !toolbarChecks.hasDesktopBtn) {
    throw new Error(`Toolbar failed to render mode buttons: ${JSON.stringify(toolbarChecks)}`);
  }

  // Test mode switching, visibility toggling, and scene save/load roundtrip
  controller.setMode('click-through');
  if (controller.getRuntimeStatus().mode !== 'click-through') {
    throw new Error('Failed to switch to click-through mode');
  }

  controller.setMode('drawing');
  if (controller.getRuntimeStatus().mode !== 'drawing') {
    throw new Error('Failed to switch back to drawing mode');
  }

  controller.setVisibility(false);
  if (controller.getRuntimeStatus().annotationsVisible !== false) {
    throw new Error('Failed to hide annotations');
  }

  controller.setVisibility(true);
  if (controller.getRuntimeStatus().annotationsVisible !== true) {
    throw new Error('Failed to restore annotations');
  }

  controller.saveScene({
    type: 'excalidraw',
    version: 2,
    source: 'inklayer',
    elements: [{ id: 'smoke-stroke-1', type: 'freedraw' }],
    appState: { viewBackgroundColor: 'transparent' },
    files: {},
  });
  const loaded = controller.loadScene();
  if (!loaded || loaded.elements.length !== 1) {
    throw new Error('Failed scene save/load roundtrip in smoke test');
  }

  // Reset smoke test scene back to empty
  controller.saveScene({
    type: 'excalidraw',
    version: 2,
    source: 'inklayer',
    elements: [],
    appState: { viewBackgroundColor: 'transparent' },
    files: {},
  });

  console.log(
    JSON.stringify({
      smokeTest: 'PASSED',
      overlayChecks,
      toolbarChecks,
      toolbarBounds,
      displays: controller.displayManager.getDesktopLayout().displays.length,
      virtualBounds: controller.displayManager.getDesktopLayout().virtualBounds,
      shortcuts: controller.shortcutManager.getStatus(),
    }),
  );

  controller.quit();
}

function waitForLoad(win: Electron.BrowserWindow): Promise<void> {
  if (!win.webContents.isLoading()) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    win.webContents.once('did-finish-load', () => resolve());
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
