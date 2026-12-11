import { useEffect, type RefObject } from 'react';

/**
 * Marks a scroll container with where its content goes past its edges, for styles to show it:
 * - `data-scrolled-x`: scrolled right, so something is hidden on the left.
 * - `data-scrolled-y`: scrolled down, so something is hidden above.
 * - `data-more-right`: something is still hidden on the right.
 *
 * The marks are set on the element itself, not in state, so scrolling never re-renders. They
 * follow scrolling at most once a frame, and resizing of the container or of its content, e.g.
 * when its columns change. The parent gets the width and height of the container's scrollbars
 * as `--scrollbar-width` and `--scrollbar-height`, so an overlay beside it can leave them clear.
 */
export const useScrollEdges = (ref: RefObject<HTMLElement>) => {
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;

    let isTicking = false;
    let frame = 0;
    const update = () => {
      isTicking = false;
      const {
        scrollLeft, scrollTop, scrollWidth, clientWidth, offsetWidth, clientHeight, offsetHeight,
      } = element;
      element.toggleAttribute('data-scrolled-x', scrollLeft > 0);
      element.toggleAttribute('data-scrolled-y', scrollTop > 0);
      // A pixel of slack, since zoomed or fractional layouts can stop just short of the end.
      element.toggleAttribute('data-more-right', scrollLeft + clientWidth < scrollWidth - 1);
      element.parentElement?.style.setProperty('--scrollbar-width', `${offsetWidth - clientWidth}px`);
      element.parentElement?.style.setProperty('--scrollbar-height', `${offsetHeight - clientHeight}px`);
    };
    const scheduleUpdate = () => {
      if (isTicking) return;
      isTicking = true;
      frame = window.requestAnimationFrame(update);
    };

    element.addEventListener('scroll', scheduleUpdate, { passive: true });
    const resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(element);
    if (element.firstElementChild) resizeObserver.observe(element.firstElementChild);
    update();

    return () => {
      element.removeEventListener('scroll', scheduleUpdate);
      resizeObserver.disconnect();
      if (isTicking) window.cancelAnimationFrame(frame);
    };
  }, [ref]);
};
