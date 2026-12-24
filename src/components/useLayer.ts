'use client';

import { useEffect, useRef, useState } from 'react';

const stack: HTMLDivElement[] = [];
const controls = 'button:enabled,a[href],input:enabled,textarea:enabled,select:enabled,[tabindex="0"]';

/** Keep focus and Escape on the top sheet, even when a second sheet opens. */
export function useLayer(open: boolean, dismiss: (() => void) | undefined, label: string) {
  const root = useRef<HTMLDivElement>(null);
  const close = useRef(dismiss);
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
    const timer = window.setTimeout(() => setRetained(false), 140);
    return () => window.clearTimeout(timer);
  }, [open, retained]);

  useEffect(() => {
    const node = root.current;
    if (!visible || !node) return;
    const previous = document.activeElement;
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
      if (restore && previous instanceof HTMLElement && previous.isConnected) previous.focus({preventScroll:true});
    };
  }, [visible]);

  return {visible, props: {ref:root, role:'dialog', 'aria-label':label, 'aria-modal':true,
    tabIndex:-1, 'data-state':open ? 'open' : 'closing', 'data-layer':''}};
}
