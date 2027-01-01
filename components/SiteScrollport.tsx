'use client';

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

export default function SiteScrollport({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const scrollport = useRef<HTMLDivElement>(null);
  const currentPath = useRef(pathname);
  const isBackOrForward = useRef(false);
  const scrollPositions = useRef(new Map<string, number>());

  useEffect(() => {
    function onHistoryNavigation() {
      isBackOrForward.current = location.pathname !== currentPath.current;
    }
    window.addEventListener('popstate', onHistoryNavigation);
    return () => window.removeEventListener('popstate', onHistoryNavigation);
  }, []);

  useLayoutEffect(() => {
    const element = scrollport.current;
    if (!element) return;
    let cancelled = false;
    const restore = () => {
      if (cancelled) return;
      currentPath.current = pathname;
      const hash = location.hash;
      const target = hash && document.getElementById(hash.slice(1));
      if (target && element.contains(target)) {
        target.scrollIntoView({ behavior: 'instant' });
      } else {
        const top = isBackOrForward.current ? scrollPositions.current.get(pathname) ?? 0 : 0;
        element.scrollTo({ top, behavior: 'instant' });
      }
      isBackOrForward.current = false;
    };
    // The router may commit a history traversal before our popstate listener runs.
    // Deferring one microtask lets the traversal flag settle before we reset scroll.
    if (isBackOrForward.current) restore();
    else queueMicrotask(restore);
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return (
    <div id="site-scrollport" ref={scrollport} tabIndex={0} role="region" aria-label="页面内容"
      className="relative z-10 min-h-0 flex-1 overflow-x-hidden overflow-y-auto focus-visible:-outline-offset-2"
      onScroll={event => scrollPositions.current.set(currentPath.current, event.currentTarget.scrollTop)}>
      {children}
    </div>
  );
}
