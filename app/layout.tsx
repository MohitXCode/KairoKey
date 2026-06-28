import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ServiceWorkerRegistrar } from "@/components/providers/sw-registrar";
import { OfflineBanner } from "@/components/ui/offline-banner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "KairoKey — Type with Intent",
    template: "%s | KairoKey",
  },
  description:
    "KairoKey is an elite AI-adaptive typing improvement platform. Every keystroke, diagnosed. Powered by Groq AI with real-time finger heatmaps, adaptive coaching, and precision diagnostics.",
  keywords: [
    "typing practice",
    "typing speed",
    "WPM",
    "AI typing coach",
    "keystroke analysis",
    "coding typing test",
    "typing improvement",
    "KairoKey",
  ],
  authors: [{ name: "mohitxcode", url: "https://mohitxcode.space" }],
  creator: "mohitxcode",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://kairokey.app",
    title: "KairoKey — Type with Intent",
    description:
      "Elite AI-adaptive typing improvement. Every keystroke, diagnosed.",
    siteName: "KairoKey",
  },
  twitter: {
    card: "summary_large_image",
    title: "KairoKey — Type with Intent",
    description:
      "Elite AI-adaptive typing improvement. Every keystroke, diagnosed.",
  },
  robots: {
    index: true,
    follow: true,
  },
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9f7f4" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1714" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Google Fonts — loaded via <link> to avoid Tailwind v4 CSS pipeline conflicts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Instrument+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&family=JetBrains+Mono:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=Fira+Code:wght@300;400;500;600;700&family=Source+Code+Pro:ital,wght@0,300;0,400;0,500;0,600;1,400&family=Roboto+Mono:ital,wght@0,300;0,400;0,500;0,600;1,400&family=Inter:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange={false}
        >
          {children}
          <OfflineBanner />
          <ServiceWorkerRegistrar />
        </ThemeProvider>
      </body>
    </html>
  );
}
