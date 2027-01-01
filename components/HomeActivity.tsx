'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ActivityFeed from './ActivityFeed';
import { articleDateToTimestamp } from '../lib/articleDate';
import type { ActivityItem } from '../lib/siteData';
import { commentSourceHref, type CommentSource } from './CommentSourceBadge';

type Comment = CommentSource & { id: number; body: string; name: string; createdAt: number };

const activityLabels = {
  comment: '评论',
  moment: '说说',
  photo: '照片',
  post: '文章',
};

export default function HomeActivity({ activities, limit }: { activities: ActivityItem[]; limit: number }) {
  const [comments, setComments] = useState<Comment[] | null>();

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/comments?preview=1', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('无法读取评论');
        return response.json();
      })
      .then(result => setComments(result.comments))
      .catch(() => { if (!controller.signal.aborted) setComments(null); });
    return () => controller.abort();
  }, []);

  const commentItems = (comments ?? []).slice(0, limit).map(comment => ({
    id: `comment-${comment.id}`,
    type: 'comment' as const,
    date: new Date(comment.createdAt).toISOString(),
    title: comment.body,
    author: comment.name,
    href: comment.targetType === 'general' ? '/comments#messages' : commentSourceHref(comment),
  }));
  const commentStatus = comments === undefined ? '正在加载评论…'
    : comments === null ? '暂时无法加载评论。' : '暂无评论。';
  const latest = [...activities, ...commentItems]
    .sort((a, b) => articleDateToTimestamp(b.date) - articleDateToTimestamp(a.date))
    .slice(0, limit);

  return (
    <section aria-labelledby="home-activity-title"
      className="flex flex-1 flex-col rounded-3xl border border-white/40 bg-white/40 p-2 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-800/50 md:flex-initial md:p-6">
      <div className="mb-1 flex items-center justify-between gap-2 md:mb-3">
        <h2 id="home-activity-title" className="flex items-center gap-2 text-base font-black text-slate-900 dark:text-white">
          <span aria-hidden="true" className="h-4 w-1 rounded-full bg-indigo-500" />
          全站动态
        </h2>
        <Link href="/comments" className="text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-200 md:hidden">
          查看全部 <span aria-hidden="true">→</span>
        </Link>
      </div>
      {latest.length ? (
        <ol aria-label="最新动态" className="flex flex-1 flex-col gap-1 md:hidden">
          {latest.map(item => (
            <li key={item.id} className="flex flex-1">
              <Link href={item.href} className="flex min-h-7 w-full min-w-0 items-center gap-2 rounded-xl bg-white/60 px-2.5 py-1 text-slate-800 hover:bg-white/90 dark:bg-slate-900/40 dark:text-slate-100 dark:hover:bg-slate-900/70">
                <span className="shrink-0 rounded-md bg-indigo-100 px-1.5 py-0.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                  {activityLabels[item.type]}
                </span>
                <span className="truncate text-sm font-semibold">{item.title}</span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="py-2 text-sm text-slate-600 dark:text-slate-300 md:hidden">
          {comments === undefined ? commentStatus : '暂无动态。'}
        </p>
      )}
      <div className="hidden grid-cols-3 divide-x divide-slate-500/20 rounded-2xl border border-slate-500/20 md:grid">
        <ActivityFeed title="评论" href="/comments#messages" items={commentItems} empty={commentStatus} />
        <ActivityFeed title="说说" href="/moments" items={activities.filter(item => item.type !== 'post')} empty="暂无说说。" />
        <ActivityFeed title="文章" href="/articles" items={activities.filter(item => item.type === 'post')} empty="暂无文章。" />
      </div>
    </section>
  );
}
