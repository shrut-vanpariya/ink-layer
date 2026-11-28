import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';

const rootDir = process.cwd();
const isWin = process.platform === 'win32';
const npxCmd = isWin ? 'npx.cmd' : 'npx';

function waitForUrl(url, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timed out waiting for ${url}`));
          return;
        }
        setTimeout(check, 250);
      });
    };
    check();
  });
}

function waitForFile(filePath, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      if (fs.existsSync(filePath)) {
        resolve();
        return;
      }
      if (Date.now() - start > timeoutMs) {
        reject(new Error(`Timed out waiting for ${filePath}`));
        return;
      }
      setTimeout(check, 250);
    };
    check();
  });
}

async function run() {
  const children = [];
  const cleanup = () => {
    for (const child of children) {
      if (!child.killed) {
        child.kill();
      }
    }
  };
  process.on('SIGINT', () => {
    cleanup();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    cleanup();
    process.exit(0);
  });

  // Generate icons & local Excalidraw font assets if missing
  if (
    !fs.existsSync(path.join(rootDir, 'assets', 'icons', 'icon.ico')) ||
    !fs.existsSync(path.join(rootDir, 'public', 'excalidraw-assets', 'fonts'))
  ) {
    await new Promise((resolve, reject) => {
      const iconGen = spawn('node', ['scripts/generate-icons.mjs'], {
        stdio: 'inherit',
        cwd: rootDir,
      });
      iconGen.on('exit', (code) =>
        code === 0 ? resolve() : reject(new Error(`Icon generation exited with ${code}`)),
      );
    });
  }

  // Start Vite dev server
  const viteProc = spawn(npxCmd, ['vite'], {
    stdio: 'inherit',
    cwd: rootDir,
    shell: isWin,
  });
  children.push(viteProc);

  // Initial TypeScript compile for Electron main + preload, then watch
  await new Promise((resolve, reject) => {
    const initialTsc = spawn(npxCmd, ['tsc', '-p', 'tsconfig.electron.json'], {
      stdio: 'inherit',
      cwd: rootDir,
      shell: isWin,
    });
    initialTsc.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`Initial Electron tsc failed with ${code}`)),
    );
  });

  const tscWatchProc = spawn(npxCmd, ['tsc', '-p', 'tsconfig.electron.json', '--watch', '--preserveWatchOutput'], {
    stdio: 'inherit',
    cwd: rootDir,
    shell: isWin,
  });
  children.push(tscWatchProc);

  const mainEntry = path.join(rootDir, 'dist-electron', 'main', 'index.js');
  await Promise.all([waitForUrl('http://localhost:5173'), waitForFile(mainEntry)]);

  const electronEnv = {
    ...process.env,
    VITE_DEV_SERVER_URL: 'http://localhost:5173',
  };
  delete electronEnv.ELECTRON_RUN_AS_NODE;

  const electronProc = spawn(npxCmd, ['electron', '.'], {
    stdio: 'inherit',
    cwd: rootDir,
    shell: isWin,
    env: electronEnv,
  });
  children.push(electronProc);

  electronProc.on('exit', (code) => {
    cleanup();
    process.exit(code ?? 0);
  });
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
