import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import AuthProvider from "@/components/layout/AuthProvider";
import { getCachedMemberCount } from "@/lib/cache";
import SWRProvider from "@/components/layout/SWRProvider";
import { RootChrome } from "@/components/layout/RootChrome";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.ruangcreativemuslim.com"),
  title: "ruangcreativemuslim - Strategi Faceless Creator & Automasi AI",
  description: "Platform produktivitas ngonten & automasi cerdas dari nol tanpa harus nunjukin wajah.",
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png" },
      { url: "/favicon.ico" },
    ],
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: ["/icon.png"],
  },
};

export const viewport = {
  colorScheme: "light dark",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let memberCount = 0;
  try {
    memberCount = await getCachedMemberCount();
  } catch {
    console.log("Error fetching data (Supabase cold start)");
  }

  return (
    <html lang="id" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var t = localStorage.getItem('theme');
                if (t === 'light') {
                  document.documentElement.classList.remove('dark');
                  document.documentElement.classList.add('light');
                  document.documentElement.style.colorScheme = 'light';
                } else {
                  document.documentElement.classList.remove('light');
                  document.documentElement.classList.add('dark');
                  document.documentElement.style.colorScheme = 'dark';
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body
        className={`bg-gray-50 text-gray-800 dark:bg-rn-dark-bg dark:text-gray-200 font-sans selection:bg-rn-accent selection:text-black antialiased relative min-h-screen min-h-dvh overscroll-none`}
        suppressHydrationWarning
      >
        <AuthProvider>
          <SWRProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="light"
              enableSystem={false}
              disableTransitionOnChange
            >
              <RootChrome memberCount={memberCount.toString()}>
                {children}
              </RootChrome>

              <Toaster
                position="bottom-right"
                toastOptions={{
                  className: "!bg-white dark:!bg-[#141B31] !text-gray-900 dark:!text-white !border !border-gray-200 dark:!border-[#2C3246] !shadow-xl !rounded-xl !text-xs !font-bold",
                }}
              />
            </ThemeProvider>
          </SWRProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
