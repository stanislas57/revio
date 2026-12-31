"use client";

import { useRef, type ReactNode } from "react";
import { sheetOffset, shouldClose } from "../domain/sheet-drag";

const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

/**
 * The top strip of a bottom sheet (handle, title row): drag it down and the sheet follows the finger, the backdrop
 * fades with it; let go past 30 % (or flick) and it slides away and closes, otherwise it springs back (D-150).
 * It moves the dialog with inline styles only, so the Radix dialog keeps its focus and Escape handling; the X button
 * stays the accessible way to close.
 */
export function SheetGrabber({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const drag = useRef<{ startY: number; lastY: number; lastT: number; speed: number; offset: number } | null>(
    null,
  );

  const parts = (el: HTMLElement) => {
    const sheet = el.closest<HTMLElement>('[data-slot="dialog-content"]');
    const overlay = sheet?.parentElement?.querySelector<HTMLElement>('[data-slot="dialog-overlay"]') ?? null;
    return { sheet, overlay };
  };

  function release(el: HTMLElement) {
    const d = drag.current;
    drag.current = null;
    const { sheet, overlay } = parts(el);
    if (!d || !sheet) return;
    const height = sheet.offsetHeight;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ms = reduce ? 0 : 220;
    if (shouldClose(d.offset, height, d.speed)) {
      sheet.style.transition = `transform ${ms}ms ${EASE}`;
      sheet.style.transform = `translateY(${height + 24}px)`;
      if (overlay) {
        overlay.style.transition = `opacity ${ms}ms linear`;
        overlay.style.opacity = "0";
      }
      window.setTimeout(() => {
        // The sheet is already off screen: no second (closing) animation from the top.
        sheet.style.animation = "none";
        if (overlay) overlay.style.animation = "none";
        onClose();
      }, ms);
    } else {
      sheet.style.transition = `transform ${reduce ? 0 : 280}ms ${EASE}`;
      sheet.style.transform = "";
      if (overlay) {
        overlay.style.transition = "opacity 280ms linear";
        overlay.style.opacity = "";
      }
    }
  }

  return (
    <div
      data-sheet-grabber
      className="cursor-grab touch-none select-none active:cursor-grabbing"
      onPointerDown={(e) => {
        // The buttons of the strip (close) keep their own tap.
        if ((e.target as HTMLElement).closest("button, a")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, speed: 0, offset: 0 };
        const { sheet, overlay } = parts(e.currentTarget);
        if (sheet) {
          sheet.style.animation = "none";
          sheet.style.transition = "none";
        }
        if (overlay) overlay.style.transition = "none";
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dt = Math.max(1, e.timeStamp - d.lastT);
        d.speed = (e.clientY - d.lastY) / dt;
        d.lastY = e.clientY;
        d.lastT = e.timeStamp;
        d.offset = sheetOffset(e.clientY - d.startY);
        const { sheet, overlay } = parts(e.currentTarget);
        if (!sheet) return;
        sheet.style.transform = `translateY(${d.offset}px)`;
        if (overlay)
          overlay.style.opacity = String(Math.max(0, 1 - Math.max(0, d.offset) / sheet.offsetHeight));
      }}
      onPointerUp={(e) => release(e.currentTarget)}
      onPointerCancel={(e) => release(e.currentTarget)}
    >
      {children}
    </div>
  );
}
