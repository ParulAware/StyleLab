import "@fontsource-variable/playfair-display";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "@fontsource-variable/manrope";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { OfflineSupport } from "@/components/install";
import { Nav } from "@/components/nav";
import { StoreProvider } from "@/components/store";

export const metadata: Metadata = {
  title: "StyleLab",
  description: "Your closet, your photo, your outfits. Try clothes on before you get dressed.",
  appleWebApp: { capable: true, title: "StyleLab", statusBarStyle: "default" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#faf5f4" }, { media: "(prefers-color-scheme: dark)", color: "#171114" }],
};

// Runs before the first paint so the page never flashes the wrong theme.
const installPrompt = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.installEvent=e})`;
const theme = `try{document.documentElement.dataset.theme=localStorage.getItem("stylelab-theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch{document.documentElement.dataset.theme="light"}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
        <script dangerouslySetInnerHTML={{ __html: theme }} />
        {/* The browser can offer installing before the page is ready, so the offer is kept for the button. */}
        <script dangerouslySetInnerHTML={{ __html: installPrompt }} />
      </head>
      <body><StoreProvider><div className="shell"><Nav />{children}</div></StoreProvider><OfflineSupport /></body>
    </html>
  );
}
