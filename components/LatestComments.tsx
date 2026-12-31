'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageSquare } from 'lucide-react';
import CommentSourceBadge from './CommentSourceBadge';

type Comment = { id: number; name: string; body: string; createdAt: number; targetType: string; targetId: string; targetTitle: string };

const card = 'rounded-2xl border border-white/60 bg-white/75 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75';
const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });

export default function LatestComments() {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadComments = async () => {
      try {
        const response = await fetch('/api/comments', { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        if (!controller.signal.aborted) setComments(result.comments.slice(0, 3));
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void loadComments();
    return () => controller.abort();
  }, []);

  return (
    <section className={`${card} flex h-full w-full flex-col`} aria-label="博客动态" aria-busy={loading}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <MessageSquare size={16} />
          </span>
          <div>
            <h3 className="text-sm font-black tracking-wider text-slate-900 dark:text-white">博客动态</h3>
            <p className="text-[10px] font-bold text-slate-400">说说、文章与博客的最新留言</p>
          </div>
        </div>
        <Link href="/comments" className="shrink-0 text-xs font-bold text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-300">
          查看全部 →
        </Link>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {loading ? (
          <p className="py-8 text-center text-xs font-medium text-slate-500 dark:text-slate-400">正在加载博客动态…</p>
        ) : comments.length === 0 ? (
          <div className="flex h-full min-h-[120px] flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-bold text-slate-600 dark:text-slate-300">{failed ? '动态暂时加载失败' : '还没有动态'}</p>
            <p className="text-[11px] text-slate-400">去说说或文章里留下第一条评论吧~</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/60 dark:divide-white/10">
            {comments.map((comment) => (
              <article key={comment.id} className="py-3 first:pt-0.5 last:pb-0">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="truncate text-sm font-bold text-slate-900 dark:text-white">{comment.name}</h4>
                  <time
                    className="shrink-0 text-[10px] text-slate-400"
                    dateTime={new Date(comment.createdAt).toISOString()}
                  >
                    {dateFormat.format(comment.createdAt)}
                  </time>
                </div>
                <div className="mt-1">
                  <CommentSourceBadge
                    targetType={comment.targetType}
                    targetId={comment.targetId}
                    targetTitle={comment.targetTitle}
                  />
                </div>
                <p className="mt-1 line-clamp-2 whitespace-pre-wrap [overflow-wrap:anywhere] text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {comment.body}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
