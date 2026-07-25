import type { Metadata } from "next";
import "./globals.css";

// Fonts are declared as CSS custom properties in globals.css using system
// font stacks (see :root). This project intentionally avoids next/font's
// Google Fonts fetch so the build works fully offline. To use the real
// Fraunces / Inter / IBM Plex Mono webfonts, either:
//   1) restore `import { Fraunces, Inter, IBM_Plex_Mono } from "next/font/google"`
//      once you have network access, or
//   2) self-host the .woff2 files under /public/fonts and load them with
//      next/font/local.

export const metadata: Metadata = {
  title: "Hemin | Adaptive Mental Wellness",
  description:
    "AI-powered adaptive mental wellness and therapeutic audio generation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
