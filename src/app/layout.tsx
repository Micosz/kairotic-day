import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans_Thai, Mali } from "next/font/google";

import { translations } from "@/i18n/translations";

import "./globals.css";
import "./notebook.css";
import "./today.css";

const defaultMessages = translations.en;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const plexThai = IBM_Plex_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// The handwriting on the news envelopes, loaded only when a page shows it.
const mali = Mali({ variable: "--font-hand", subsets: ["thai", "latin"], weight: "600", display: "swap", preload: false });

export const metadata: Metadata = {
  title: {
    default: `${defaultMessages.app.name} — ${defaultMessages.app.tagline}`,
    template: `%s · ${defaultMessages.app.name}`,
  },
  description: defaultMessages.app.productDescription,
  applicationName: defaultMessages.app.name,
  creator: defaultMessages.app.name,
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false },
  appleWebApp: {
    capable: true,
    title: defaultMessages.app.name,
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/taskflow-icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/taskflow-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/taskflow-apple.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  colorScheme: "light dark",
  themeColor: "#faf7f0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${plexThai.variable} ${mali.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
