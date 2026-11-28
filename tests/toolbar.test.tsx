import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PopoverView from '../src/renderer/windows/PopoverView';
import ToolbarView from '../src/renderer/windows/ToolbarView';
import { createMockBridge, createMockStatus } from './mockBridge';

describe('ToolbarView & PopoverView', () => {
  beforeEach(() => {
    window.inklayer = createMockBridge(createMockStatus());
  });

  it('switches between Drawing and Click-Through modes and sends Excalidraw tool commands', async () => {
    render(<ToolbarView />);

    await waitFor(() => {
      expect(screen.getByTitle('Drawing Mode (F8)')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTitle('Desktop Click-Through Mode (F8)'));
    expect(window.inklayer.setMode).toHaveBeenCalledWith('click-through');

    fireEvent.click(screen.getByTitle('Rectangle (R / 2)'));
    expect(window.inklayer.sendOverlayCommand).toHaveBeenCalledWith(
      { type: 'set-tool', tool: 'rectangle' },
      true,
    );

    fireEvent.click(screen.getByTitle('Highlighter (Translucent Freehand)'));
    expect(window.inklayer.sendOverlayCommand).toHaveBeenCalledWith(
      { type: 'activate-highlighter' },
      true,
    );

    fireEvent.click(screen.getByTitle('Undo (Ctrl+Z)'));
    expect(window.inklayer.sendOverlayCommand).toHaveBeenCalledWith(
      { type: 'undo' },
      true,
    );

    fireEvent.click(screen.getByTitle('Redo (Ctrl+Shift+Z)'));
    expect(window.inklayer.sendOverlayCommand).toHaveBeenCalledWith(
      { type: 'redo' },
      true,
    );

    fireEvent.click(screen.getByTitle('Hide annotations (F9)'));
    expect(window.inklayer.toggleVisibility).toHaveBeenCalledTimes(1);
  });

  it('triggers dedicated PopoverWindow with button anchor coords and keeps 3-dots in compact view', async () => {
    render(<ToolbarView />);

    await waitFor(() => {
      expect(screen.getByTitle('Stroke color, thickness & fill')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTitle('Stroke color, thickness & fill'));
    expect(window.inklayer.togglePopover).toHaveBeenCalledWith(
      'style',
      expect.objectContaining({ width: expect.any(Number), height: expect.any(Number) }),
    );

    fireEvent.click(screen.getByTitle('More Excalidraw tools & export'));
    expect(window.inklayer.togglePopover).toHaveBeenCalledWith(
      'more',
      expect.objectContaining({ width: expect.any(Number), height: expect.any(Number) }),
    );

    fireEvent.click(screen.getByTitle('Collapse toolbar'));
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({
      toolbarCollapsed: true,
    });

    // In compact view, orientation toggle is hidden while 3-dots sits right before collapse
    expect(screen.queryByTitle('Switch to vertical toolbar')).not.toBeInTheDocument();
    const moreBtn = screen.getByTitle('More Excalidraw tools & export');
    const expandBtn = screen.getByTitle('Expand toolbar');
    expect(
      moreBtn.compareDocumentPosition(expandBtn) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('renders tool-contextual StylePopover inside PopoverView and persists changes without blurring popover', async () => {
    const rectStatus = createMockStatus({ activePopover: 'style' });
    rectStatus.overlayState.activeTool = 'rectangle';
    rectStatus.overlayState.backgroundColor = '#a5d8ff';
    window.inklayer = createMockBridge(rectStatus);

    render(<PopoverView />);

    await waitFor(() => {
      expect(screen.getByText('Rectangle Options')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Hachure'));
    expect(window.inklayer.sendOverlayCommand).toHaveBeenCalledWith(
      { type: 'set-fill-style', fillStyle: 'hachure' },
      false,
    );
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({
      defaultFillStyle: 'hachure',
    });

    fireEvent.click(screen.getByLabelText('Dashed'));
    expect(window.inklayer.sendOverlayCommand).toHaveBeenCalledWith(
      { type: 'set-stroke-style', strokeStyle: 'dashed' },
      false,
    );
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({
      defaultStrokeStyle: 'dashed',
    });

    const widthSlider = screen.getByLabelText('Stroke width slider');
    fireEvent.change(widthSlider, { target: { value: '0.25' } });
    expect(window.inklayer.sendOverlayCommand).toHaveBeenCalledWith(
      { type: 'set-stroke-width', width: 0.25 },
      false,
    );
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({
      defaultStrokeWidth: 0.25,
    });

    // Restored original native color input allows selecting any custom stroke color
    const colorInput = screen.getByLabelText('Custom stroke color');
    fireEvent.change(colorInput, { target: { value: '#ff44aa' } });
    expect(window.inklayer.sendOverlayCommand).toHaveBeenCalledWith(
      { type: 'set-stroke-color', color: '#ff44aa' },
      false,
    );
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({
      defaultPenColor: '#ff44aa',
    });
  });

  it('adapts PopoverView MorePopover options for theme and canvas backdrop toggles', async () => {
    const moreStatus = createMockStatus({ activePopover: 'more' });
    window.inklayer = createMockBridge(moreStatus);

    render(<PopoverView />);

    await waitFor(() => {
      expect(screen.getByText('Export Transparent PNG')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Theme'));
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({
      theme: 'light',
    });
    fireEvent.click(screen.getByLabelText('Toggle canvas background'));
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({
      canvasBackdropEnabled: true,
    });
    expect(screen.queryByText('Display 1')).not.toBeInTheDocument();

    const dualStatus = createMockStatus({ activePopover: 'more' });
    dualStatus.desktopLayout.displays.push({
      id: 2,
      bounds: { x: 1920, y: 0, width: 1920, height: 1080 },
      workArea: { x: 1920, y: 0, width: 1920, height: 1032 },
      scaleFactor: 1,
      isPrimary: false,
    });
    window.inklayer = createMockBridge(dualStatus);

    render(<PopoverView />);
    await waitFor(() => {
      expect(screen.getByText('Display 2')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Display 2'));
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({ targetDisplay: 2 });
  });

  it('switches orientations and drives XP-Pen drag from OS cursor coordinates without Blink feedback jitter', async () => {
    render(<ToolbarView />);

    await waitFor(() => {
      expect(screen.getByTitle('Switch to vertical toolbar')).toBeInTheDocument();
    });

    const dragHandle = screen.getByTitle('Drag InkLayer toolbar');
    fireEvent.pointerDown(dragHandle, {
      pointerType: 'pen',
      button: 0,
      buttons: 1,
      screenX: 400,
      screenY: 20,
    });
    expect(window.inklayer.startToolbarDrag).toHaveBeenCalledWith();

    fireEvent.pointerMove(window, {
      pointerType: 'pen',
      buttons: 1,
      screenX: 520,
      screenY: 60,
    });
    expect(window.inklayer.moveToolbarDrag).not.toHaveBeenCalled();

    fireEvent.pointerUp(window, { pointerType: 'pen', buttons: 0 });
    expect(window.inklayer.endToolbarDrag).toHaveBeenCalledTimes(1);

    fireEvent.pointerDown(dragHandle, {
      pointerType: 'pen',
      button: 0,
      buttons: 1,
    });
    fireEvent.pointerCancel(window, { pointerType: 'pen' });
    expect(window.inklayer.endToolbarDrag).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByTitle('Switch to vertical toolbar'));
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({
      toolbarOrientation: 'vertical',
    });
    expect(screen.getByTitle('Switch to horizontal toolbar')).toBeInTheDocument();
  });

  it('waits for saved runtime settings before calling resizeToolbar so orientation position is preserved', async () => {
    const verticalStatus = createMockStatus();
    verticalStatus.settings.toolbarOrientation = 'vertical';
    verticalStatus.settings.toolbarPosition = { x: 1466, y: 8 };

    let resolveStatus!: (val: typeof verticalStatus) => void;
    const bridge = createMockBridge(verticalStatus);
    bridge.getRuntimeStatus = vi.fn(
      () =>
        new Promise<typeof verticalStatus>((resolve) => {
          resolveStatus = resolve;
        }),
    );
    window.inklayer = bridge;

    render(<ToolbarView />);

    expect(bridge.resizeToolbar).not.toHaveBeenCalled();

    resolveStatus(verticalStatus);

    await waitFor(() => {
      expect(screen.getByTitle('Switch to horizontal toolbar')).toBeInTheDocument();
    });
  });
});
