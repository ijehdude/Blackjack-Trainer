import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import "./globals.css";

// The closest freely available match to Tw Cen MT.
const jost = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });

export const metadata: Metadata = {
  title: "Blackjack Strategy Trainer",
  description: "Play blackjack and learn the right play for every hand, with card counting practice.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1a120e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jost.variable}>
      <body>{children}</body>
    </html>
  );
}
