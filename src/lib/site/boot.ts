import { initHeader, initLoader, initMenu, initTheme } from './chrome';
import { ScrollTrigger } from './scroll';
import { initCursor, initFit, initReveals, initStatus, initToasts } from './widgets';

initTheme();
initLoader();
initHeader();
initMenu();
initStatus();
initCursor();
initToasts();
initFit();
initReveals();

// Late layout shifts (fonts, images, the 3D canvas) move every pinned
// section's start and end, so re-measure once everything has settled.
window.addEventListener('load', () => ScrollTrigger.refresh());
