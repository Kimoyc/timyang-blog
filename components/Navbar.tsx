"use client";

import Link from 'next/link';
import { useState, useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, PanInfo } from 'framer-motion';
import { Ellipsis } from 'lucide-react';
import { siteConfig } from '../siteConfig';
import MobileBackButton from './MobileBackButton';

export default function Navbar({ children, dock }: { children: ReactNode; dock: ReactNode }) {
  const [showNav, setShowNav] = useState(true);
  const lastScrollY = useRef(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  // --- 🌟 物理引擎：菜单转动逻辑 ---
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const rawRotation = useMotionValue(0);
  const smoothRotation = useSpring(rawRotation, { stiffness: 200, damping: 25 });
  const inverseRotation = useTransform(smoothRotation, (r) => -r);

  const handlePan = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!wheelRef.current) return;
    const rect = wheelRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const currX = info.point.x;
    const currY = info.point.y;
    const prevX = currX - info.delta.x;
    const prevY = currY - info.delta.y;
    const prevAngle = Math.atan2(prevY - centerY, prevX - centerX);
    const currAngle = Math.atan2(currY - centerY, currX - centerX);
    let deltaAngle = (currAngle - prevAngle) * (180 / Math.PI);
    if (deltaAngle > 180) deltaAngle -= 360;
    if (deltaAngle < -180) deltaAngle += 360;
    rawRotation.set(rawRotation.get() + deltaAngle);
  };

  useEffect(() => {
    if (isMobileMenuOpen) rawRotation.set(0);
  }, [isMobileMenuOpen, rawRotation]);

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

  const navLinks = [
    { name: '首页', href: '/' },
    { name: '动态', href: '/comments' },
    { name: '说说', href: '/moments' },
    { name: '文章', href: '/articles' },
    { name: '项目', href: '/projects' },
    { name: '音乐', href: '/music' },
    { name: '关于', href: '/about' },
  ];

  const route = pathname.startsWith('/posts/') ? '/articles' : pathname.replace(/\/$/, '') || '/';
  const inMusicHall = route === '/music' || route.startsWith('/music/');
  const activeIndex = navLinks.findIndex(link => link.href === route);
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
            {/* PC端依然使用全量的 navLinks */}
            {navLinks.map((link) => {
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

      <footer aria-label="底部工具栏" className={`relative z-50 h-[var(--site-dock-height)] shrink-0 border-t border-white/35 bg-white/85 px-2.5 pb-[env(safe-area-inset-bottom)] dark:border-white/10 dark:bg-slate-950/90 sm:px-4 ${inMusicHall ? 'md:hidden' : ''}`}>
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-1.5 md:justify-center">
          <MobileBackButton />
          {dock}
          <button
            type="button"
            ref={menuTrigger}
            aria-label="打开导航菜单"
            aria-expanded={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen(true)}
            className="grid size-10 shrink-0 place-items-center rounded-full border border-white/50 bg-white/70 text-slate-700 transition-colors hover:bg-indigo-100 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 md:hidden"
          >
            <Ellipsis size={24} aria-hidden="true" />
          </button>
        </div>
      </footer>

      <div className="md:hidden" onKeyDown={event => {
        if (event.key === 'Escape') setIsMobileMenuOpen(false);
      }}>
        {/* 2. 居中展开的巨型全圆转轴 */}
        <AnimatePresence onExitComplete={() => menuTrigger.current?.focus({ preventScroll: true })}>
          {isMobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[65]"
              />

              <motion.div
                initial={{ scale: 0.5, opacity: 0, rotate: -90 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ scale: 0.5, opacity: 0, rotate: 90 }}
                transition={{ type: 'spring', damping: 20, stiffness: 150 }}
                className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] z-[70] pointer-events-none"
              >
                <motion.div
                  ref={wheelRef}
                  role="dialog"
                  aria-label="主导航"
                  aria-modal="true"
                  onKeyDown={event => {
                    if (event.key !== 'Tab') return;
                    const controls = event.currentTarget.querySelectorAll<HTMLElement>('button, a');
                    const first = controls[0];
                    const last = controls[controls.length - 1];
                    if (event.target === (event.shiftKey ? first : last)) {
                      event.preventDefault();
                      (event.shiftKey ? last : first).focus();
                    }
                  }}
                  style={{ rotate: smoothRotation }}
                  onPan={handlePan}
                  className="w-full h-full rounded-full border border-white/30 dark:border-slate-500/50 bg-white/40 dark:bg-slate-800/50 backdrop-blur-3xl shadow-[0_0_50px_rgba(0,0,0,0.3)] pointer-events-auto relative cursor-grab active:cursor-grabbing"
                >
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-700 border-4 border-slate-300 dark:border-slate-500 flex items-center justify-center shadow-inner z-10">
                    <button autoFocus aria-label="关闭导航菜单" onClick={() => setIsMobileMenuOpen(false)} className="w-12 h-12 rounded-full bg-indigo-500 flex items-center justify-center text-white font-black shadow-lg hover:bg-red-500 hover:rotate-90 transition-all duration-300 active:scale-95">
                      ✕
                    </button>
                  </div>

                  {navLinks.map((link, index) => {
                    const isActive = route === link.href;
                    // 🌟 角度计算也会基于过滤后的长度，保证图标自动均匀排布！
                    const angle = index * (360 / navLinks.length);

                    return (
                      <div
                        key={link.href}
                        className="absolute top-1/2 left-1/2 w-14 h-14 -ml-7 -mt-7 flex items-center justify-center"
                        style={{
                          transform: `rotate(${angle}deg) translateY(-115px) rotate(${-angle}deg)`
                        }}
                      >
                        <motion.div style={{ rotate: inverseRotation }} className="w-full h-full">
                          <Link
                            href={link.href}
                            aria-current={isActive ? "page" : undefined}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={`flex items-center justify-center w-full h-full rounded-full transition-all duration-300 ${
                              isActive 
                                ? 'bg-gradient-to-br from-indigo-400 to-purple-400 text-white shadow-[0_0_15px_rgba(75,152,203,0.65)] scale-110' 
                                : 'bg-white/90 dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-md hover:scale-110 border border-white/50 dark:border-slate-600'
                            }`}
                          >
                            <span className="text-[11px] font-black">{link.name}</span>
                          </Link>
                        </motion.div>
                      </div>
                    );
                  })}
                </motion.div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
