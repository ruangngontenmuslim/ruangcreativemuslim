"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface LanyardNameTagProps {
  /** Ref passed to FigmaSelectionOverlay so hovering highlights the ID holder. */
  holderRef?: React.RefObject<HTMLDivElement | null>;
  /** Optional isolated scroll container ref (when root document scroll is locked). */
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * Interactive two-pivot hanging lanyard ID badge matching dmvtkn's drop-in intro,
 * clip hinge articulation, non-click hover momentum impulse, damped pendulum physics,
 * and Ruang Ngonten / cuan-faceless styling.
 */
export function LanyardNameTag({ holderRef, scrollContainerRef }: LanyardNameTagProps) {
  const ayunRef = useRef<HTMLDivElement | null>(null);
  const gantungRef = useRef<HTMLDivElement | null>(null);

  // Drop-in vertical translation + elastic rubber pull (dragY)
  const dropStateRef = useRef<"falling" | "catching" | "settled">("falling");
  const dropYRef = useRef(-1050);
  const dropVelRef = useRef(18);
  const dragYRef = useRef(0);
  const dragVelYRef = useRef(0);

  // Upper strap pivot (.ayun) + lower clip hinge (.gantung)
  const ayunAngleRef = useRef(0);
  const ayunVelRef = useRef(0);
  const gantungAngleRef = useRef(0);
  const gantungVelRef = useRef(0);

  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartYRef = useRef(0);
  const dragBaseAyunRef = useRef(0);
  const dragBaseGantungRef = useRef(0);
  const lastDragXRef = useRef(0);
  const lastDragYRef = useRef(0);

  const lastHoverXRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  const [isDragging, setIsDragging] = useState(false);

  const applyTransforms = (yOffset: number, ayunDeg: number, gantungDeg: number) => {
    if (ayunRef.current) {
      ayunRef.current.style.transform = `translateY(${yOffset.toFixed(1)}px) rotate(${ayunDeg.toFixed(3)}deg)`;
    }
    if (gantungRef.current) {
      gantungRef.current.style.transform = `rotate(${gantungDeg.toFixed(3)}deg)`;
    }
  };

  const startLoop = () => {
    if (rafRef.current !== null) return;
    lastFrameRef.current = null;

    const tick = (now: number) => {
      const prevNow = lastFrameRef.current ?? now;
      lastFrameRef.current = now;
      // Normalized to 60fps steps so physics feel identical across 60Hz & 120Hz displays
      const dt = Math.min(Math.max((now - prevNow) / 16.6667, 0.2), 2.2);

      if (!isDraggingRef.current) {
        // 1. Page-open drop + elastic strap catch impulse
        if (dropStateRef.current === "falling") {
          dropVelRef.current += 4.4 * dt;
          dropYRef.current += dropVelRef.current * dt;

          if (dropYRef.current >= 0) {
            dropStateRef.current = "catching";
            dropYRef.current = 8.5;
            dropVelRef.current = -4.3;
            // Strap arrests fall abruptly -> snaps .ayun & .gantung then settles cleanly to 0deg
            ayunVelRef.current += 1.48;
            gantungVelRef.current -= 3.35;
          }
        } else if (dropStateRef.current === "catching") {
          dropVelRef.current =
            (dropVelRef.current - 0.36 * dropYRef.current * dt) * Math.pow(0.72, dt);
          dropYRef.current += dropVelRef.current * dt;

          if (Math.abs(dropYRef.current) < 0.08 && Math.abs(dropVelRef.current) < 0.08) {
            dropYRef.current = 0;
            dropVelRef.current = 0;
            dropStateRef.current = "settled";
          }
        }

        // 2. Elastic vertical pull return spring (after pulling the card up/down)
        if (Math.abs(dragYRef.current) > 0.04 || Math.abs(dragVelYRef.current) > 0.04) {
          dragVelYRef.current =
            (dragVelYRef.current - 0.24 * dragYRef.current * dt) * Math.pow(0.81, dt);
          dragYRef.current += dragVelYRef.current * dt;
        } else {
          dragYRef.current = 0;
          dragVelYRef.current = 0;
        }

        // 3. Upper strap pendulum spring returning cleanly to 0deg stillness
        ayunVelRef.current =
          (ayunVelRef.current - 0.052 * ayunAngleRef.current * dt) * Math.pow(0.912, dt);
        ayunAngleRef.current += ayunVelRef.current * dt;

        // 4. Lower clip hinge pendulum coupled lightly with strap velocity, settling to 0deg
        const fGantung = -0.094 * gantungAngleRef.current - ayunVelRef.current * 0.14;
        gantungVelRef.current =
          (gantungVelRef.current + fGantung * dt) * Math.pow(0.905, dt);
        gantungAngleRef.current += gantungVelRef.current * dt;

        applyTransforms(
          dropYRef.current + dragYRef.current,
          ayunAngleRef.current,
          gantungAngleRef.current
        );

        const isAtRest =
          dropStateRef.current === "settled" &&
          Math.abs(dragYRef.current) < 0.05 &&
          Math.abs(dragVelYRef.current) < 0.05 &&
          Math.abs(ayunAngleRef.current) < 0.015 &&
          Math.abs(ayunVelRef.current) < 0.015 &&
          Math.abs(gantungAngleRef.current) < 0.015 &&
          Math.abs(gantungVelRef.current) < 0.015;

        if (isAtRest) {
          dragYRef.current = 0;
          dragVelYRef.current = 0;
          ayunAngleRef.current = 0;
          ayunVelRef.current = 0;
          gantungAngleRef.current = 0;
          gantungVelRef.current = 0;
          applyTransforms(0, 0, 0);
          rafRef.current = null;
          return;
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useIsomorphicLayoutEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReduced) {
      dropStateRef.current = "settled";
      dropYRef.current = 0;
      dragYRef.current = 0;
      ayunAngleRef.current = 0;
      gantungAngleRef.current = 0;
      applyTransforms(0, 0, 0);
      return;
    }

    if (typeof window !== "undefined") {
      dropYRef.current = -Math.max(820, Math.round(window.innerHeight * 1.35));
    }
    applyTransforms(dropYRef.current, 0, 0);
    startLoop();

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - dragStartXRef.current;
      const dy = e.clientY - dragStartYRef.current;
      const moveX = e.clientX - lastDragXRef.current;
      const moveY = e.clientY - lastDragYRef.current;
      lastDragXRef.current = e.clientX;
      lastDragYRef.current = e.clientY;

      // Rubber tension vertically: pulls downward smoothly up to ~38px and slightly upward up to ~12px
      const targetDragY =
        dy >= 0 ? 38 * Math.tanh(dy / 56) : 12 * Math.tanh(dy / 40);
      const targetAyun = Math.max(-9, Math.min(9, dragBaseAyunRef.current - dx * 0.045));
      const targetGantung = Math.max(
        -24,
        Math.min(24, dragBaseGantungRef.current - dx * 0.135)
      );

      dragVelYRef.current = Math.max(-8, Math.min(8, moveY * 0.25));
      ayunVelRef.current = Math.max(-3.5, Math.min(3.5, -moveX * 0.08));
      gantungVelRef.current = Math.max(-6, Math.min(6, -moveX * 0.16));

      dragYRef.current = targetDragY;
      ayunAngleRef.current = targetAyun;
      gantungAngleRef.current = targetGantung;

      applyTransforms(targetDragY, targetAyun, targetGantung);
    };

    const handlePointerUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDragging(false);
      // Elastic snap-back impulse when released after pulling
      dragVelYRef.current -= dragYRef.current * 0.18;
      startLoop();
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (prefersReduced) return;

    const scrollEl = scrollContainerRef?.current ?? null;
    const getScrollY = () => (scrollEl ? scrollEl.scrollTop : window.scrollY);
    let lastScrollY = getScrollY();

    const handleScroll = () => {
      const currentY = getScrollY();
      const dy = currentY - lastScrollY;
      lastScrollY = currentY;
      if (isDraggingRef.current || dropStateRef.current === "falling") return;
      if (Math.abs(dy) < 0.8 || Math.abs(dy) > 180) return;

      // Subtle vertical inertia + dual-pivot lanyard sway while page scrolls
      dragVelYRef.current = Math.max(-3.6, Math.min(3.6, dragVelYRef.current - dy * 0.055));
      ayunVelRef.current = Math.max(-1.6, Math.min(1.6, ayunVelRef.current - dy * 0.028));
      gantungVelRef.current = Math.max(-3.4, Math.min(3.4, gantungVelRef.current - dy * 0.068));
      startLoop();
    };

    const target: EventTarget = scrollEl ?? window;
    target.addEventListener("scroll", handleScroll, { passive: true });
    return () => target.removeEventListener("scroll", handleScroll);
  }, [scrollContainerRef]);

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingRef.current || e.pointerType === "touch" || dropStateRef.current === "falling") {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    // Entry impulse kicks .gantung (~5-11deg) while keeping .ayun calm at 0deg
    const entryImpulse = relX <= 0 ? -2.2 : 2.2;
    gantungVelRef.current = Math.max(-4.5, Math.min(4.5, gantungVelRef.current + entryImpulse));
    lastHoverXRef.current = e.clientX;
    startLoop();
  };

  const handlePointerMoveHover = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingRef.current || e.pointerType === "touch" || dropStateRef.current === "falling") {
      return;
    }
    const prevX = lastHoverXRef.current;
    lastHoverXRef.current = e.clientX;
    if (prevX === null) return;

    const dx = e.clientX - prevX;
    if (Math.abs(dx) < 1.2) return;

    // Cursor sweep imparts momentum solely to .gantung clip hinge without requiring click
    const impulse = Math.max(-2.2, Math.min(2.2, -dx * 0.145));
    gantungVelRef.current = Math.max(-4.8, Math.min(4.8, gantungVelRef.current + impulse));
    startLoop();
  };

  const handlePointerLeaveHover = () => {
    lastHoverXRef.current = null;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    dropStateRef.current = "settled";
    dropYRef.current = 0;
    isDraggingRef.current = true;
    setIsDragging(true);
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    lastDragXRef.current = e.clientX;
    lastDragYRef.current = e.clientY;
    dragBaseAyunRef.current = ayunAngleRef.current;
    dragBaseGantungRef.current = gantungAngleRef.current;
    startLoop();
  };

  const handleKeyNudge = () => {
    dragVelYRef.current += 2.2;
    gantungVelRef.current += gantungAngleRef.current >= 0 ? -2.8 : 2.8;
    startLoop();
  };

  return (
    <div className="relative select-none w-[clamp(116px,31vw,142px)] sm:w-[172px] min-h-[246px] sm:min-h-[308px]">
      {/* Upper pivot .ayun extending well past viewport top so strap stays visible & never detaches on pull */}
      <div
        ref={ayunRef}
        style={{ transformOrigin: "50% 0" }}
        className="absolute inset-x-0 bottom-0 -top-[260px] flex flex-col items-center pointer-events-none will-change-transform"
      >
        {/* Olive Brand Lanyard Ribbon with clear visible strap & handle text */}
        <div
          aria-hidden="true"
          className="pv-lanyard-strap relative flex-1 min-h-0 w-[19px] overflow-hidden"
        >
          <span className="absolute left-1/2 bottom-[8px] -translate-x-1/2 rotate-180 [writing-mode:vertical-rl] whitespace-nowrap text-[8px] font-extrabold tracking-[0.16em] uppercase text-white/95">
            @ruangcreativemuslim ✦ ngonten AI ✦ @ruangcreativemuslim ✦ ngonten AI ✦
          </span>
        </div>

        {/* Lower clip hinge .gantung */}
        <div
          ref={gantungRef}
          style={{ transformOrigin: "50% 0" }}
          className="relative w-full flex flex-col items-center pointer-events-auto touch-none"
        >
          {/* Exact dmvtkn-style Collar (Olive #768D32) + Metallic Ring + Slot Clasp SVG */}
          <svg
            viewBox="0 0 26 34"
            aria-hidden="true"
            className="block w-[26px] h-[34px] -mt-[1px] relative z-[2] pointer-events-none"
          >
            <path d="M5 0h16v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#637828" />
            <rect
              x="4.5"
              y="8.5"
              width="17"
              height="11"
              rx="4"
              fill="none"
              stroke="#9AA1A9"
              strokeWidth="3"
            />
            <rect
              x="9"
              y="17"
              width="8"
              height="17"
              rx="2.5"
              fill="#C9CED4"
              stroke="#8D949C"
              strokeWidth="1.4"
            />
          </svg>

          {/* Compact Matte Dark Slate Holder Sleeve matching cuan-faceless (#272D39, no grid) */}
          <div
            ref={holderRef}
            data-sel-item="true"
            data-lanyard-drag="true"
            tabIndex={0}
            role="button"
            aria-label="Kartu Nama Abu Harits - Tarik ke bawah atau samping untuk menggoyangkan"
            title="Tarik-tarik ke bawah atau ke samping!"
            onPointerDown={handlePointerDown}
            onPointerEnter={handlePointerEnter}
            onPointerMove={handlePointerMoveHover}
            onPointerLeave={handlePointerLeaveHover}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleKeyNudge();
              }
            }}
            className={`pv-holder-sleeve relative w-full -mt-[12px] p-[7px] pt-[15px] rounded-[16px] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.08),0_2px_4px_rgba(0,0,0,0.12),0_18px_34px_rgba(39,45,57,0.28)] touch-none focus:outline-none ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            {/* Top Horizontal Slot Cutout */}
            <div
              aria-hidden="true"
              className="pv-holder-slot absolute left-1/2 top-[6px] -translate-x-1/2 w-[30px] h-[6px] rounded-[4px]"
            />

            {/* Tilted RUANG CREATIVE MUSLIM Brand Sticker positioned below header strip so "ID" stays clearly visible */}
            <div
              aria-hidden="true"
              className="absolute -right-[11px] sm:-right-[13px] top-[47px] sm:top-[56px] z-20 w-[34px] h-[34px] sm:w-[44px] sm:h-[44px] rounded-[9px] sm:rounded-[11px] bg-[#DDF000] rotate-[14deg] shadow-[0_3px_0_#282E3B] overflow-hidden border-[1.75px] border-[#272D39] pointer-events-none"
            >
              <img
                src="/preview/rcm-logo.png"
                alt=""
                draggable={false}
                className="block w-full h-full object-cover select-none"
              />
            </div>

            {/* Inner Crisp White ID Card */}
            <div className="w-full rounded-[10px] sm:rounded-[12px] bg-white overflow-hidden text-left">
              {/* Brand Olive Header Strip with RUANG CREATIVE MUSLIM logo + Founder ID */}
              <div className="flex items-center gap-[4px] sm:gap-[6px] px-[6px] sm:px-[9px] py-[5px] sm:py-[6px] bg-[#768D32] text-white text-[10px] sm:text-[12.5px] font-extrabold tracking-[-0.015em] leading-none">
                <img
                  src="/preview/rcm-logo.png"
                  alt="Logo ruangcreativemuslim"
                  draggable={false}
                  className="w-[15px] h-[15px] sm:w-[20px] sm:h-[20px] rounded-[4px] sm:rounded-[5px] object-cover shrink-0 border border-black/20 select-none"
                />
                <span className="truncate">Founder</span>
                <em className="ml-auto shrink-0 not-italic text-[8.5px] sm:text-[10px] tracking-[0.14em] text-[#DCE888]">
                  ID
                </em>
              </div>

              {/* Balanced 1:0.92 Head-and-Shoulders Portrait Box */}
              <div className="mx-[7px] sm:mx-[8px] mt-[7px] sm:mt-[8px] aspect-[1/0.92] rounded-[8px] overflow-hidden bg-[#272D39]">
                <img
                  src="/preview/angga-nametag.jpg"
                  alt="Foto Profil Abu Harits"
                  draggable={false}
                  className="block w-full h-full object-cover object-[50%_26%] pointer-events-none select-none"
                />
              </div>

              {/* Name & Role */}
              <p className="px-[8px] sm:px-[9px] pt-[6px] sm:pt-[8px] text-[13.5px] sm:text-[16.5px] font-extrabold tracking-[-0.02em] leading-[1.05] uppercase text-[#272D39]">
                ABU HARITS
              </p>

              <span className="inline-block mx-[8px] sm:mx-[9px] mt-[4px] px-[5px] sm:px-[7px] py-[2px] sm:py-[3px] rounded-[4px] sm:rounded-[5px] bg-[#272D39] text-[#DCE888] text-[6.7px] sm:text-[9px] font-bold tracking-[0.04em] sm:tracking-[0.06em] uppercase leading-tight whitespace-nowrap">
                FACELESS CREATOR
              </span>

              {/* Barcode & Handle */}
              <div className="flex items-center justify-between gap-[3px] sm:gap-[4px] px-[7px] sm:px-[9px] pt-[6px] sm:pt-[7px] pb-[7px] sm:pb-[9px]">
                <span aria-hidden="true" className="pv-barcode w-[20px] sm:w-[30px] h-[12px] sm:h-[13px] shrink-0" />
                <small className="text-[6.3px] sm:text-[8.2px] font-bold tracking-[-0.02em] text-[#6B6B6B] leading-none whitespace-nowrap">
                  @ruangcreativemuslim
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
