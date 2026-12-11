/* ------------------------------------------------------------------ */
/* Immersive mode — a phone worth of fullscreen, no PWA install        */
/*                                                                     */
/* Browsers only hide their own toolbars (address bar, the search /    */
/* tabs / menu bar at the bottom, the back button) in fullscreen. A    */
/* page may not hide them, but it can *ask*: requestFullscreen() has   */
/* no user-activation requirement in Chrome or Firefox, so the request */
/* can be made on the first real gesture — a tap, a scroll or a       */
/* horizontal swipe. Safari (iOS) has no element fullscreen feature   */
/* that suits a page, so there the request simply rejects and the     */
/* page is untouched.                                                  */
/*                                                                     */
/* While immersive, every scroll handler must keep running: the hero, */
/* the pinned stages and the page progress are all driven by window    */
/* scroll, so the page scrolls like it always did — only wider. No      */
/* behaviour branches on the state, and setting it is a no-op when the  */
/* tab was already fullscreen (a desktop user pressing F11, say), which */
/* is why this never touches the document just because it was mounted.  */
/* ------------------------------------------------------------------ */

const ATTR = 'data-immersive';

/** Fullscreen right now: an app-mode PWA, or the browser the user drove. */
export function isImmersive(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  // `standalone` is the iOS home-screen launch (not in the DOM typings)
  return !!(document.fullscreenElement ?? nav.standalone === true);
}

/** Fill the screen. Returns false when the browser refused or has no API. */
export async function enterImmersive(): Promise<boolean> {
  if (isImmersive()) return true;
  const el = document.documentElement;
  if (typeof el.requestFullscreen !== 'function') return false;
  try {
    await el.requestFullscreen({ navigationUI: 'hide' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Follow the document's fullscreen state on the `data-immersive` attribute
 * (`--stage-h` in index.css keys off it). Fullscreen requested outside this
 * module keeps everything in step as well.
 */
export function syncImmersive(): void {
  document.documentElement.toggleAttribute(ATTR, isImmersive());
}

/**
 * Ask for fullscreen on the first gesture, at most once per visit. Only for
 * touch-first devices: on a desktop the address bar is what shares the URL,
 * so it is never taken away there.
 */
export function primeImmersiveOnFirstGesture(): () => void {
  if (typeof window === 'undefined' || isImmersive()) return () => {};
  const touchFirst = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  try {
    if (sessionStorage.getItem(`${ATTR}:declined`)) return () => {};
  } catch {
    /* private mode: no memory, just ask again */
  }

  let done = false;
  const events = ['pointerdown', 'wheel', 'keydown'] as const;
  const stop = () => events.forEach((e) => window.removeEventListener(e, ask, true));

  function ask() {
    if (done) return;
    done = true;
    stop();
    if (!touchFirst) return;
    enterImmersive().then((ok) => {
      if (ok || !touchFirst) return;
      try {
        sessionStorage.setItem(`${ATTR}:declined`, '1');
      } catch {
        /* ignore */
      }
    });
  }

  events.forEach((e) => window.addEventListener(e, ask, { capture: true, passive: true }));
  return stop;
}
