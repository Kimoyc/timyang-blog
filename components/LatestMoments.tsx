import Link from 'next/link';
import { articleDateToTimestamp, formatArticleDate } from '../lib/articleDate';

type Moment = { id: string; date: string; content: string; location?: string };
type PhotoSummary = { id: string; url: string; caption: string; createdAt?: number };

export default function LatestMoments({ moments = [], photos = [] }: { moments?: Moment[]; photos?: PhotoSummary[] }) {
  const sortedPhotos = [...photos].sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  const latestPhotos = sortedPhotos.slice(0, 4);
  const latestMoments = [...moments]
    .sort((a, b) => articleDateToTimestamp(b.date || '') - articleDateToTimestamp(a.date || ''))
    .slice(0, latestPhotos.length > 0 ? 2 : 3);

  return (
    <div className="flex h-full min-h-[300px] w-full flex-col rounded-3xl border border-white/40 bg-white/40 p-5 shadow-xl backdrop-blur-md transition-colors duration-700 dark:border-white/10 dark:bg-slate-800/50 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-black tracking-widest text-slate-900 dark:text-white">
            <span className="h-4 w-1 rounded-full bg-purple-500"></span>
            说说 · 照片
          </h3>
          <p className="mt-1 text-[10px] font-bold text-slate-400 dark:text-slate-400">最近的生活动态与照片</p>
        </div>
        <Link href="/moments" className="shrink-0 text-xs font-bold text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-300">
          查看全部 →
        </Link>
      </div>

      {latestMoments.length === 0 && latestPhotos.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">还没有说说和照片</p>
          <Link href="/moments" className="text-xs font-bold text-indigo-600 hover:text-indigo-500 dark:text-indigo-300">去记录生活 →</Link>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-center gap-4">
          {latestMoments.length > 0 && (
            <ul className={`grid gap-2.5 ${latestMoments.length > 1 ? 'sm:grid-cols-2' : ''}`}>
              {latestMoments.map((moment) => (
                <li key={moment.id}>
                  <Link
                    href={`/moments#moment-${encodeURIComponent(moment.id)}`}
                    className="group block h-full rounded-2xl border border-white/40 bg-white/35 p-3 transition-all duration-300 hover:border-purple-300/60 hover:bg-white/65 dark:border-white/10 dark:bg-slate-900/30 dark:hover:border-purple-400/30 dark:hover:bg-slate-900/60"
                  >
                    <p className="line-clamp-2 whitespace-pre-wrap text-sm font-semibold leading-relaxed text-slate-700 [overflow-wrap:anywhere] transition-colors group-hover:text-purple-600 dark:text-slate-200 dark:group-hover:text-purple-300">
                      {moment.content}
                    </p>
                    <time className="mt-1.5 block text-[10px] font-bold text-slate-400 dark:text-slate-400" dateTime={moment.date}>
                      {formatArticleDate(moment.date)}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {latestPhotos.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between text-[10px] font-bold tracking-widest text-slate-400 dark:text-slate-400">
                <span>照片墙</span>
                <span>{photos.length} 张</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {latestPhotos.map((photo) => (
                  <Link
                    key={photo.id}
                    href={`/moments#photo-${encodeURIComponent(photo.id)}`}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-white/40 bg-white/30 shadow-sm transition-all duration-300 hover:border-pink-300/60 dark:border-white/10 dark:bg-slate-900/30 dark:hover:border-pink-400/30"
                    title={photo.caption || '查看照片'}
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || '照片'}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
