<div align="center">

# InkLayer

**Your desktop. Your canvas.**

A lightweight, transparent desktop annotation app powered by **Excalidraw**: sketch arrows, diagrams, highlights, and notes directly over any application on your screen.

[![Version](https://img.shields.io/badge/version-1.0.0-6965db?style=flat-square)](https://github.com/shrut-vanpariya/ink-layer/releases/latest)
[![Platform](https://img.shields.io/badge/platform-Windows%2011%20x64-1b1b1f?style=flat-square)](https://github.com/shrut-vanpariya/ink-layer/releases/latest)
[![Engine](https://img.shields.io/badge/engine-Excalidraw%200.18-403e6a?style=flat-square)](#)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f9e44?style=flat-square)](LICENSE)

<br />

**[Download for Windows 11 (x64)](https://github.com/shrut-vanpariya/ink-layer/releases/latest)**

<br />

<img src="docs/media/inklayer-demo.gif" alt="InkLayer live annotation walkthrough" width="860" />

*Full-resolution clip also available at [`docs/media/inklayer-demo.webm`](docs/media/inklayer-demo.webm).*

</div>

---

## Why InkLayer

- **True Transparent Desktop Surface:** Draw directly on top of browsers, slide decks, dashboards, PDFs, or creative apps without white backgrounds or extra capture windows.
- **Instant Draw / Desktop Switching (`F8`):** Toggle click-through mode so you can scroll, click, and interact with apps underneath while keeping your annotations visible on screen.
- **Show / Hide Without Losing Work (`F9`):** Clear the screen in a single keystroke and bring back your entire sketch whenever you need it.
- **Excalidraw-Native Feel:** Crisp hand-drawn shapes, arrows, freehand pen, translucent highlighter, text tool, fill styles, sloppiness presets, and familiar `1`-`0` tool shortcuts.
- **Flexible Floating Toolbar:** Switch between **Horizontal**, **Vertical**, and **Compact** layouts, drag anywhere across multi-monitor DPI setups, and access contextual tool options without covering your canvas.
- **Zoom, Minimap & Optional Whiteboard Mode:** Navigate large sketches with Excalidraw's bottom-left zoom menu and toggleable minimap, switch between **Dark** and **Light** themes, or turn on an optional canvas background color when you want a quick whiteboard.
- **Stylus & Pen-Tablet Ready:** Built with native pointer capture, pressure sensitivity, barrel-eraser support, and optional **Pen-only palm rejection**.
- **100% Local-First:** No accounts, no cloud sync, and no telemetry. Scenes autosave locally as standard `.excalidraw` files and export cleanly to **Transparent PNG** or `.excalidraw`.

---

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/media/hero-overlay.png" alt="Annotating a live webpage and metrics report with InkLayer Pen Options open" />
      <br />
      <sub><b>Annotate Live Webpages &amp; Documents</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/media/vertical-minimap.png" alt="Presenting over slides with the vertical right-edge toolbar, More Tools menu, and live Minimap" />
      <br />
      <sub><b>Present Over Slides with Vertical Toolbar &amp; Minimap</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/media/light-whiteboard.png" alt="Light theme with optional warm-paper Excalidraw whiteboard background and Arrow Options" />
      <br />
      <sub><b>Switch to Light Theme &amp; Whiteboard Mode</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/media/settings-about.png" alt="InkLayer dark mode Settings and About view" />
      <br />
      <sub><b>Clean Settings, Shortcuts &amp; Privacy Controls</b></sub>
    </td>
  </tr>
</table>

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `F8` | Toggle **Draw** / **Desktop Click-Through** mode *(customizable global hotkey)* |
| `F9` | **Show / Hide** annotations without erasing *(customizable global hotkey)* |
| `V` / `1` | Selection tool |
| `R` / `2` | Rectangle tool |
| `O` / `4` | Ellipse tool |
| `A` / `5` | Arrow tool |
| `P` / `7` | Freehand Pen tool |
| `T` / `8` | Text tool |
| `E` / `0` | Eraser tool |
| `Q` | Lock active tool |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / Redo |
| `?` | Open Excalidraw shortcuts help |

---

## Download & Install

Grab the latest Windows 11 (x64) build from [GitHub Releases](https://github.com/shrut-vanpariya/ink-layer/releases/latest):
- **`InkLayer-Setup-1.0.0-x64.exe`**: Standard Windows installer with Start Menu & Desktop shortcuts.
- **`InkLayer-Portable-1.0.0-x64.zip`**: Portable unpacked archive, extract and run `InkLayer.exe` with zero install.

> Note: Since the Windows binary is not code-signed yet, Microsoft Defender SmartScreen may show a prompt on first launch; click **More info** -> **Run anyway**.

---

## Build from Source

### Prerequisites
- **Node.js** 20+
- **Windows 11 (x64)**

### Install & Run in Development
```bash
npm install
npm run dev
```

### Verify & Build Installer
```bash
npm run typecheck
npm run lint
npm run test
npm run dist
```

Packaged installers are output to `release/`:
- `release/InkLayer-Setup-1.0.0-x64.exe` (Windows NSIS installer)
- `release/win-unpacked/InkLayer.exe` (portable unpacked build)

---

## Privacy & Credits

- **Zero Telemetry:** All drawings and preferences stay locally in your OS application data directory (`%APPDATA%\inklayer`).
- **Canvas Engine:** Built on [`@excalidraw/excalidraw`](https://github.com/excalidraw/excalidraw).
- **License:** Released under the [MIT License](LICENSE).
