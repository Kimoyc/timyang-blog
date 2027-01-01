// src/components/MobileBackButton.tsx
"use client";

import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';

export default function MobileBackButton() {
  const router = useRouter();

  return (
    <button
      onClick={() => router.back()}
      type="button"
      className="grid size-10 shrink-0 place-items-center rounded-full border border-white/50 bg-white/75 text-slate-700 shadow-md backdrop-blur-md transition-colors hover:bg-indigo-100 dark:border-white/10 dark:bg-slate-800/85 dark:text-slate-200 dark:hover:bg-slate-700 md:hidden"
      aria-label="返回上一页"
      title="返回上一页"
    >
      <ChevronLeft size={24} />
    </button>
  );
}
