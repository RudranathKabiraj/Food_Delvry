'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { X } from 'lucide-react';

let supportsDisplayTransition: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (
    typeof window === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText =
    'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.CSS?.supports?.('overlay', 'auto')) &&
    canTransitionDisplay()
  );
}

interface MobileBottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function MobileBottomSheet({
  open,
  onClose,
  title,
  children,
}: MobileBottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const closingRef = useRef(false);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startY: number;
    currentY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
    fromHandle: boolean;
  }>({
    active: false,
    pointerId: -1,
    startY: 0,
    currentY: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    fromHandle: false,
  });

  const closeSmoothly = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open || closingRef.current) return;
    closingRef.current = true;

    dialog.removeAttribute('data-dragging');
    dialog.style.transform = '';

    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      const finish = () => {
        if (!dialog.hasAttribute('data-closing')) return;
        dialog.removeAttribute('data-closing');
        if (dialog.open) dialog.close();
      };
      if (animations.length > 0) {
        Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 400)),
        ]).then(finish);
      } else {
        finish();
      }
      return;
    }

    dialog.close();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      closingRef.current = false;
      dialog.removeAttribute('data-closing');
      dialog.removeAttribute('data-dragging');
      dialog.style.transform = '';
      dialog.showModal();
    } else if (!open && dialog.open) {
      closeSmoothly();
    }
  }, [open, closeSmoothly]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      closingRef.current = false;
      dialog.removeAttribute('data-closing');
      dialog.removeAttribute('data-dragging');
      dialog.style.transform = '';
      dialog.returnValue = '';
      onClose();
    };

    const handleCancel = (e: Event) => {
      e.preventDefault();
      closeSmoothly();
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);

    // Light-dismiss fallback for browsers without <dialog closedby="any">
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDocPointerDown = (e: PointerEvent) => {
      pressedOutside = dialog.open && isOutside(e);
    };
    const onDocPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        closeSmoothly();
      }
      pressedOutside = false;
    };

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('pointerdown', onDocPointerDown);
      dialog.addEventListener('pointerup', onDocPointerUp);
    } else {
      // Even with closedby="any", clicking backdrop fires cancel/close;
      // intercept backdrop click to animate smoothly when needed.
      const onBackdropClick = (e: MouseEvent) => {
        if (e.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        const inside =
          r.top <= e.clientY &&
          e.clientY <= r.bottom &&
          r.left <= e.clientX &&
          e.clientX <= r.right;
        if (!inside) {
          closeSmoothly();
        }
      };
      dialog.addEventListener('click', onBackdropClick);
      return () => {
        dialog.removeEventListener('close', handleClose);
        dialog.removeEventListener('cancel', handleCancel);
        dialog.removeEventListener('click', onBackdropClick);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('pointerdown', onDocPointerDown);
      dialog.removeEventListener('pointerup', onDocPointerUp);
    };
  }, [onClose, closeSmoothly]);

  const startDrag = (e: ReactPointerEvent<HTMLElement>, fromHandle: boolean) => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open || closingRef.current) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea')) return;

    if (!fromHandle && bodyRef.current && bodyRef.current.scrollTop > 2) {
      return;
    }

    const now = performance.now();
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      currentY: 0,
      lastY: e.clientY,
      lastTime: now,
      velocityY: 0,
      fromHandle,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const moveDrag = (e: ReactPointerEvent<HTMLElement>) => {
    const state = dragStateRef.current;
    const dialog = dialogRef.current;
    if (!state.active || state.pointerId !== e.pointerId || !dialog) return;

    const dy = e.clientY - state.startY;
    if (dy <= 0) {
      if (state.currentY > 0) {
        state.currentY = 0;
        dialog.style.transform = 'translateY(0px)';
      }
      return;
    }

    if (!state.fromHandle && bodyRef.current && bodyRef.current.scrollTop > 2) {
      state.active = false;
      dialog.removeAttribute('data-dragging');
      dialog.style.transform = '';
      return;
    }

    const now = performance.now();
    const dt = Math.max(1, now - state.lastTime);
    state.velocityY = (e.clientY - state.lastY) / dt;
    state.lastY = e.clientY;
    state.lastTime = now;
    state.currentY = dy;

    dialog.setAttribute('data-dragging', 'true');
    dialog.style.transform = `translateY(${dy}px)`;
  };

  const endDrag = (e: ReactPointerEvent<HTMLElement>) => {
    const state = dragStateRef.current;
    const dialog = dialogRef.current;
    if (!state.active || state.pointerId !== e.pointerId || !dialog) return;

    state.active = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore if pointer capture already ended
    }

    const shouldClose = state.currentY > 85 || state.velocityY > 0.45;
    dialog.removeAttribute('data-dragging');

    if (shouldClose) {
      // Force layout so browser transitions smoothly from current dragY to 100%
      void dialog.offsetHeight;
      closeSmoothly();
    } else {
      dialog.style.transform = '';
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="ios-bottom-sheet liquid-glass text-[var(--text-primary)] shadow-2xl"
    >
      <div
        onPointerDown={(e) => startDrag(e, true)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{ touchAction: 'none' }}
        className="select-none px-5 pt-2.5 pb-3 border-b border-black/5 dark:border-white/10"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/20 dark:bg-white/25" />
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-base font-bold tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={closeSmoothly}
            aria-label={`Close ${title}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/8 text-[var(--text-primary)] transition active:scale-90 hover:bg-black/14 dark:bg-white/12 dark:hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={bodyRef}
        onPointerDown={(e) => startDrag(e, false)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="max-h-[68dvh] overflow-y-auto px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        {children}
      </div>
    </dialog>
  );
}
