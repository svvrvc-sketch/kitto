'use client';

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type MouseEvent } from 'react';

const stack: HTMLDivElement[] = [];
const EXIT_MS = 180; // Keep in sync with --motion-exit in globals.css.
let unlockViewport: (() => void) | null = null;

// iOS / embedded mobile browsers can scroll the document even with overflow:hidden.
// Freeze the body while the first sheet opens, restoring its previous position only
// when the last nested sheet closes. Do not impose a fixed body on desktop.
function lockMobileViewport() {
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  const { style } = document.body;
  const previous = { position: style.position, top: style.top, left: style.left, right: style.right, width: style.width };
  const x = window.scrollX;
  const y = window.scrollY;
  Object.assign(style, { position: 'fixed', top: `-${y}px`, left: '0', right: '0', width: '100%' });
  unlockViewport = () => {
    Object.assign(style, previous);
    window.scrollTo({ left: x, top: y, behavior: 'instant' });
    unlockViewport = null;
  };
}
const controls = 'button:enabled,a[href],input:enabled,textarea:enabled,select:enabled,[tabindex="0"]';

/** Keep focus and Escape on the top sheet, even when a second sheet opens. */
export function useLayer(open: boolean, dismiss: (() => void) | undefined, label: string) {
  const root = useRef<HTMLDivElement>(null);
  const close = useRef(dismiss);
  const gesture = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const ownsEvent = (target: EventTarget | null) => target instanceof Element && target.closest('[data-layer]') === root.current;
  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!ownsEvent(event.target) || !event.isPrimary) return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  };
  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current;
    if (start && event.pointerId === start.id && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) start.moved = true;
  };
  const pointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    if (gesture.current?.id === event.pointerId) gesture.current.moved = true;
  };
  const guardClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!ownsEvent(event.target)) return;
    const node = root.current;
    const backdrop = event.target === node || (node?.classList.contains('drawer') && event.target === node.firstElementChild);
    // A drag that ends outside a sheet can produce a click on its backdrop.
    // Keep explicit taps, close buttons and keyboard activation unaffected.
    if (event.detail !== 0 && backdrop && gesture.current?.moved) {
      event.preventDefault();
      event.stopPropagation();
    }
    gesture.current = null;
  };
  const [retained, setRetained] = useState(false);
  const visible = open || retained;
  useEffect(() => { close.current = dismiss; }, [dismiss]);

  useEffect(() => {
    if (open) {
      setRetained(true);
      return;
    }
    if (!retained) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRetained(false);
      return;
    }
    const timer = window.setTimeout(() => setRetained(false), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open, retained]);

  useLayoutEffect(() => {
    const node = root.current;
    if (!visible || !node) return;
    const previous = document.activeElement;
    if (stack.length === 0) lockMobileViewport();
    stack.push(node);
    const top = () => stack[stack.length - 1] === node;
    const focus = () => node.focus({preventScroll:true});
    if (!node.contains(previous)) focus();
    const contain = (event: FocusEvent) => {
      if (top() && event.target instanceof Node && !node.contains(event.target)) focus();
    };
    const keys = (event: KeyboardEvent) => {
      if (!top() || event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (node.dataset.state === 'open') close.current?.();
      }
      if (event.key !== 'Tab') return;
      const items = Array.from(node.querySelectorAll<HTMLElement>(controls))
        .filter(el => el.tabIndex >= 0 && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
      const first = items[0] || node;
      const last = items[items.length - 1] || node;
      if (document.activeElement === node || document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener('keydown', keys, true);
    document.addEventListener('focusin', contain);
    return () => {
      document.removeEventListener('keydown', keys, true);
      document.removeEventListener('focusin', contain);
      const restore = top();
      const index = stack.indexOf(node);
      if (index >= 0) stack.splice(index, 1);
      if (stack.length === 0) unlockViewport?.();
      if (restore && previous instanceof HTMLElement && previous.isConnected) previous.focus({preventScroll:true});
    };
  }, [visible]);

  return {visible, props: {ref:root, role:'dialog', 'aria-label':label, 'aria-modal':true,
    tabIndex:-1, 'data-state':open ? 'open' : 'closing', 'data-layer':'',
    onPointerDownCapture:pointerDown, onPointerMoveCapture:pointerMove, onPointerUpCapture:pointerMove,
    onPointerCancelCapture:pointerCancel, onClickCapture:guardClick}};
}
