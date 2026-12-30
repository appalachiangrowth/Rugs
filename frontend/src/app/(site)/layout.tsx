import type { Metadata, Viewport } from "next";
import "./site.css";

export const dynamic = "force-dynamic";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export const metadata: Metadata = {
  description:
    "Shop authentic handmade rugs in Roanoke, VA. Tour our 3D showroom, see any rug in your room, or schedule professional rug cleaning and repair.",
  icons: { icon: "/images/favicon.png" },
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* runs first: decides whether the flying carpet entrance plays */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/site/setup.js" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500;1,700&family=Jost:wght@300;400;500;600&display=swap"
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
