"use client";
import { useEffect, useState } from 'react';
import { useMusic } from './MusicProvider';
import Link from 'next/link';

const formatTime = (time: number) => {
  if (!time || isNaN(time)) return "00:00";
  const m = Math.floor(time / 60).toString().padStart(2, '0');
  const s = Math.floor(time % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

export default function CloudPlayer() {
  const { playlist, currentSong, isPlaying, progress, currentTime, duration, currentLyric, isLoading, togglePlay, nextSong, prevSong, handleSeek } = useMusic();
  const [displayedLyric, setDisplayedLyric] = useState("");

  useEffect(() => {
    let i = 0;
    setDisplayedLyric("");
    const target = currentLyric || "";
    if (!target) return;

    const typingInterval = setInterval(() => {
      if (i <= target.length) {
        setDisplayedLyric(target.slice(0, i));
        i++;
      } else {
        clearInterval(typingInterval);
      }
    }, 50);

    return () => clearInterval(typingInterval);
  }, [currentLyric]);

  if (isLoading) {
    return (
      <div className="h-full w-full rounded-3xl bg-white/40 dark:bg-slate-800/50 backdrop-blur-md border border-white/40 dark:border-white/10 shadow-xl p-3 sm:p-6 flex items-center justify-center gap-2 sm:flex-col sm:gap-0 transition-colors duration-700">
        <div className="border-2 sm:border-4 border-indigo-500 border-t-transparent rounded-full animate-spin size-5 sm:size-10 sm:mb-4"></div>
        <span className="text-slate-800 dark:text-white font-bold tracking-widest animate-pulse text-sm">CONNECTING...</span>
      </div>
    );
  }

  if (playlist.length === 0 || !currentSong) {
    return (
      <div className="h-full w-full rounded-3xl bg-white/40 dark:bg-slate-800/50 backdrop-blur-md border border-white/40 dark:border-white/10 shadow-xl p-3 sm:p-6 flex flex-col items-center justify-center transition-all duration-700">
        <div className="hidden sm:flex w-16 h-16 mb-4 rounded-full bg-slate-200 dark:bg-slate-700 items-center justify-center shadow-inner opacity-50">
          <svg className="w-8 h-8 text-slate-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
        </div>
        <span className="text-slate-500 dark:text-slate-400 font-bold tracking-widest text-xs uppercase">No Music Available</span>
        <span className="text-[10px] text-slate-400 mt-1">请检查播放列表或网络连接</span>
      </div>
    );
  }

  // 🌟 拦截事件防冒泡的专属函数
  const safeTogglePlay = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    togglePlay();
  };

  const safePrevSong = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    prevSong();
  };

  const safeNextSong = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    nextSong();
  };

  const safeHandleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    handleSeek(e);
  };

  return (
    <>
      <style>{`
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 12px; height: 12px; border-radius: 50%; background: linear-gradient(135deg, #4b98cb, #e888a3); cursor: pointer; transition: transform 0.1s; }
        input[type=range]::-webkit-slider-thumb:hover { transform: scale(1.3); }
        @keyframes safeWave { 0%, 100% { height: 4px; } 50% { height: 28px; } }
        .safe-wave { animation: safeWave 1s ease-in-out infinite; transform-origin: bottom; will-change: height; }
      `}</style>

      <div
        className="h-full w-full rounded-3xl bg-white/40 dark:bg-slate-800/50 backdrop-blur-md border border-white/40 dark:border-white/10 shadow-xl p-3 sm:p-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 sm:flex sm:flex-col sm:items-stretch sm:gap-0 sm:justify-between transition-all duration-700 hover:scale-[1.02] relative group overflow-hidden cursor-pointer"
      >
        <Link href="/music" aria-label="打开音乐馆" className="absolute inset-0 z-20 rounded-3xl focus-visible:-outline-offset-4" />
        <div className={`absolute -top-20 -right-20 w-48 h-48 bg-purple-300/25 blur-[50px] rounded-full transition-opacity duration-1000 ${isPlaying ? 'opacity-100' : 'opacity-30'}`}></div>
        <div className={`absolute -bottom-20 -left-20 w-44 h-44 bg-indigo-400/25 blur-[50px] rounded-full transition-opacity duration-1000 ${isPlaying ? 'opacity-100' : 'opacity-30'}`}></div>

        <div className="flex min-w-0 items-center gap-2 sm:gap-5 relative z-10 sm:mb-6 sm:mt-2">
          <div
            className="size-9 sm:size-20 rounded-full border-2 border-white/50 shadow-lg flex-shrink-0 overflow-hidden relative animate-[spin_6s_linear_infinite]"
            style={{
              animationPlayState: isPlaying ? 'running' : 'paused',
              willChange: 'transform'
            }}
          >
            <img src={currentSong.cover} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            <div className="absolute inset-0 bg-black/10"></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-2 sm:size-5 bg-white/80 backdrop-blur-sm rounded-full border border-gray-300 shadow-inner"></div>
          </div>

          <div className="flex-col overflow-hidden w-full">
            <div className="hidden sm:flex items-center justify-between mb-1">
              <span className="max-w-full truncate text-[10px] font-black text-indigo-500 dark:text-indigo-400 tracking-wide uppercase bg-white/50 dark:bg-slate-900/50 px-2 py-0.5 rounded-sm shadow-sm transition-colors duration-700">music so good，even a devil may cry</span>
            </div>
            <h3 className="text-sm sm:text-xl font-bold text-slate-900 dark:text-white truncate drop-shadow-sm transition-colors duration-700">{currentSong.title}</h3>
            <p className="text-[11px] sm:text-sm text-slate-700 dark:text-slate-300 font-medium truncate drop-shadow-sm transition-colors duration-700">{currentSong.artist}</p>
          </div>
        </div>

        <div className="hidden sm:block relative z-10 mb-2 h-6 overflow-hidden">
           <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 truncate">{displayedLyric}</p>
        </div>

        {/* 🌟 核心拦截：把进度条的点击也拦住 */}
        <div
           className="relative z-30 col-span-2 col-start-1 row-start-2 flex items-center gap-2 text-[10px] sm:gap-3 sm:text-xs text-slate-600 dark:text-slate-300 font-bold sm:mt-auto sm:mb-3 transition-colors duration-700"
           onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
           onPointerDown={(e) => { e.stopPropagation(); }}
        >
          <span className="w-8 sm:w-10 text-right">{formatTime(currentTime)}</span>
          <input
            aria-label="播放进度" type="range" min="0" max="100"
            value={progress}
            onChange={safeHandleSeek}
            className="min-w-0 flex-1 h-1.5 bg-white/40 dark:bg-slate-700/50 rounded-full appearance-none outline-none cursor-pointer shadow-inner"
            style={{ background: `linear-gradient(to right, #4b98cb 0%, #e888a3 ${progress}%, rgba(148,163,184,0.35) ${progress}%)` }}
          />
          <span className="w-8 sm:w-10">{formatTime(duration)}</span>
        </div>

        {/* 🌟 核心拦截：整个按钮区域都拦住点击/指针事件，防止移动端误触到底层 Link 跳转 */}
        <div
          className="relative z-30 col-start-2 row-start-1 flex items-center justify-center gap-0.5 sm:gap-6"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
          onPointerDown={(e) => { e.stopPropagation(); }}
        >
          <button
            type="button"
            aria-label="上一首"
            disabled={playlist.length <= 1}
            onClick={safePrevSong}
            className="grid size-10 place-items-center touch-manipulation sm:size-auto text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 active:scale-90 transition-all drop-shadow-sm disabled:opacity-40"
          >
             <svg className="size-4 sm:size-6" fill="currentColor" viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
          </button>

          <button
            type="button"
            aria-label={isPlaying ? "暂停" : "播放"}
            onClick={safeTogglePlay}
            className="size-10 sm:size-12 touch-manipulation bg-gradient-to-br from-indigo-400 to-purple-400 text-white rounded-full flex items-center justify-center shadow-lg shadow-indigo-500/25 hover:from-indigo-500 hover:to-purple-500 hover:scale-110 active:scale-95 transition-all border-2 border-white/60 dark:border-white/25"
          >
            {isPlaying ? <svg className="size-4 sm:size-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg> : <svg className="size-4 sm:size-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l12-7z"/></svg>}
          </button>

          <button
            type="button"
            aria-label="下一首"
            disabled={playlist.length <= 1}
            onClick={safeNextSong}
            className="grid size-10 place-items-center touch-manipulation sm:size-auto text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 active:scale-90 transition-all drop-shadow-sm disabled:opacity-40"
          >
             <svg className="size-4 sm:size-6" fill="currentColor" viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
          </button>
        </div>
      </div>
    </>
  );
}