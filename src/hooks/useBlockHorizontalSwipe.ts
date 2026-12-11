import { useEffect, type RefObject } from 'react';

/**
 * Keep horizontal touch swipes inside a section.
 *
 * Without this the browser reads a left/right swipe over the section as its
 * own swipe-to-go-back / swipe-to-go-forward gesture and leaves the page —
 * the user wanted that gesture to page the certificate strip or the contact
 * form instead. Vertical scrolling is untouched: only horizontal movement
 * past a few pixels is cancelled.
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

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onStop, { passive: true });
    el.addEventListener('touchcancel', onStop, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onStop);
      el.removeEventListener('touchcancel', onStop);
    };
  }, [ref]);
}
