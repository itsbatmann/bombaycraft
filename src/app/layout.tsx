import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Instrument_Serif, JetBrains_Mono, The_Nautigal } from "next/font/google";
import { Header } from "@/components/Header";
import { Motion } from "@/components/Motion";
import { Preloader } from "@/components/Preloader";
import "./globals.css";

/* The site is set in two faces, Instrument Sans and Instrument Serif. The Nautigal stays for the intro reel only. All open (Google Fonts). */
const nautigal = The_Nautigal({
  variable: "--font-nautigal",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const sans = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* The intro reel's two voices: a tight display serif and a typewriter mono. */
const serif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "626 | Films, and the websites they play in",
  description:
    "626 is a studio that writes, shoots and finishes films, then builds the real-time websites, web apps and CRMs they play in. One team, camera to code.",
};

export const viewport: Viewport = { themeColor: "#efe9dd" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nautigal.variable} ${sans.variable} ${serif.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Preloader />
        <a href="#main" className="skip">
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Motion />
      </body>
    </html>
  );
}
