"use client";

import { Disc3, ExternalLink, Headphones } from 'lucide-react';
import PageTransition from '../../components/PageTransition';
import { siteConfig } from '../../siteConfig';

export default function MusicClient() {
  const { id, title, autoPlay } = siteConfig.neteasePlaylist;
  const playlistUrl = `https://music.163.com/playlist?id=${id}`;
  const embedUrl = `https://music.163.com/outchain/player?type=0&id=${id}&auto=${autoPlay ? 1 : 0}&height=430`;

  return (
    <div className="min-h-screen relative pb-16 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-rose-500/10 dark:from-indigo-500/15 dark:to-rose-500/10" />
        <div className="absolute inset-0 bg-white/30 dark:bg-black/30 backdrop-blur-sm" />
      </div>

      <PageTransition>
        <div className="w-full max-w-4xl mx-auto mt-24 md:mt-28 px-4 sm:px-6 md:px-10 relative z-10">
          <div className="animate-fade-in-up mb-6 md:mb-10 text-center md:text-left">
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white tracking-widest mb-1 md:mb-2 transition-colors duration-700">
              云端乐律
            </h1>
            <p className="text-xs md:text-base text-slate-600 dark:text-slate-400 font-medium tracking-wider transition-colors duration-700">
              在代码的缝隙中寻找灵魂的共鸣
            </p>
          </div>

          <div className="bg-white/40 dark:bg-slate-800/50 backdrop-blur-md border border-white/40 dark:border-white/10 rounded-[32px] shadow-2xl p-5 sm:p-7 md:p-8 transition-colors duration-700">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-11 rounded-2xl bg-rose-500/15 dark:bg-rose-500/20 text-rose-500 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Disc3 className="size-6" />
                </div>
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-rose-500 dark:text-rose-400">
                    <Headphones className="size-3" />
                    NetEase Cloud Music
                  </span>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate">
                    {title}
                  </h2>
                </div>
              </div>

              <a
                href={playlistUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-xs sm:text-sm font-bold shadow-md shadow-rose-500/25 transition-all hover:scale-[1.02] shrink-0"
              >
                <span>在网易云音乐打开</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>

            <div className="w-full overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-900/60 border border-white/50 dark:border-white/10 shadow-inner">
              <iframe
                title={`网易云音乐歌单：${title}`}
                src={embedUrl}
                className="w-full border-0 block"
                style={{ height: 450 }}
                allow="autoplay; encrypted-media"
              />
            </div>

            <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
              部分 VIP 或受版权限制的曲目可能仅支持试听，点击右上角即可跳转网易云音乐收听完整歌单。
            </p>
          </div>
        </div>
      </PageTransition>
    </div>
  );
}
