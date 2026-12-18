import type { Metadata, Viewport } from "next";
import { Anek_Devanagari } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// One type family that draws both English and Hindi letters.
const anek = Anek_Devanagari({ subsets: ["latin", "devanagari"], axes: ["wdth"], display: "swap", variable: "--font-anek" });

export const metadata: Metadata = {
  title: { default: "AskWhy: find out why people do what they do", template: "%s | AskWhy" },
  description:
    "AskWhy interviews people for you over chat, asks why when an answer is vague, and shows the common reasons with the exact words people used.",
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={anek.variable}>
      <body>{children}</body>
    </html>
  );
}
