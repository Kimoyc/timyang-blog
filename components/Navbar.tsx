"use client";

import Link from 'next/link';
import { useState, useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Ellipsis,
  X,
  Home,
  MessageCircle,
  Sparkles,
  BookOpen,
  FolderGit2,
  Music,
  User,
} from 'lucide-react';
import { siteConfig } from '../siteConfig';
import MobileBackButton from './MobileBackButton';

const NAV_LINKS = [
  { name: '首页', href: '/', icon: Home },
  { name: '留言墙', href: '/comments', icon: MessageCircle },
  { name: '说说', href: '/moments', icon: Sparkles },
  { name: '文章', href: '/articles', icon: BookOpen },
  { name: '项目', href: '/projects', icon: FolderGit2 },
  { name: '音乐', href: '/music', icon: Music },
  { name: '关于', href: '/about', icon: User },
];

export default function Navbar({ children, dock }: { children: ReactNode; dock: ReactNode }) {
  const [showNav, setShowNav] = useState(true);
  const lastScrollY = useRef(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const menuTrigger = useRef<HTMLButtonElement>(null);

  // 路由切换时自动收起移动端菜单
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // 控制 PC 端导航栏
  useEffect(() => {
    const scrollport = document.getElementById('site-scrollport');
    if (!scrollport) return;
    const handleScroll = () => {
      const currentScrollY = scrollport.scrollTop;
      if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
        setShowNav(false);
      } else {
        setShowNav(true);
      }
      lastScrollY.current = currentScrollY;
    };
    scrollport.addEventListener('scroll', handleScroll, { passive: true });
    return () => scrollport.removeEventListener('scroll', handleScroll);
  }, []);

  const route = pathname.startsWith('/posts/') ? '/articles' : pathname.replace(/\/$/, '') || '/';
  const inMusicHall = route === '/music' || route.startsWith('/music/');
  const activeIndex = NAV_LINKS.findIndex(link => link.href === route);
  const brand = (
    <>
      {siteConfig.navTitle || siteConfig.authorName}
      <span className="mx-1 text-indigo-500">{siteConfig.navSuffix || 'の'}</span>
      {siteConfig.navAfter || '小站'}
    </>
  );

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 flex h-11 items-center border-b border-white/25 bg-white/55 px-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75 md:hidden">
        <Link href="/" className="inline-flex h-full items-center text-base font-black tracking-tight text-slate-900 dark:text-white">
          {brand}
        </Link>
      </header>

      {/* PC端导航栏 */}
      <header className={`hidden md:block has-[:focus-visible]:translate-y-0 w-full fixed top-0 left-0 right-0 z-50 transition-all duration-500 border-b ${showNav ? 'translate-y-0' : '-translate-y-full'} bg-white/40 dark:bg-slate-900/50 backdrop-blur-xl border-white/20 dark:border-white/5 shadow-sm`}>
        <div className="w-[90%] max-w-6xl mx-auto h-16 flex items-center justify-between px-4 sm:px-[30px] box-border">
          <Link href="/" className="text-xl font-black text-slate-800 dark:text-white tracking-tighter hover:text-indigo-600 dark:hover:text-indigo-400 transition-all duration-300">
            {brand}
          </Link>
          <nav aria-label="主导航" className="relative grid grid-cols-7 w-[26.25rem] text-center text-sm font-bold">
            {NAV_LINKS.map((link) => {
              const isActive = route === link.href;
              return (
                <Link key={link.href} href={link.href} aria-current={isActive ? "page" : undefined} className={`relative py-2 transition-colors ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-700 dark:text-slate-200 hover:text-indigo-600'}`}>
                  {link.name}
                </Link>
              );
            })}
            <span aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 grid w-1/7 place-items-center transition-[transform,opacity] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{ transform: `translate3d(${Math.max(0, activeIndex) * 100}%,0,0)`, opacity: activeIndex < 0 ? 0 : 1 }}>
              <span className="size-1.5 rounded-full bg-indigo-600 dark:bg-indigo-300" />
            </span>
          </nav>
        </div>
      </header>

      {children}

      <footer aria-label="底部工具栏" className={`relative z-[66] h-[var(--site-dock-height)] shrink-0 px-3 pb-[env(safe-area-inset-bottom)] sm:px-4 ${inMusicHall ? 'md:hidden' : ''}`}>
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-1.5 md:justify-center">
          <MobileBackButton />
          {dock}
          <button
            type="button"
            ref={menuTrigger}
            aria-label={isMobileMenuOpen ? "关闭导航菜单" : "打开导航菜单"}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-popup"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className={`grid size-10 shrink-0 touch-manipulation place-items-center rounded-full border shadow-md backdrop-blur-md transition-all duration-300 active:scale-90 md:hidden ${
              isMobileMenuOpen
                ? 'border-white/60 bg-gradient-to-br from-indigo-400 to-purple-400 text-white shadow-indigo-500/30'
                : 'border-white/50 bg-white/75 text-slate-700 hover:bg-indigo-100 dark:border-white/10 dark:bg-slate-800/85 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <motion.span
              animate={{ rotate: isMobileMenuOpen ? 90 : 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 24 }}
              className="grid place-items-center"
            >
              {isMobileMenuOpen ? (
                <X size={20} aria-hidden="true" />
              ) : (
                <Ellipsis size={22} aria-hidden="true" />
              )}
            </motion.span>
          </button>
        </div>
      </footer>

      {/* 移动端右下角三点向上展开的可选择列表 */}
      <div
        className="md:hidden"
        onKeyDown={event => {
          if (event.key === 'Escape') {
            setIsMobileMenuOpen(false);
            menuTrigger.current?.focus({ preventScroll: true });
          }
        }}
      >
        <AnimatePresence>
          {isMobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 z-[65] bg-slate-900/20 backdrop-blur-[2px]"
              />

              <motion.nav
                id="mobile-nav-popup"
                role="menu"
                aria-label="主导航"
                initial={{ opacity: 0, scale: 0.86, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.88, y: 10 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className="fixed right-3 bottom-[calc(var(--site-dock-height)+0.5rem+env(safe-area-inset-bottom))] z-[70] w-44 origin-bottom-right overflow-hidden rounded-2xl border border-white/60 bg-white/85 p-1.5 shadow-2xl shadow-slate-900/15 backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/90 dark:shadow-black/40 sm:right-4"
              >
                <div className="flex flex-col gap-0.5">
                  {NAV_LINKS.map((link, index) => {
                    const isActive = route === link.href;
                    const Icon = link.icon;

                    return (
                      <motion.div
                        key={link.href}
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          delay: index * 0.025,
                          duration: 0.2,
                          ease: 'easeOut',
                        }}
                      >
                        <Link
                          href={link.href}
                          role="menuitem"
                          aria-current={isActive ? 'page' : undefined}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-all active:scale-[0.98] ${
                            isActive
                              ? 'bg-gradient-to-r from-indigo-400 to-purple-400 text-white shadow-sm shadow-indigo-500/25'
                              : 'text-slate-700 hover:bg-indigo-500/10 dark:text-slate-200 dark:hover:bg-white/10'
                          }`}
                        >
                          <Icon size={16} strokeWidth={2} aria-hidden="true" className="shrink-0 opacity-90" />
                          <span>{link.name}</span>
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.nav>
            </>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
