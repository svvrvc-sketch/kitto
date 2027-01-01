'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export function PageStretch() {
  const path = usePathname();
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let drag: { page: HTMLElement; root: Element; x: number; y: number; edge: number } | undefined;
    let motion: Animation | undefined;

    function reset() {
      drag = undefined;
      motion?.cancel();
      motion = undefined;
    }

    function start(event: TouchEvent) {
      reset();
      const target = event.target;
      if (reduced.matches || event.touches.length !== 1 || !(target instanceof Element) ||
          (window.visualViewport?.scale ?? 1) !== 1 ||
          target.closest('input,textarea,select,[contenteditable],dialog,[data-layer],.kit-dock,aside') ||
          document.querySelector('dialog[open],[data-layer],[aria-modal=true]')) return;

      const pane = target.closest('.thread-list, .chat-log');
      if (!pane && target.closest('.inbox')) return;
      const root = pane ?? document.scrollingElement ?? document.documentElement;
      const page = pane
        ? pane.querySelector(':scope > [data-scroll-content]')
        : target.closest('[data-page-content]') ?? target.closest('main') ?? document.querySelector('[data-page-content],main');
      if (!(page instanceof HTMLElement) || !page.offsetHeight) return;
      for (let el: Element | null = target; el && el !== pane && el !== document.body; el = el.parentElement) {
        const style = getComputedStyle(el);
        if (style.position === 'fixed' ||
            (/auto|scroll/.test(style.overflowY) && el.scrollHeight > el.clientHeight)) return;
      }
      const { clientX: x, clientY: y } = event.touches[0];
      drag = { page, root, x, y, edge: 0 };
    }

    function move(event: TouchEvent) {
      if (!drag) return;
      if (event.touches.length !== 1 || reduced.matches) return reset();
      const { clientX: x, clientY: y } = event.touches[0];
      const { page, root } = drag;
      const dy = y - drag.y;
      if (!drag.edge) {
        if (Math.abs(dy) < 5 && Math.abs(x - drag.x) < 5) return;
        if (Math.abs(x - drag.x) >= Math.abs(dy)) return reset();
        drag.edge = Math.sign(dy);
      }
      const remaining = root.scrollHeight - root.clientHeight - root.scrollTop;
      const atEdge = drag.edge > 0 ? root.scrollTop <= 1 : remaining <= 2;
      if (!atEdge || dy * drag.edge < 0) {
        motion?.cancel();
        motion = undefined;
        drag.y = y;
        drag.x = x;
        drag.edge = 0;
        return;
      }

      // Scrub a paused animation so the browser keeps control of native scrolling.
      if (!motion) {
        const chat = root.matches('.thread-list, .chat-log');
        const limit = chat
          ? Math.min(76, root.clientHeight * 0.18)
          : drag.edge < 0 ? Math.min(68, root.clientHeight * 0.11) : 32;
        motion = page.animate([
          { translate: '0 0' },
          { translate: '0 ' + drag.edge * limit + 'px' },
        ], { duration: 300, fill: 'both', easing: 'cubic-bezier(.2,.7,.35,1)' });
        motion.pause();
      }
      motion.currentTime = Math.min(300, Math.max(0, Math.abs(dy) - 5));
    }

    function release() {
      const page = drag?.page;
      drag = undefined;
      if (!motion || !page || !motion.currentTime) return reset();
      const { translate } = getComputedStyle(page);
      motion.cancel();
      motion = page.animate([
        { translate },
        { translate: '0 0' },
      ], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1.12)' });
      motion.onfinish = event => { if (motion === event.target) reset(); };
    }

    const controller = new AbortController();
    const options = { passive: true, signal: controller.signal };
    window.addEventListener('touchstart', start, options);
    window.addEventListener('touchmove', move, options);
    window.addEventListener('touchend', release, options);
    window.addEventListener('touchcancel', release, options);
    window.addEventListener('blur', reset, options);
    return () => { controller.abort(); reset(); };
  }, [path]);
  return null;
}
