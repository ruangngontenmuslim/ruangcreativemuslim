"use client";

import React, { useEffect, useRef } from "react";

interface LockedViewportScrollContainerProps {
  children: React.ReactNode;
  className?: string;
  externalRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * Isolated fixed-viewport scroll wrapper that locks root document overscroll
 * bounce/stretch (iOS rubber-banding & Android StretchOverscrollEffect) while keeping
 * smooth vertical scrolling, clean button taps, and draggable lanyard gestures intact.
 */
export function LockedViewportScrollContainer({
  children,
  className = "",
  externalRef,
}: LockedViewportScrollContainerProps) {
  const internalRef = useRef<HTMLDivElement | null>(null);

  const setRefs = (node: HTMLDivElement | null) => {
    internalRef.current = node;
    if (externalRef) {
      externalRef.current = node;
    }
  };

  useEffect(() => {
    const container = internalRef.current;
    if (!container) return;

    let startX = 0;
    let startY = 0;
    let lastY = 0;
    let tracking = false;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        tracking = false;
        return;
      }
      // Keep interactive lanyard elastic touch dragging unhindered
      if ((e.target as HTMLElement | null)?.closest?.('[data-lanyard-drag="true"]')) {
        tracking = false;
        return;
      }
      tracking = true;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      lastY = startY;

      if (container.scrollTop < 0) {
        container.scrollTop = 0;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!tracking || e.touches.length !== 1) return;

      const currentX = e.touches[0].clientX;
      const currentY = e.touches[0].clientY;
      const deltaY = currentY - lastY;
      const totalDeltaX = Math.abs(currentX - startX);
      const totalDeltaY = Math.abs(currentY - startY);
      lastY = currentY;

      // Preserve clean taps on buttons/links
      if (totalDeltaY < 2 && totalDeltaX < 2) return;

      // Only clamp vertical drag attempts so horizontal gestures remain intact
      if (totalDeltaY < totalDeltaX) return;

      const maxScrollTop = Math.max(
        0,
        container.scrollHeight - container.clientHeight
      );
      const isAtTop = container.scrollTop <= 0;
      const isAtBottom = container.scrollTop >= maxScrollTop - 1.5;

      const pullingDownAtTop =
        isAtTop && (deltaY > 0 || (currentY - startY > 2 && deltaY >= 0));
      const pullingUpAtBottom =
        isAtBottom && (deltaY < 0 || (startY - currentY > 2 && deltaY <= 0));

      if ((pullingDownAtTop || pullingUpAtBottom) && e.cancelable) {
        e.preventDefault();
      }
    };

    const handleTouchEnd = () => {
      tracking = false;
    };

    const preventOuterTouchMove = (e: TouchEvent) => {
      if (!container.contains(e.target as Node) && e.cancelable) {
        e.preventDefault();
      }
    };

    container.addEventListener("touchstart", handleTouchStart, {
      passive: true,
    });
    container.addEventListener("touchmove", handleTouchMove, {
      passive: false,
    });
    container.addEventListener("touchend", handleTouchEnd, { passive: true });
    container.addEventListener("touchcancel", handleTouchEnd, {
      passive: true,
    });
    document.addEventListener("touchmove", preventOuterTouchMove, {
      passive: false,
    });

    return () => {
      container.removeEventListener("touchstart", handleTouchStart);
      container.removeEventListener("touchmove", handleTouchMove);
      container.removeEventListener("touchend", handleTouchEnd);
      container.removeEventListener("touchcancel", handleTouchEnd);
      document.removeEventListener("touchmove", preventOuterTouchMove);
    };
  }, []);

  return (
    <div ref={setRefs} className={className}>
      {children}
    </div>
  );
}
