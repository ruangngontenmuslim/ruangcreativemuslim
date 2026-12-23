"use client";

import React from "react";
import { LockedViewportScrollContainer } from "@/components/ui/LockedViewportScrollContainer";

interface CuanFacelessScrollContainerProps {
  children: React.ReactNode;
}

/**
 * Isolated fixed-viewport scroll wrapper for /cuan-faceless reusing shared boundary touch guards.
 */
export function CuanFacelessScrollContainer({
  children,
}: CuanFacelessScrollContainerProps) {
  return (
    <LockedViewportScrollContainer className="cf-outer-bg cf-font-body w-full text-[#272D39] dark:text-[#F8FAFC] selection:bg-[#DCE888] selection:text-[#272D39]">
      {children}
    </LockedViewportScrollContainer>
  );
}
