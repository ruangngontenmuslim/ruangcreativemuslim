"use client";

import React, { useCallback, useEffect, useState } from "react";

interface SelectionRect {
  left: number;
  top: number;
  width: number;
  height: number;
  showSize: boolean;
}

interface FigmaSelectionOverlayProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  defaultTargetRef: React.RefObject<HTMLElement | null>;
}

/**
 * Dynamic Figma-style blue bounding box (#0D99FF) with 4 corner anchor handles
 * that rests initially on the headline keyword and glides to hovered interactive cards.
 */
export function FigmaSelectionOverlay({
  containerRef,
  defaultTargetRef,
}: FigmaSelectionOverlayProps) {
  const [activeEl, setActiveEl] = useState<HTMLElement | null>(null);
  const [rect, setRect] = useState<SelectionRect | null>(null);

  const measure = useCallback(
    (target: HTMLElement | null, isDefault: boolean) => {
      const container = containerRef.current;
      if (!container || !target) return;

      const cRect = container.getBoundingClientRect();
      const tRect = target.getBoundingClientRect();
      if (tRect.width === 0 || tRect.height === 0) return;

      const padX = isDefault ? 6 : 2;
      const padY = isDefault ? 2 : 2;

      setRect({
        left: tRect.left - cRect.left - padX,
        top: tRect.top - cRect.top - padY,
        width: tRect.width + padX * 2,
        height: tRect.height + padY * 2,
        showSize: !isDefault,
      });
    },
    [containerRef]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const currentTarget = activeEl ?? defaultTargetRef.current;
    const isDefault = activeEl === null;
    measure(currentTarget, isDefault);

    const handleOver = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest(
        "[data-sel-item='true']"
      ) as HTMLElement | null;
      if (target) {
        setActiveEl(target);
      }
    };

    const handleLeaveContainer = () => {
      setActiveEl(null);
    };

    const handleFocusIn = (e: FocusEvent) => {
      const target = (e.target as HTMLElement | null)?.closest(
        "[data-sel-item='true']"
      ) as HTMLElement | null;
      if (target) setActiveEl(target);
    };

    const handleFocusOut = () => {
      setActiveEl(null);
    };

    const handleRelayout = () => {
      measure(activeEl ?? defaultTargetRef.current, activeEl === null);
    };

    container.addEventListener("mouseover", handleOver);
    container.addEventListener("mouseleave", handleLeaveContainer);
    container.addEventListener("focusin", handleFocusIn);
    container.addEventListener("focusout", handleFocusOut);
    window.addEventListener("resize", handleRelayout);

    const resizeObserver = new ResizeObserver(handleRelayout);
    resizeObserver.observe(container);

    return () => {
      container.removeEventListener("mouseover", handleOver);
      container.removeEventListener("mouseleave", handleLeaveContainer);
      container.removeEventListener("focusin", handleFocusIn);
      container.removeEventListener("focusout", handleFocusOut);
      window.removeEventListener("resize", handleRelayout);
      resizeObserver.disconnect();
    };
  }, [activeEl, containerRef, defaultTargetRef, measure]);

  if (!rect) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        transform: `translate3d(${rect.left}px, ${rect.top}px, 0)`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      }}
      className="pointer-events-none absolute top-0 left-0 z-30 border-[1.5px] border-[#0D99FF] transition-[transform,width,height] duration-200 ease-out"
    >
      {/* Four white/blue resize corner handles */}
      <span className="absolute -top-[4px] -left-[4px] w-[7px] h-[7px] bg-white border-[1.5px] border-[#0D99FF]" />
      <span className="absolute -top-[4px] -right-[4px] w-[7px] h-[7px] bg-white border-[1.5px] border-[#0D99FF]" />
      <span className="absolute -bottom-[4px] -left-[4px] w-[7px] h-[7px] bg-white border-[1.5px] border-[#0D99FF]" />
      <span className="absolute -bottom-[4px] -right-[4px] w-[7px] h-[7px] bg-white border-[1.5px] border-[#0D99FF]" />

      {/* Live dimension pill badge shown on hovered elements */}
      {rect.showSize && (
        <div className="absolute left-1/2 -translate-x-1/2 -bottom-[22px] px-1.5 py-[2px] rounded-[4px] bg-[#0D99FF] text-white text-[10px] font-bold tracking-tight tabular-nums whitespace-nowrap shadow-xs">
          {Math.round(rect.width)} × {Math.round(rect.height)}
        </div>
      )}
    </div>
  );
}
