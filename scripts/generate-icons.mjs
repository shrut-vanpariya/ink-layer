import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import pngToIco from 'png-to-ico';

const rootDir = process.cwd();
const iconsDir = path.join(rootDir, 'assets', 'icons');
fs.mkdirSync(iconsDir, { recursive: true });

// Original InkLayer icon: layered desktop screens with a glowing cyan ink stroke and stylus pen.
const appIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B1120"/>
      <stop offset="100%" stop-color="#172033"/>
    </linearGradient>
    <linearGradient id="layerBack" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
    <linearGradient id="layerFront" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1E293B" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#0F172A" stop-opacity="0.95"/>
    </linearGradient>
    <linearGradient id="inkStroke" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0EA5E9"/>
      <stop offset="50%" stop-color="#22D3EE"/>
      <stop offset="100%" stop-color="#67E8F9"/>
    </linearGradient>
    <linearGradient id="penBody" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="100%" stop-color="#CBD5E1"/>
    </linearGradient>
  </defs>

  <!-- App badge background -->
  <rect x="24" y="24" width="464" height="464" rx="108" fill="url(#bgGrad)" stroke="#334155" stroke-width="8"/>

  <!-- Back desktop screen layer -->
  <rect x="86" y="102" width="256" height="196" rx="28" fill="url(#layerBack)" stroke="#475569" stroke-width="8"/>
  <circle cx="118" cy="132" r="7" fill="#64748B"/>
  <circle cx="142" cy="132" r="7" fill="#64748B"/>
  <circle cx="166" cy="132" r="7" fill="#64748B"/>

  <!-- Front transparent annotation layer -->
  <rect x="134" y="158" width="280" height="218" rx="30" fill="url(#layerFront)" stroke="#38BDF8" stroke-width="8"/>

  <!-- Ink stroke drawn across the layered screens -->
  <path
    d="M 176 318 C 216 326, 224 238, 272 246 C 314 252, 314 298, 356 266"
    fill="none"
    stroke="url(#inkStroke)"
    stroke-width="22"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
  <path
    d="M 176 318 C 216 326, 224 238, 272 246 C 314 252, 314 298, 356 266"
    fill="none"
    stroke="#E0F2FE"
    stroke-width="6"
    stroke-linecap="round"
    stroke-linejoin="round"
    opacity="0.7"
  />

  <!-- Stylus pen hovering at stroke endpoint -->
  <g transform="translate(358, 258) rotate(-40)">
    <!-- Pen tip -->
    <polygon points="0,0 18,-44 -18,-44" fill="#38BDF8"/>
    <polygon points="0,0 7,-18 -7,-18" fill="#E0F2FE"/>
    <!-- Pen collar -->
    <rect x="-18" y="-64" width="36" height="20" rx="4" fill="#0284C7"/>
    <!-- Pen barrel -->
    <rect x="-20" y="-210" width="40" height="146" rx="14" fill="url(#penBody)"/>
    <!-- Grip accent -->
    <rect x="-20" y="-108" width="40" height="18" fill="#0EA5E9"/>
  </g>
</svg>`;

// High-contrast tray icon optimized for 16x16 / 32x32 Windows 11 taskbar
const trayIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect x="4" y="4" width="56" height="56" rx="14" fill="#0F172A" stroke="#38BDF8" stroke-width="4"/>
  <path
    d="M 14 44 C 22 46, 24 26, 33 28 C 40 30, 40 40, 48 30"
    fill="none"
    stroke="#22D3EE"
    stroke-width="6"
    stroke-linecap="round"
  />
  <g transform="translate(46, 28) rotate(-40)">
    <polygon points="0,0 6,-12 -6,-12" fill="#38BDF8"/>
    <rect x="-6" y="-34" width="12" height="22" rx="4" fill="#F8FAFC"/>
  </g>
</svg>`;

function renderPng(svg, size) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
  });
  return resvg.render().asPng();
}

async function main() {
  fs.writeFileSync(path.join(iconsDir, 'icon.svg'), appIconSvg, 'utf8');
  fs.writeFileSync(path.join(iconsDir, 'tray.svg'), trayIconSvg, 'utf8');

  const png512 = renderPng(appIconSvg, 512);
  const png256 = renderPng(appIconSvg, 256);
  const png128 = renderPng(appIconSvg, 128);
  const png64 = renderPng(appIconSvg, 64);
  const png48 = renderPng(appIconSvg, 48);
  const png32 = renderPng(appIconSvg, 32);
  const png16 = renderPng(appIconSvg, 16);

  fs.writeFileSync(path.join(iconsDir, 'icon.png'), png256);
  fs.writeFileSync(path.join(iconsDir, 'icon-512.png'), png512);
  fs.writeFileSync(path.join(iconsDir, 'tray.png'), renderPng(trayIconSvg, 32));
  fs.writeFileSync(path.join(iconsDir, 'tray@2x.png'), renderPng(trayIconSvg, 64));

  const icoBuffer = await pngToIco([png16, png32, png48, png64, png128, png256]);
  fs.writeFileSync(path.join(iconsDir, 'icon.ico'), icoBuffer);

  // Copy Excalidraw bundled fonts locally so the desktop overlay never makes external network requests
  const srcFontsDir = path.join(
    rootDir,
    'node_modules',
    '@excalidraw',
    'excalidraw',
    'dist',
    'prod',
    'fonts',
  );
  const destFontsDir = path.join(rootDir, 'public', 'excalidraw-assets', 'fonts');
  if (fs.existsSync(srcFontsDir)) {
    fs.cpSync(srcFontsDir, destFontsDir, { recursive: true, force: true });
  }

  console.log('Generated InkLayer icons and local Excalidraw font assets.');
}

main().catch((err) => {
  console.error('Failed to generate icons:', err);
  process.exit(1);
});
