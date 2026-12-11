import type { Metadata, Viewport } from "next";
import {
  DM_Sans,
  Fraunces,
  Inter,
  JetBrains_Mono,
  Lora,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Source_Sans_3,
  Space_Grotesk,
} from "next/font/google";
import { Toaster } from "sonner";
import { TrekMapsProvider } from "@/components/google-maps-provider";
import { PwaRegister } from "@/components/pwa-register";
import { ThemeProvider } from "@/components/theme-provider";
import { TrekProvider } from "@/lib/store";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Trek — Personal Travel Planner",
  description:
    "Editorial travel planner for flights, stays, places, maps, weather, and offline travel toolkits.",
  appleWebApp: {
    capable: true,
    title: "Trek",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/icons/icon-192.svg",
    apple: "/icons/icon-192.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF9F6",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('trek-theme');
    var valid = ['polarsteps-classic','alpine-pine','amalfi-coast','desert-terracotta','midnight-atlas'];
    var t = valid.indexOf(saved) !== -1 ? saved : 'polarsteps-classic';
    document.documentElement.setAttribute('data-theme', t);
    var savedFont = localStorage.getItem('trek-font-pack');
    var validFonts = ['editorial-serif','classic-magazine','modern-geometric','warm-humanist'];
    var f = validFonts.indexOf(savedFont) !== -1 ? savedFont : 'editorial-serif';
    document.documentElement.setAttribute('data-font-pack', f);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'polarsteps-classic');
    document.documentElement.setAttribute('data-font-pack', 'editorial-serif');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="polarsteps-classic"
      data-font-pack="editorial-serif"
      suppressHydrationWarning
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} ${playfair.variable} ${inter.variable} ${spaceGrotesk.variable} ${dmSans.variable} ${lora.variable} ${sourceSans.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[var(--trek-bg)] text-[var(--trek-text)] font-sans antialiased">
        <ThemeProvider>
          <TrekMapsProvider>
            <TrekProvider>
              <PwaRegister />
              {children}
              <Toaster
                position="bottom-right"
                toastOptions={{
                  style: {
                    background: "var(--trek-surface)",
                    color: "var(--trek-text)",
                    border: "1px solid var(--trek-border)",
                  },
                }}
              />
            </TrekProvider>
          </TrekMapsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
