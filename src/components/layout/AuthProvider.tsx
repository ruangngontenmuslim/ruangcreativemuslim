"use client";

import { SessionProvider } from "next-auth/react";
import { usePathname } from "next/navigation";

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPurePublicLanding =
    pathname === "/cuan-faceless" || pathname?.startsWith("/cuan-faceless/");

  // Skip SessionProvider entirely on /cuan-faceless so ad/bio clicks never trigger /api/auth/session
  if (isPurePublicLanding) {
    return <>{children}</>;
  }

  return <SessionProvider refetchOnWindowFocus={false}>{children}</SessionProvider>;
}
