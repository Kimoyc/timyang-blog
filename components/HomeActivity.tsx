'use client';

import { useEffect, useState } from 'react';
import ActivityFeed from './ActivityFeed';
import type { ActivityItem } from '../lib/siteData';
import { commentSourceHref, type CommentSource } from './CommentSourceBadge';

type Comment = CommentSource & { id: number; body: string; name: string; createdAt: number };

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
    id: String(comment.id),
    date: new Date(comment.createdAt).toISOString(),
    title: comment.body,
    author: comment.name,
    href: comment.targetType === 'general' ? '/comments#messages' : commentSourceHref(comment),
  }));
  const commentStatus = comments === undefined ? '正在加载评论…'
    : comments === null ? '暂时无法加载评论。' : '暂无评论。';

  return (
    <section aria-labelledby="home-activity-title"
      className="home-activity flex flex-1 flex-col rounded-3xl border border-white/40 bg-white/40 p-2.5 sm:p-4 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-800/50 sm:flex-initial sm:p-6">
      <h2 id="home-activity-title" className="mb-2 sm:mb-3 flex items-center gap-2 text-base font-black text-slate-900 dark:text-white">
        <span aria-hidden="true" className="h-4 w-1 rounded-full bg-indigo-500" />
        全站动态
      </h2>
      <div className="grid flex-1 grid-rows-3 divide-y divide-slate-500/20 rounded-xl border border-slate-500/20 sm:grid-cols-3 sm:grid-rows-none sm:divide-x sm:divide-y-0 sm:rounded-2xl">
        <ActivityFeed compactOnMobile title="评论" href="/comments#messages" items={commentItems} empty={commentStatus} />
        <ActivityFeed compactOnMobile title="说说" href="/moments" items={activities.filter(item => item.type !== 'post')} empty="暂无说说。" />
        <ActivityFeed compactOnMobile title="文章" href="/articles" items={activities.filter(item => item.type === 'post')} empty="暂无文章。" />
      </div>
    </section>
  );
}
