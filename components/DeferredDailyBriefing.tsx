'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

function BriefingPlaceholder() {
  return <div className="min-h-[208px] sm:min-h-[192px]" aria-hidden="true" />;
}

const DailyBriefing = dynamic(() => import('./DailyBriefing'), { loading: BriefingPlaceholder });

export default function DeferredDailyBriefing() {
  const placeholder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const target = placeholder.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setReady(true);
    }, { rootMargin: '250px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return ready ? <DailyBriefing /> : <div ref={placeholder}><BriefingPlaceholder /></div>;
}
