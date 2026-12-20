"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { NavigationProgressBar } from "./NavigationProgressBar";

function isStandaloneChromeHidden(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname === "/cuan-faceless" ||
    pathname.startsWith("/cuan-faceless") ||
    pathname === "/tools-riset" ||
    pathname.startsWith("/tools-riset") ||
    pathname === "/tools-ngonten" ||
    pathname.startsWith("/tools-ngonten")
  );
}

export function RootChrome({
  memberCount,
  children,
}: {
  memberCount: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const hideGlobalChrome = isStandaloneChromeHidden(pathname);

  return (
    <>
      <Suspense>
        <NavigationProgressBar />
      </Suspense>
      <div className="w-full min-h-screen min-h-dvh flex flex-col relative overscroll-none">
        {!hideGlobalChrome && (
          <Suspense>
            <Navbar memberCount={memberCount} />
          </Suspense>
        )}
        <main className="flex-1 flex flex-col pt-16 md:pt-16 pb-1 overscroll-none">
          {children}
        </main>
        {!hideGlobalChrome && <Footer />}
      </div>
    </>
  );
}
