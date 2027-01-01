import 'katex/dist/katex.min.css';
import type { Metadata, Viewport } from "next";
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

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: '#101826',
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('blog-theme');
    var dark = saved !== 'light';
    var root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.colorScheme = dark ? 'dark' : 'light';
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', dark ? '#101826' : '#f7fafd');
    var metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) metaScheme.setAttribute('content', dark ? 'dark' : 'light');
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className={`${geistSans.variable} ${geistMono.variable} ${notoSerif.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="w-full overflow-x-hidden min-h-full flex flex-col relative transition-colors duration-700 bg-[#f7fafd] dark:bg-[#101826] font-serif">
        <ThemeProvider>

          <MusicProvider>
            <div className="flex flex-1 flex-col">
              <div className="fixed inset-0 z-[-1] pointer-events-none overflow-hidden">
                {!siteConfig.useGradient && <BackgroundSlider />}
                <div className="absolute inset-0 bg-gradient-to-br from-[#fef5f7]/35 via-white/30 to-[#e2f0f9]/35 dark:from-[#0e1a29]/75 dark:via-[#101826]/70 dark:to-[#2b1020]/65 transition-colors duration-700"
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
