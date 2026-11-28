export interface ShortcutDefinition {
  action: string;
  keys: string[];
  category: 'Tools' | 'View' | 'Editor';
}

/**
 * Verified directly against the installed @excalidraw/excalidraw (v0.18.1)
 * HelpDialog & ActionManager definitions.
 */
export const EXCALIDRAW_NATIVE_SHORTCUTS: ShortcutDefinition[] = [
  // Tools
  { category: 'Tools', action: 'Hand (panning tool)', keys: ['H'] },
  { category: 'Tools', action: 'Selection', keys: ['V', '1'] },
  { category: 'Tools', action: 'Rectangle', keys: ['R', '2'] },
  { category: 'Tools', action: 'Diamond', keys: ['D', '3'] },
  { category: 'Tools', action: 'Ellipse', keys: ['O', '4'] },
  { category: 'Tools', action: 'Arrow', keys: ['A', '5'] },
  { category: 'Tools', action: 'Line', keys: ['L', '6'] },
  { category: 'Tools', action: 'Draw (Freehand)', keys: ['P', '7'] },
  { category: 'Tools', action: 'Text', keys: ['T', '8'] },
  { category: 'Tools', action: 'Insert Image', keys: ['9'] },
  { category: 'Tools', action: 'Eraser', keys: ['E', '0'] },
  { category: 'Tools', action: 'Frame tool', keys: ['F'] },
  { category: 'Tools', action: 'Laser pointer', keys: ['K'] },
  { category: 'Tools', action: 'Eyedropper', keys: ['I', 'Shift+S', 'Shift+G'] },
  { category: 'Tools', action: 'Keep selected tool active (Lock)', keys: ['Q'] },
  { category: 'Tools', action: 'Keyboard shortcuts help', keys: ['?'] },

  // View
  { category: 'View', action: 'Zoom in', keys: ['Ctrl++'] },
  { category: 'View', action: 'Zoom out', keys: ['Ctrl+-'] },
  { category: 'View', action: 'Reset zoom', keys: ['Ctrl+0'] },
  { category: 'View', action: 'Zoom to fit all elements', keys: ['Shift+1'] },
  { category: 'View', action: 'Zoom to fit selection', keys: ['Shift+2'] },
  { category: 'View', action: 'Pan canvas', keys: ['Space+Drag', 'Wheel+Drag'] },
  { category: 'View', action: 'Search within scene', keys: ['Ctrl+F'] },
  { category: 'View', action: 'Command palette', keys: ['Ctrl+/'] },
  { category: 'View', action: 'Zen mode', keys: ['Alt+Z'] },
  { category: 'View', action: 'Toggle grid', keys: ["Ctrl+'"] },
  { category: 'View', action: 'Objects snap mode', keys: ['Alt+S'] },

  // Editor
  { category: 'Editor', action: 'Undo', keys: ['Ctrl+Z'] },
  { category: 'Editor', action: 'Redo', keys: ['Ctrl+Shift+Z', 'Ctrl+Y'] },
  { category: 'Editor', action: 'Cut', keys: ['Ctrl+X'] },
  { category: 'Editor', action: 'Copy', keys: ['Ctrl+C'] },
  { category: 'Editor', action: 'Paste', keys: ['Ctrl+V'] },
  { category: 'Editor', action: 'Duplicate', keys: ['Ctrl+D', 'Alt+Drag'] },
  { category: 'Editor', action: 'Delete selection', keys: ['Delete', 'Backspace'] },
  { category: 'Editor', action: 'Select all', keys: ['Ctrl+A'] },
  { category: 'Editor', action: 'Group / Ungroup', keys: ['Ctrl+G', 'Ctrl+Shift+G'] },
  { category: 'Editor', action: 'Bring forward / Send backward', keys: ['Ctrl+]', 'Ctrl+['] },
  { category: 'Editor', action: 'Bring to front / Send to back', keys: ['Ctrl+Shift+]', 'Ctrl+Shift+['] },
  { category: 'Editor', action: 'Cancel / Exit text editing', keys: ['Escape'] },
];

/**
 * Single-key and modifier shortcuts reserved by Excalidraw that InkLayer
 * application global shortcuts must never hijack.
 */
export const RESERVED_EXCALIDRAW_ACCELERATORS = new Set<string>([
  'ESCAPE',
  'DELETE',
  'BACKSPACE',
  'ENTER',
  'SPACE',
  'H',
  'V',
  '1',
  'R',
  '2',
  'D',
  '3',
  'O',
  '4',
  'A',
  '5',
  'L',
  '6',
  'P',
  '7',
  'T',
  '8',
  '9',
  'E',
  '0',
  'F',
  'K',
  'Q',
  'I',
  'S',
  'G',
  '?',
  'CTRL+Z',
  'CTRL+SHIFT+Z',
  'CTRL+Y',
  'CTRL+C',
  'CTRL+V',
  'CTRL+X',
  'CTRL+D',
  'CTRL+A',
  'CTRL+F',
  'CTRL+/',
  'CTRL+0',
  'CTRL+=',
  'CTRL+-',
  'SHIFT+1',
  'SHIFT+2',
]);

export function normalizeAccelerator(accel: string): string {
  return accel
    .trim()
    .replace(/CommandOrControl/gi, 'Ctrl')
    .replace(/Control/gi, 'Ctrl')
    .toUpperCase()
    .replace(/\s+/g, '');
}

export function isReservedExcalidrawShortcut(accel: string): boolean {
  const normalized = normalizeAccelerator(accel);
  if (!normalized) return true;
  return RESERVED_EXCALIDRAW_ACCELERATORS.has(normalized);
}
