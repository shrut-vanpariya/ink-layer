import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { ZoomMinimapHud } from '../src/renderer/components/Drawing/ZoomMinimapHud';

function createMockApi() {
  const updateScene = vi.fn();
  const scrollToContent = vi.fn();
  const api = {
    getAppState: () => ({
      width: 1536,
      height: 864,
      scrollX: 0,
      scrollY: 0,
      zoom: { value: 1 },
      selectedElementIds: {},
    }),
    getSceneElements: () => [],
    updateScene,
    scrollToContent,
  } as unknown as ExcalidrawImperativeAPI;
  return { api, updateScene, scrollToContent };
}

describe('ZoomMinimapHud', () => {
  it('matches Excalidraw two-button capsule [100% | Minimap], zoom menu, and headerless minimap', () => {
    const { api, updateScene } = createMockApi();

    render(
      <ZoomMinimapHud
        api={api}
        zoomValue={1}
        scrollX={0}
        scrollY={0}
        elementCount={0}
        theme="dark"
      />,
    );

    // No outer +/- or drag grip buttons
    expect(screen.queryByTitle('Drag Zoom & Minimap bar')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Zoom in')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Zoom out')).not.toBeInTheDocument();

    // Minimap is hidden by default until toggled on
    expect(screen.queryByLabelText('Canvas minimap')).not.toBeInTheDocument();

    const minimapBtn = screen.getByLabelText('Toggle minimap');
    fireEvent.click(minimapBtn);
    expect(screen.getByLabelText('Canvas minimap')).toBeInTheDocument();
    expect(screen.queryByText('Minimap')).not.toBeInTheDocument();

    fireEvent.click(minimapBtn);
    expect(screen.queryByLabelText('Canvas minimap')).not.toBeInTheDocument();

    // Clicking zoom percentage opens Excalidraw zoom menu with Zoom in/out & Reset zoom
    fireEvent.click(screen.getByLabelText('Zoom menu'));
    expect(screen.getByText('Zoom in')).toBeInTheDocument();
    expect(screen.getByText('Zoom out')).toBeInTheDocument();
    expect(screen.getByText('Zoom to fit')).toBeInTheDocument();
    expect(screen.getByText('Zoom to selection')).toBeInTheDocument();
    expect(screen.getByText('Reset zoom')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Zoom in'));
    expect(updateScene).toHaveBeenCalled();
  });
});
