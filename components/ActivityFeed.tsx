'use client';

import { useEffect, useState } from 'react';
import { commentSourceHref, type CommentSource } from './CommentSourceBadge';
import Link from 'next/link';
import { articleDateToTimestamp, formatArticleDate } from '../lib/articleDate';
import type { ActivityItem } from '../lib/siteData';

type Comment = CommentSource & { id: number; body: string; name: string; createdAt: number };
const filters = { all: '全部', comment: '评论', moment: '说说', post: '文章' } as const;
type Filter = keyof typeof filters;

const meta: Record<Exclude<Filter, 'all'>, { badge: string; action: string; badgeClass: string }> = {
  comment: {
    badge: '评论',
    action: '发表了评论',
    badgeClass: 'bg-teal-500/10 text-teal-800 dark:bg-teal-400/10 dark:text-teal-200',
  },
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
};

export default function ActivityFeed({ activities, compact = false, comments, loading, available }: {
  activities: ActivityItem[];
  compact?: boolean;
  comments?: Comment[];
  loading?: boolean;
  available?: boolean;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const [preview, setPreview] = useState<Comment[] | null>();
  useEffect(() => {
    if (!compact) return;
    const controller = new AbortController();
    fetch('/api/comments?preview=1', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(result => setPreview(result.comments))
      .catch(() => { if (!controller.signal.aborted) setPreview(null); });
    return () => controller.abort();
  }, [compact]);

  const commentItems = (comments ?? preview ?? []).map(comment => ({
    id: 'comment-' + comment.id,
    type: 'comment' as const,
    date: new Date(comment.createdAt).toISOString(),
    title: comment.body,
    author: comment.name,
    href: comment.targetType && comment.targetType !== 'general' ? commentSourceHref(comment) : '/comments#comment-' + comment.id,
  }));
  const matching = [...activities, ...commentItems]
    .filter(item => filter === 'all' || (item.type === 'photo' ? 'moment' : item.type) === filter)
    .sort((a, b) => articleDateToTimestamp(b.date) - articleDateToTimestamp(a.date));
  const items = compact ? matching.slice(0, 3) : matching;
  const pending = compact ? preview === undefined : loading;
  const failed = compact ? preview === null : available === false;
  const empty = (filter === 'comment' || filter === 'all') && pending ? '正在加载评论…'
    : (filter === 'comment' || filter === 'all') && failed ? '评论暂时无法加载。'
    : '暂无' + (filter === 'all' ? '动态' : filters[filter]) + '。';

  return (
    <section
      className={compact
        ? 'flex h-full min-h-[300px] w-full flex-col rounded-3xl border border-white/40 bg-white/40 p-5 shadow-xl backdrop-blur-md transition-colors duration-700 dark:border-white/10 dark:bg-slate-800/50 sm:p-6'
        : 'rounded-2xl border border-white/60 bg-white/75 p-3 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75 sm:p-4'}
      aria-label="全站动态"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:grid sm:grid-cols-[1fr_auto_1fr]">
        <h2 className="flex items-center gap-2 text-sm font-black tracking-widest text-slate-900 dark:text-white">
          <span className="h-4 w-1 rounded-full bg-indigo-500" />
          全站动态
        </h2>
        <div role="group" aria-label="筛选动态" className="order-last grid w-full grid-cols-4 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-950/40 sm:order-none sm:w-auto">
          {(Object.keys(filters) as Filter[]).map(key => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}
              className="rounded-lg px-3 py-2 text-xs font-bold text-slate-700 transition-colors aria-pressed:bg-indigo-700 aria-pressed:text-white dark:text-slate-200 dark:aria-pressed:text-white">
              {filters[key]}
            </button>
          ))}
        </div>
        {compact && (
          <Link href={filter === 'post' ? '/articles' : filter === 'moment' ? '/moments' : filter === 'comment' ? '/comments#messages' : '/comments'}
            aria-label={'查看全部' + (filter === 'all' ? '动态' : filters[filter])}
            className="justify-self-end shrink-0 text-xs font-bold text-indigo-700 dark:text-indigo-200">
            查看全部 →
          </Link>
        )}
      </div>

      <div aria-live="polite" className={compact ? 'flex min-h-[244px] flex-1 flex-col' : 'max-h-96 overflow-y-auto p-1'}>
        {items.length === 0 ? (
          <p className={`${compact ? 'flex flex-1 items-center justify-center py-8 text-center' : 'py-4'} text-sm font-medium text-slate-500 dark:text-slate-400`}>
            {empty}
          </p>
        ) : (
          <ol className={compact ? 'flex flex-1 flex-col justify-center gap-2.5' : 'space-y-1.5'}>
            {items.map((item) => {
              const info = meta[item.type === 'photo' ? 'moment' : item.type];
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className={`group block rounded-2xl border border-white/40 bg-white/35 transition-all duration-300 hover:border-indigo-300/60 hover:bg-white/65 dark:border-white/10 dark:bg-slate-900/30 dark:hover:border-indigo-400/30 dark:hover:bg-slate-900/60 ${compact ? 'p-3' : 'px-3 py-2'}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${info.badgeClass}`}>{info.badge}</span>
                      <span className="min-w-0 flex-1 truncate text-xs font-bold text-slate-600 dark:text-slate-200">{item.type === 'comment' ? item.author + ' 发表了评论' : item.type === 'photo' ? '分享了照片' : info.action}</span>
                      <time className="ml-auto text-[11px] font-bold text-slate-600 dark:text-slate-300" dateTime={item.date}>{formatArticleDate(item.date)}</time>
                    </div>
                    <p className={`whitespace-pre-wrap [overflow-wrap:anywhere] text-slate-800 transition-colors group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-300 ${compact ? 'mt-1.5 line-clamp-1 text-sm font-bold leading-snug' : 'mt-1 line-clamp-1 text-sm font-semibold leading-snug'}`}>
                      {item.title}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
