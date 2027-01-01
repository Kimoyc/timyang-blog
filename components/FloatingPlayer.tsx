'use client';

import { Disc3, ListMusic, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMusic } from './MusicProvider';

const actionClass = 'grid size-9 shrink-0 place-items-center rounded-full text-slate-700 transition-colors hover:bg-indigo-100 dark:text-slate-200 dark:hover:bg-slate-700 sm:size-10';

function formatTime(seconds: number) {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return [Math.floor(total / 60), total % 60].map(part => String(part).padStart(2, '0')).join(':');
}

export default function FloatingPlayer() {
  const pathname = usePathname();
  const {
    currentSong, currentLyric, isPlaying, togglePlay, prevSong, nextSong, isLoading,
    progress, currentTime, duration, handleSeek,
  } = useMusic();
  if (pathname === '/music' || pathname.startsWith('/music/')) return null;

  return (
      <aside aria-label="悬浮音乐播放器"
        className="relative flex min-h-12 min-w-0 flex-1 items-center gap-0.5 rounded-full border border-white/60 bg-white/85 p-1 text-slate-900 shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-slate-900/85 dark:text-white sm:gap-2 md:min-h-13 md:max-w-xl"
      >
        <Link href="/music" prefetch={false} className="flex min-w-0 flex-1 items-center gap-2 rounded-full sm:gap-3">
          <div aria-hidden="true" className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-slate-900 text-white ring-1 ring-slate-500/40 sm:size-10">
            {currentSong?.cover ? (
              // The existing music provider supplies the current track artwork.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={currentSong.cover} alt="" className="size-7 rounded-full object-cover sm:size-8" />
            ) : <Disc3 size={20} />}
          </div>
          <div className="min-w-0 flex-1">
            <span className="block truncate text-xs font-bold leading-tight sm:text-sm text-slate-900 dark:text-white">
              {currentSong?.title || '音乐馆'}
            </span>
            <span className="block truncate text-[11px] leading-snug text-slate-600 dark:text-slate-300">
              {(isPlaying && currentLyric) || currentSong?.artist || (isLoading ? '正在载入…' : '打开歌单')}
            </span>
          </div>
        </Link>

        {currentSong && (
          <>
            <button type="button" aria-label="上一首" onClick={prevSong} className={actionClass + ' hidden md:grid'}>
              <SkipBack size={17} fill="currentColor" aria-hidden="true" />
            </button>
            <button type="button" aria-label={isPlaying ? '暂停' : '播放'} onClick={togglePlay}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-indigo-300 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-400/60 dark:text-indigo-200 dark:hover:bg-indigo-950 sm:size-10">
              {isPlaying ? <Pause size={15} fill="currentColor" aria-hidden="true" /> : <Play size={15} fill="currentColor" aria-hidden="true" />}
            </button>
            <button type="button" aria-label="下一首" onClick={nextSong} className={actionClass + ' hidden md:grid'}>
              <SkipForward size={17} fill="currentColor" aria-hidden="true" />
            </button>
          </>
        )}
        {currentSong ? (
          <details key={pathname} className="shrink-0">
            <summary aria-label="更多播放控制" className={actionClass + ' cursor-pointer list-none [&::-webkit-details-marker]:hidden'}>
              <ListMusic size={19} aria-hidden="true" />
            </summary>
            <div className="absolute inset-x-0 bottom-full mb-2 rounded-2xl border border-white/60 bg-white p-3 text-slate-900 shadow-xl dark:border-white/15 dark:bg-slate-900 dark:text-white">
              <div className="flex items-center gap-2 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                <span>{formatTime(currentTime)}</span>
                <input type="range" min={0} max={100} value={progress || 0} disabled={!(duration > 0)}
                  aria-label="播放进度" onChange={handleSeek} className="min-w-0 flex-1 cursor-pointer accent-indigo-600" />
                <span>{formatTime(duration)}</span>
              </div>
              <div className="mt-1 flex items-center gap-1">
                <button type="button" aria-label="上一首" onClick={prevSong} className={actionClass + ' md:hidden'}>
                  <SkipBack size={17} fill="currentColor" aria-hidden="true" />
                </button>
                <button type="button" aria-label="下一首" onClick={nextSong} className={actionClass + ' md:hidden'}>
                  <SkipForward size={17} fill="currentColor" aria-hidden="true" />
                </button>
                <Link href="/music" prefetch={false} className="ml-auto rounded-lg px-2 py-1.5 text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-200">
                  打开音乐馆歌单
                </Link>
              </div>
            </div>
          </details>
        ) : (
          <Link href="/music" prefetch={false} aria-label="打开音乐馆歌单" className={actionClass}>
            <ListMusic size={19} aria-hidden="true" />
          </Link>
        )}
      </aside>
  );
}
