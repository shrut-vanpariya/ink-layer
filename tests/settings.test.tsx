import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import SettingsView from '../src/renderer/windows/SettingsView';
import { createMockBridge, createMockStatus } from './mockBridge';

describe('SettingsView', () => {
  beforeEach(() => {
    window.inklayer = createMockBridge(createMockStatus());
  });

  it('toggles general settings and switches tabs', async () => {
    render(<SettingsView />);

    await waitFor(() => {
      expect(screen.getByText('InkLayer Settings')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Start with Windows'));
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({
      startWithWindows: true,
    });

    fireEvent.click(screen.getByText('light'));
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({
      theme: 'light',
    });

    fireEvent.click(screen.getByText('Drawing'));
    fireEvent.click(screen.getByLabelText('Enable canvas background fill'));
    expect(window.inklayer.updateSettings).toHaveBeenCalledWith({
      canvasBackdropEnabled: true,
    });

    fireEvent.click(screen.getByText('Keyboard Shortcuts'));
    expect(screen.getByText('InkLayer Global Shortcuts')).toBeInTheDocument();
    expect(screen.getByText('Native Excalidraw Shortcuts (v0.18.1)')).toBeInTheDocument();

    fireEvent.click(screen.getByText('About'));
    expect(screen.getByText('Copy Version Info')).toBeInTheDocument();
    expect(screen.getByText(/Private & Local-First/i)).toBeInTheDocument();
  });

  it('blocks binding an InkLayer shortcut to a reserved Excalidraw key', async () => {
    render(<SettingsView />);

    await waitFor(() => {
      expect(screen.getByText('Keyboard Shortcuts')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Keyboard Shortcuts'));
    const modeInput = screen.getByDisplayValue('F8');
    fireEvent.focus(modeInput);
    fireEvent.keyDown(modeInput, { key: 'p' });

    expect(
      screen.getByText(/reserved by Excalidraw/i),
    ).toBeInTheDocument();
  });
});
