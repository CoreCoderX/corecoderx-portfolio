import { useEffect, type RefObject } from 'react';

/**
 * Keep horizontal gestures inside a section.
 *
 * Without this the browser reads a left/right swipe over the section as its
 * own swipe-to-go-back / swipe-to-go-forward gesture and leaves the page —
 * the user wanted that gesture to page the certificate strip or the contact
 * form instead. Vertical scrolling is untouched: only horizontal movement
 * past a few pixels is cancelled.
 *
 * Two input paths are blocked:
 *  - touchmove (non-passive): horizontal-dominant movement is prevented.
 *  - wheel (bubble, non-passive): ANY horizontal-dominant deltaX is
 *    prevented, however small. Trackpad swipes arrive as a stream of
 *    tiny wheel deltas; if even the small ones go unprevented, Chrome
 *    accumulates them and fires its history-navigation gesture before
 *    any single large delta could be handled.
 *
 * The wheel listener bubbles rather than captures on purpose: a capture
 * listener is the first to run, so cancelling there delivers the event to
 * the section's own pager already marked defaultPrevented (and Chrome
 * treats it as non-cancelable), which silently kills its paging. By the
 * time this runs the pager has already read the delta.
 */
export default function useBlockHorizontalSwipe<T extends HTMLElement>(
  ref: RefObject<T | null>,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let startX = 0;
    let startY = 0;
    let tracking = false;

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        tracking = false;
        return;
      }
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
    };

    const onMove = (e: TouchEvent) => {
      if (!tracking || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) e.preventDefault();
    };

    const onStop = () => {
      tracking = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.deltaX !== 0 && Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.preventDefault();
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onStop, { passive: true });
    el.addEventListener('touchcancel', onStop, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onStop);
      el.removeEventListener('touchcancel', onStop);
      el.removeEventListener('wheel', onWheel);
    };
  }, [ref]);
}
