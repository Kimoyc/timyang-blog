import Link from 'next/link';
import { formatArticleDate } from '../lib/articleDate';
import type { ActivityItem } from '../lib/siteData';

const meta: Record<ActivityItem['type'], { badge: string; action: string; badgeClass: string }> = {
  moment: {
    badge: '说说',
    action: '发布了说说',
    badgeClass: 'bg-purple-500/10 text-purple-700 dark:bg-purple-400/10 dark:text-purple-300',
  },
  post: {
    badge: '文章',
    action: '发布了文章',
    badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300',
  },
  photo: {
    badge: '照片',
    action: '上传了照片',
    badgeClass: 'bg-pink-500/10 text-pink-700 dark:bg-pink-400/10 dark:text-pink-300',
  },
};

export default function ActivityFeed({ activities = [], compact = false }: { activities?: ActivityItem[]; compact?: boolean }) {
  const items = compact ? activities.slice(0, 3) : activities;

  return (
    <section
      className={compact
        ? 'flex h-full min-h-[300px] w-full flex-col rounded-3xl border border-white/40 bg-white/40 p-5 shadow-xl backdrop-blur-md transition-colors duration-700 dark:border-white/10 dark:bg-slate-800/50 sm:p-6'
        : 'rounded-3xl border border-white/60 bg-white/75 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75 sm:p-6'}
      aria-label="我的最近动态"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className={`flex items-center gap-2 font-black tracking-widest text-slate-900 dark:text-white ${compact ? 'text-sm' : 'text-xl'}`}>
            <span className="h-4 w-1 rounded-full bg-indigo-500"></span>
            {compact ? '动态' : '我的最近动态'}
          </h2>
          <p className="mt-1 text-[10px] font-bold text-slate-400 dark:text-slate-400">
            {compact ? '说说、文章与照片' : '说说、文章与照片的最近更新'}
          </p>
        </div>
        {compact && (
          <Link href="/comments" className="shrink-0 text-xs font-bold text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-300">
            查看全部 →
          </Link>
        )}
      </div>

      {items.length === 0 ? (
        <p className={`${compact ? 'flex flex-1 items-center justify-center py-8 text-center' : 'py-4'} text-sm font-medium text-slate-500 dark:text-slate-400`}>
          还没有发布动态。
        </p>
      ) : (
        <ol className={compact ? 'flex flex-1 flex-col justify-center gap-2.5' : 'space-y-3'}>
          {items.map((item) => {
            const info = meta[item.type];
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className={`group block rounded-2xl border border-white/40 bg-white/35 transition-all duration-300 hover:border-indigo-300/60 hover:bg-white/65 dark:border-white/10 dark:bg-slate-900/30 dark:hover:border-indigo-400/30 dark:hover:bg-slate-900/60 ${compact ? 'p-3' : 'p-4'}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${info.badgeClass}`}>{info.badge}</span>
                    <span className="text-[10px] font-bold text-slate-400">{info.action}</span>
                    <time className="ml-auto text-[10px] font-bold text-slate-400" dateTime={item.date}>{formatArticleDate(item.date)}</time>
                  </div>
                  <p className={`mt-1.5 whitespace-pre-wrap [overflow-wrap:anywhere] text-slate-800 transition-colors group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-300 ${compact ? 'line-clamp-2 text-sm font-bold leading-snug' : 'line-clamp-2 text-sm font-semibold leading-relaxed'}`}>
                    {item.title}
                  </p>
                  {!compact && item.type === 'post' && item.excerpt && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{item.excerpt}</p>
                  )}
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
