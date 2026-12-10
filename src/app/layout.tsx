import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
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
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'polarsteps-classic');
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
      suppressHydrationWarning
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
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
