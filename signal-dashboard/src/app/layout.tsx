import type { Metadata } from "next";
import { DM_Serif_Display, JetBrains_Mono, Outfit } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const dmSerif = DM_Serif_Display({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-serif",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "SIGNAL",
  description: "PocketFM Content Retention Dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${dmSerif.variable} ${jetbrains.variable} ${outfit.variable}`}>
      <body className="bg-[#060810] text-[#EDF0FF] font-sans min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
