import Link from 'next/link';
import { articleDateToTimestamp, formatArticleDate } from '../lib/articleDate';

type Moment = { id: string; date: string; content: string; location?: string };

export default function LatestMoments({ moments = [] }: { moments?: Moment[] }) {
  const latest = [...moments]
    .sort((a, b) => articleDateToTimestamp(b.date || '') - articleDateToTimestamp(a.date || ''))
    .slice(0, 3);

  return (
    <div className="flex h-full min-h-[300px] w-full flex-col rounded-3xl border border-white/40 bg-white/40 p-5 shadow-xl backdrop-blur-md transition-colors duration-700 dark:border-white/10 dark:bg-slate-800/50 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-black tracking-widest text-slate-900 dark:text-white">
            <span className="h-4 w-1 rounded-full bg-purple-500"></span>
            最近说说
          </h3>
          <p className="mt-1 text-[10px] font-bold text-slate-400 dark:text-slate-400">最新的生活动态</p>
        </div>
        <Link href="/moments" className="shrink-0 text-xs font-bold text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-300">
          查看全部 →
        </Link>
      </div>

      {latest.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">还没有说说</p>
          <Link href="/moments" className="text-xs font-bold text-indigo-600 hover:text-indigo-500 dark:text-indigo-300">去发一条说说 →</Link>
        </div>
      ) : (
        <ul className="flex flex-1 flex-col justify-center gap-2.5">
          {latest.map((moment) => (
            <li key={moment.id}>
              <Link
                href={`/moments#moment-${encodeURIComponent(moment.id)}`}
                className="group block rounded-2xl border border-white/40 bg-white/35 p-3 transition-all duration-300 hover:border-purple-300/60 hover:bg-white/65 dark:border-white/10 dark:bg-slate-900/30 dark:hover:border-purple-400/30 dark:hover:bg-slate-900/60"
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
    </div>
  );
}
