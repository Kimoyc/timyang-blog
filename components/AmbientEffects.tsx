'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const BackgroundEffects = dynamic(() => import('./BackgroundEffects'), { ssr: false });

export default function AmbientEffects() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)');
    let idle: number | undefined;

    function update() {
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (preference.matches && !document.hidden) {
        idle = window.requestIdleCallback(() => setEnabled(true), { timeout: 1500 });
      } else {
        setEnabled(false);
      }
    }

    if (typeof window.requestIdleCallback !== 'function') return;
    update();
    preference.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      if (idle !== undefined) window.cancelIdleCallback(idle);
      preference.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return enabled ? <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0"><BackgroundEffects /></div> : null;
}
