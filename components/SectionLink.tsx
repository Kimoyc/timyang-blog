'use client';

import type { MouseEvent, ReactNode } from 'react';

function scrollToHash(href: string, option: { focusTarget?: boolean } = {}) {
  const target = document.getElementById(href.slice(1));
  const scrollport = document.getElementById('site-scrollport');
  if (!target) return false;

  if (option.focusTarget) target.focus({ preventScroll: true });

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior: ScrollBehavior = option.focusTarget || reducedMotion ? 'instant' : 'smooth';
  if (scrollport) {
    const top = target.getBoundingClientRect().top - scrollport.getBoundingClientRect().top + scrollport.scrollTop;
    scrollport.scrollTo({ top, behavior });
  } else {
    target.scrollIntoView({ behavior, block: 'start' });
  }
  return true;
}

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function SectionLink({ href, className, children }: { href: `#${string}`; className?: string; children: ReactNode }) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainLeftClick(event)) return;
    if (!scrollToHash(href)) return;
    event.preventDefault();
    // Keep Next.js's history state while updating the hash, so back navigation
    // still restores the route instead of landing on a state-less history entry.
    history.replaceState(history.state, '', href);
  };

  return <a href={href} className={className} onClick={handleClick}>{children}</a>;
}

export function SkipLink({ href, className, children }: { href: `#${string}`; className?: string; children: ReactNode }) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainLeftClick(event)) return;
    if (!scrollToHash(href, { focusTarget: true })) return;
    event.preventDefault();
  };

  return <a href={href} className={className} onClick={handleClick}>{children}</a>;
}
