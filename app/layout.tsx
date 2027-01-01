import 'katex/dist/katex.min.css';
import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Serif_SC } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "../components/ThemeProvider";
import { MusicProvider } from "../components/MusicProvider";
import FloatingPlayer from "../components/FloatingPlayer";
import { siteConfig } from "../siteConfig";
import AmbientEffects from '../components/AmbientEffects';
import BackgroundSlider from "../components/BackgroundSlider";
import BigFishPet from '../components/BigFishPet';
import petSelection from '../data/petSelection.json';

import Navbar from '../components/Navbar';
import MobileBackButton from '../components/MobileBackButton';

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const notoSerif = Noto_Serif_SC({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  variable: "--font-serif",
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: siteConfig.title,
  description: siteConfig.bio,
  appleWebApp: { capable: true, title: siteConfig.title },
  icons: {
    icon: siteConfig.faviconUrl,
    apple: '/pwa/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className={`${geistSans.variable} ${geistMono.variable} ${notoSerif.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="w-full overflow-x-hidden min-h-full flex flex-col relative transition-colors duration-1000 bg-slate-50 dark:bg-slate-950 font-serif">
        <ThemeProvider>

          <MusicProvider>
            <div className="flex flex-1 flex-col">
              <div className="fixed inset-0 z-[-1] pointer-events-none overflow-hidden">
                {!siteConfig.useGradient && <BackgroundSlider />}
                <div className="absolute inset-0 bg-gradient-to-br from-[#fef5f7]/35 via-white/25 to-[#e2f0f9]/35 dark:from-[#162d42]/55 dark:via-[#101826]/50 dark:to-[#431524]/45"
                  style={siteConfig.useGradient ? {
                    backgroundImage: `linear-gradient(145deg, ${siteConfig.themeColors.join(', ')})`,
                    backgroundBlendMode: 'soft-light',
                  } : undefined}
                />
              </div>

              <AmbientEffects />

              <div className="relative z-10 flex-1 flex flex-col">
                <a href="#main-content" className="fixed left-4 top-4 z-[80] -translate-y-24 rounded-lg bg-indigo-700 px-4 py-2 text-white focus:translate-y-0">跳到主要内容</a>
                <Navbar />
                <div id="main-content" tabIndex={-1} className="flex flex-1 flex-col outline-none">
                  {children}
                </div>
              </div>

              <div className="hidden md:block">
                <FloatingPlayer />
              </div>

              <div className="md:hidden block">
                <MobileBackButton />
              </div>

            </div>
          </MusicProvider>

          {petSelection.activePet === 'big-fish' && <BigFishPet preferences={petSelection} />}

        </ThemeProvider>
      </body>
    </html>
  );
}
