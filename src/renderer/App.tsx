import { Suspense, lazy } from 'react';
import type { WindowRole } from '@shared/types';

const OverlayView = lazy(() => import('./windows/OverlayView'));
const ToolbarView = lazy(() => import('./windows/ToolbarView'));
const PopoverView = lazy(() => import('./windows/PopoverView'));
const SettingsView = lazy(() => import('./windows/SettingsView'));

function resolveWindowRole(): WindowRole {
  const params = new URLSearchParams(window.location.search);
  const role = params.get('window');
  if (
    role === 'toolbar' ||
    role === 'popover' ||
    role === 'settings' ||
    role === 'overlay'
  ) {
    return role;
  }
  return 'overlay';
}

export function App() {
  const role = resolveWindowRole();

  return (
    <Suspense fallback={<div className="h-screen w-screen bg-transparent" />}>
      {role === 'overlay' && <OverlayView />}
      {role === 'toolbar' && <ToolbarView />}
      {role === 'popover' && <PopoverView />}
      {role === 'settings' && <SettingsView />}
    </Suspense>
  );
}

export default App;
