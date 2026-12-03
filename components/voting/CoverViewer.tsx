"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { clampPan, RESET, zoomAt, type View } from "@/lib/zoom";

const BUTTON =
  "rounded-lg border border-white/30 bg-black/70 px-3 py-2 font-mono text-sm text-white hover:border-yellow-400 hover:text-yellow-300";

function ZoomStage({ url, title }: { url: string; title: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(RESET);
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; scale: number } | null>(null);

  const size = () => {
    const rect = frame.current?.getBoundingClientRect();
    return rect ? { rect, w: rect.width, h: rect.height } : null;
  };

  // Cursor position relative to the frame centre, which is where transforms originate.
  const local = (clientX: number, clientY: number) => {
    const s = size();
    if (!s) return null;
    return {
      ...s,
      px: clientX - s.rect.left - s.w / 2,
      py: clientY - s.rect.top - s.h / 2,
    };
  };

  const zoomBy = (factor: number, clientX?: number, clientY?: number) => {
    const s = size();
    if (!s) return;
    const at =
      clientX === undefined || clientY === undefined
        ? { px: 0, py: 0 }
        : local(clientX, clientY)!;
    setView((v) => zoomAt(v, v.scale * factor, at.px, at.py, s.w, s.h));
  };

  const onWheel = (e: React.WheelEvent) => {
    zoomBy(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setDragging(true);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        scale: view.scale,
      };
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const previous = pointers.current.get(e.pointerId);
    if (!previous) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const s = size();
    if (!s) return;
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = local((a.x + b.x) / 2, (a.y + b.y) / 2)!;
      const target = pinch.current.scale * (distance / pinch.current.distance);
      setView((v) => zoomAt(v, target, mid.px, mid.py, s.w, s.h));
      return;
    }
    const dx = e.clientX - previous.x;
    const dy = e.clientY - previous.y;
    setView((v) => clampPan({ ...v, x: v.x + dx, y: v.y + dy }, s.w, s.h));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) setDragging(false);
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    if (view.scale > 1) setView(RESET);
    else zoomBy(2.5, e.clientX, e.clientY);
  };

  return (
    <>
      <div
        ref={frame}
        className="relative h-full w-full touch-none select-none overflow-hidden"
        style={{ cursor: view.scale > 1 ? "grab" : "zoom-in" }}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
      >
        <div
          className="absolute inset-0"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            transition: dragging ? "none" : "transform 80ms ease-out",
          }}
        >
          <Image
            src={url}
            alt={`Cover image for ${title}`}
            fill
            sizes="100vw"
            quality={90}
            draggable={false}
            className="pointer-events-none object-contain"
          />
        </div>
      </div>
      <div className="pointer-events-auto absolute bottom-4 left-1/2 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          className={BUTTON}
          onClick={() => zoomBy(1 / 1.5)}
          aria-label="Zoom out"
        >
          −
        </button>
        <span
          className="min-w-14 rounded-lg bg-black/70 px-2 py-2 text-center font-mono text-sm text-white"
          aria-live="polite"
        >
          {Math.round(view.scale * 100)}%
        </span>
        <button
          type="button"
          className={BUTTON}
          onClick={() => zoomBy(1.5)}
          aria-label="Zoom in"
        >
          +
        </button>
        <button type="button" className={BUTTON} onClick={() => setView(RESET)}>
          Fit
        </button>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={BUTTON}
        >
          Open original ↗
        </a>
      </div>
    </>
  );
}

// The read page shows the whole cover (no cropping); clicking opens it full screen to zoom and pan.
export function CoverViewer({ url, title }: { url: string; title: string }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="group relative block aspect-video w-full overflow-hidden bg-black/60 focus-visible:outline-2 focus-visible:outline-yellow-400"
          aria-label={`View the cover image for ${title} full screen`}
        >
          <Image
            src={url}
            alt=""
            fill
            sizes="(min-width: 1024px) 900px, 100vw"
            className="object-contain transition-transform group-hover:scale-[1.01]"
          />
          <span className="absolute bottom-3 right-3 rounded-full bg-black/75 px-3 py-1.5 text-sm text-white opacity-90 group-hover:opacity-100">
            🔍 Click to view &amp; zoom
          </span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/90" />
        <Dialog.Content className="fixed inset-0 z-50 outline-none">
          <Dialog.Title className="sr-only">
            Cover image for {title}
          </Dialog.Title>
          <Dialog.Description className="sr-only">
            Scroll, pinch or double-click to zoom. Drag to move around. Press
            Escape to close.
          </Dialog.Description>
          <ZoomStage url={url} title={title} />
          <div className="absolute left-4 right-4 top-4 flex items-start justify-between gap-3">
            <p className="rounded-lg bg-black/70 px-3 py-2 text-sm text-gray-200">
              {title} · scroll, pinch or double-click to zoom, drag to move
            </p>
            <Dialog.Close className={BUTTON} aria-label="Close">
              ✕ Close
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
