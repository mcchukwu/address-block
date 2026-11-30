import { useEffect, useRef, useState } from "react";
import { PROOF_POINTS } from "./content";
import { ProofCard } from "./proof-card";
import { useMarqueeMotion, wrap } from "./use-marquee-motion";

const UPDATE_INTERVAL_MS = 120;
const SELECT_HOLD_MS = 1200;

export function ProofMarquee() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const { positionRef, widthRef } = useMarqueeMotion(trackRef);
  const holdUntilRef = useRef(0);
  const dragRef = useRef({
    active: false,
    startX: 0,
    lastX: 0,
    moved: false,
    pointerId: 0,
  });
  const [selected, setSelected] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const current = PROOF_POINTS[selected];

  useEffect(() => {
    function update() {
      if (performance.now() < holdUntilRef.current) {
        return;
      }
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!viewport || !track) {
        return;
      }
      const center =
        viewport.getBoundingClientRect().left + viewport.clientWidth / 2;
      let nearest = 0;
      let nearestDistance = Number.POSITIVE_INFINITY;
      for (const card of track.querySelectorAll<HTMLElement>(
        "[data-proof-index]",
      )) {
        const box = card.getBoundingClientRect();
        const distance = Math.abs(box.left + box.width / 2 - center);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = Number(card.dataset.proofIndex);
        }
      }
      setSelected((value) => (value === nearest ? value : nearest));
    }
    update();
    const timer = window.setInterval(update, UPDATE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  function choose(index: number): void {
    setSelected(index);
    holdUntilRef.current = performance.now() + SELECT_HOLD_MS;
    setAnnouncement(`${PROOF_POINTS[index].label} ${PROOF_POINTS[index].detail}`);
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>): void {
    dragRef.current = {
      active: true,
      startX: event.clientX,
      lastX: event.clientX,
      moved: false,
      pointerId: event.pointerId,
    };
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>): void {
    if (!dragRef.current.active) {
      return;
    }
    if (!dragRef.current.moved) {
      if (Math.abs(event.clientX - dragRef.current.startX) <= 8) {
        return;
      }
      dragRef.current.moved = true;
      event.currentTarget.setPointerCapture(dragRef.current.pointerId);
    }
    const delta = event.clientX - dragRef.current.lastX;
    dragRef.current.lastX = event.clientX;
    const width = widthRef.current;
    if (width > 0) {
      positionRef.current = wrap(positionRef.current - delta, width);
    }
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>): void {
    if (event.currentTarget.hasPointerCapture(dragRef.current.pointerId)) {
      event.currentTarget.releasePointerCapture(dragRef.current.pointerId);
    }
    dragRef.current.active = false;
    if (dragRef.current.moved) {
      window.setTimeout(() => {
        dragRef.current.moved = false;
      }, 0);
    }
  }

  return (
    <div className="mt-6">
      <p className="m-0 text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
        Proof points
      </p>

      <div
        ref={viewportRef}
        data-testid="proof-marquee"
        className="relative mt-4 touch-pan-y overflow-x-clip overflow-y-visible py-3"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(event) => {
          if (dragRef.current.moved) {
            dragRef.current.moved = false;
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        <div
          ref={trackRef}
          data-testid="proof-track"
          className="flex w-max select-none will-change-transform"
        >
          {[0, 1].map((copy) => (
            <div
              key={copy}
              aria-hidden={copy === 1 ? "true" : undefined}
              className="flex shrink-0 gap-4 pr-4"
            >
              {PROOF_POINTS.map((proof, index) => (
                <ProofCard
                  key={proof.label}
                  proof={proof}
                  index={index}
                  active={selected === index}
                  duplicate={copy === 1}
                  onSelect={choose}
                />
              ))}
            </div>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-background to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-background to-transparent"
        />
      </div>

      <div
        data-testid="proof-detail"
        className="mt-1 min-h-32 rounded-lg border border-border bg-card p-5"
      >
        <div key={selected} className="proof-detail">
          <p className="m-0 text-xs font-medium tracking-[0.18em] text-accent uppercase">
            {String(selected + 1).padStart(2, "0")}
          </p>
          <p className="mt-2 text-base font-semibold">{current.label}</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {current.detail}
          </p>
        </div>
      </div>
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
