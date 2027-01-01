import Link from 'next/link';
import { articleDateToTimestamp, formatArticleDate } from '../lib/articleDate';

type PostSummary = { slug: string; title: string; description?: string; date: string; formattedDate?: string; pinnedAt?: number };

export default function LatestPostsList({ posts = [] }: { posts?: PostSummary[] }) {
  const latest = [...posts]
    .filter((post) => post && post.slug)
    .sort((a, b) => (b.pinnedAt ?? 0) - (a.pinnedAt ?? 0)
      || articleDateToTimestamp(b.date || '') - articleDateToTimestamp(a.date || '')
      || b.slug.localeCompare(a.slug))
    .slice(0, 3);

  return (
    <div className="flex h-full min-h-[360px] lg:min-h-[460px] w-full flex-col rounded-3xl border border-white/40 bg-white/40 p-5 shadow-xl backdrop-blur-md transition-colors duration-700 dark:border-white/10 dark:bg-slate-800/50 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-xl font-black sm:text-2xl tracking-widest text-slate-900 dark:text-white">
            <span className="h-4 w-1 rounded-full bg-indigo-500"></span>
            文章
          </h3>
          <p className="mt-1 text-[10px] font-bold text-slate-400 dark:text-slate-400">{latest.some((post) => post.pinnedAt) ? '置顶文章优先' : '按发布时间由近到远'}</p>
        </div>
        <Link href="/articles" className="shrink-0 text-xs font-bold text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-300">
          查看全部 →
        </Link>
      </div>

      {latest.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">暂无文章</p>
          <Link href="/articles" className="text-xs font-bold text-indigo-600 hover:text-indigo-500 dark:text-indigo-300">去文章页写一篇 →</Link>
        </div>
      ) : (
        <ol className="flex flex-1 flex-col gap-3">
          {latest.map((post, index) => (
            <li key={post.slug}>
              <Link
                href={`/posts/${encodeURIComponent(post.slug)}`}
                className="group flex min-h-24 items-center gap-4 rounded-2xl border border-white/40 bg-white/35 p-4 transition-all duration-300 hover:border-indigo-300/60 hover:bg-white/65 dark:border-white/10 dark:bg-slate-900/30 dark:hover:border-indigo-400/30 dark:hover:bg-slate-900/60"
              >
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-black ${
                  index === 0
                    ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                    : 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-300'
                }`}>
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="line-clamp-2 text-base font-bold leading-snug text-slate-800 transition-colors group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-300">
                    {post.pinnedAt && <span className="mr-2 rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] text-indigo-700 dark:text-indigo-300">置顶</span>}
                    {post.title || '无标题'}
                  </h4>
                  <p className="mt-1 text-[10px] font-bold text-slate-400 dark:text-slate-400">
                    {post.formattedDate || formatArticleDate(post.date || '')}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
