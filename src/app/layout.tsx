import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "點心疊疊樂 3D · Dim Sum Stack 3D",
  description:
    "一撳即玩嘅 3D 蒸籠疊高遊戲：十款香港點心、三個模式、由茶樓疊上維港夜空。Built with Next.js and Three.js.",
  applicationName: "Dim Sum Stack 3D",
  authors: [{ name: "Jacky", url: "https://github.com/jackyson123" }],
  keywords: [
    "dim sum",
    "點心",
    "香港",
    "stack game",
    "Three.js",
    "Next.js",
    "arcade",
    "茶樓",
  ],
  openGraph: {
    title: "點心疊疊樂 3D · Dim Sum Stack 3D",
    description: "一籠一籠疊上去，疊穿茶樓屋頂，直上維港夜空。",
    type: "website",
  },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#100804",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-HK">
      <body>{children}</body>
    </html>
  );
}
