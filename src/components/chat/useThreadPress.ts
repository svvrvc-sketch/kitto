import { useEffect, useRef, type HTMLAttributes } from 'react';

export function useThreadPress(open: (id: string) => void) {
  const timer = useRef<number>();
  const start = useRef({x:0,y:0});
  const held = useRef(false);
  function cancel() {
    window.clearTimeout(timer.current);
  }
  useEffect(() => {
    // A long touch can dispatch a synthetic click on the newly opened dialog.
    const reset = () => { held.current = false; };
    const suppressRelease = (event: MouseEvent) => {
      if (held.current && event.detail) {
        event.preventDefault();
        event.stopPropagation();
        reset();
      }
    };
    document.addEventListener('pointerdown', reset, true);
    document.addEventListener('click', suppressRelease, true);
    window.addEventListener('blur', cancel);
    window.addEventListener('scroll', cancel, true);
    return () => {
      cancel();
      document.removeEventListener('pointerdown', reset, true);
      document.removeEventListener('click', suppressRelease, true);
      window.removeEventListener('blur', cancel);
      window.removeEventListener('scroll', cancel, true);
    };
  }, []);
  return (id: string): HTMLAttributes<HTMLDivElement> => {
    function show() {
      cancel();
      held.current = true;
      open(id);
    }
    return {
      onPointerDown(e) {
        cancel();
        held.current = false;
        if (!e.isPrimary || e.button !== 0) return;
        start.current = {x:e.clientX, y:e.clientY};
        timer.current = window.setTimeout(show, 500);
      },
      onPointerMove(e) {
        if (Math.hypot(e.clientX-start.current.x,e.clientY-start.current.y)>10) cancel();
      },
      onPointerLeave: cancel,
      onPointerUp: cancel,
      onPointerCancel: cancel,
      onContextMenu(e) {
        e.preventDefault();
        show();
      },
      onKeyDownCapture(e) {
        if (e.key==='ContextMenu' || (e.shiftKey && e.key==='F10')) {
          e.preventDefault();
          show();
        }
      },
    };
  };
}
