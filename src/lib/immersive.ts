/* ------------------------------------------------------------------ */
/* Immersive mode — a phone worth of fullscreen, no PWA install        */
/*                                                                     */
/* Browsers only hide their own toolbars (address bar, the search /    */
/* tabs / menu bar, the back button) in fullscreen, and only the user  */
/* can ask for that. So the page never requests fullscreen on its own: */
/* the visitor does with the browser (Chrome hides its bars on a       */
/* downward scroll, the tab/history switch needs Android's fullscreen  */
/* setting), or by installing the site from the manifest. All this     */
/* module does is notice when fullscreen happened — requested here or  */
/* elsewhere — and mirror it onto `data-immersive`, which `--stage-h`  */
/* in index.css keys off so the pinned stages fill the screen exactly. */
/* ------------------------------------------------------------------ */

const ATTR = 'data-immersive';

/** Fullscreen right now: an app-mode PWA, or the browser the user drove. */
export function isImmersive(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  // `standalone` is the iOS home-screen launch (not in the DOM typings)
  return !!(document.fullscreenElement ?? nav.standalone === true);
}

/**
 * Follow the document's fullscreen state on the `data-immersive` attribute.
 * Safe to call on mount: it only reads the document's state.
 */
export function syncImmersive(): void {
  document.documentElement.toggleAttribute(ATTR, isImmersive());
}
