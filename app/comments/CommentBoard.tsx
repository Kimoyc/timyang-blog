'use client';

import { useEffect, useState, type FormEvent } from 'react';
import ActivityFeed from '../../components/ActivityFeed';
import type { ActivityItem } from '../../lib/siteData';
import CommentSourceBadge from '../../components/CommentSourceBadge';

type Comment = { id: number; name: string; body: string; createdAt: number; targetType: string; targetId: string; targetTitle: string };

const card = 'rounded-2xl border border-white/60 bg-white/75 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75';
const field = 'mt-2 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white';
const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });

export default function CommentBoard({ activities }: { activities: ActivityItem[] }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState(false);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');

  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetch('/api/comments', { signal })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        if (signal.aborted) return;
        setComments(result.comments);
        setAvailable(true);
      })
      .catch(error => {
        if (signal.aborted) return;
        setAvailable(false);
        setStatus(error instanceof Error ? error.message : '评论加载失败，请重试。');
      })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!loading && /^comment-\d+$/.test(id)) document.getElementById(id)?.scrollIntoView();
  }, [loading]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!available || sending || !name.trim() || !body.trim()) return;
    setSending(true);
    setStatus('');
    try {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, body }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setComments((previous) => [result.comment, ...previous].slice(0, 100));
      setBody('');
      setStatus('留言已发布。');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '发送失败，请重试。');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <ActivityFeed activities={activities} comments={comments} loading={loading} available={available} />
      <h2 id="messages" className="mb-4 mt-8 scroll-mt-24 text-xl font-black tracking-wider text-slate-900 dark:text-white">访客留言</h2>
      <form className={`${card} space-y-4`} onSubmit={submit}>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
          昵称
          <input className={field} name="name" required maxLength={30} value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
          留言
          <textarea className={field} name="body" required maxLength={1000} rows={4} value={body} onChange={(event) => setBody(event.target.value)} />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={!available || sending} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
            {sending ? '发送中…' : '发布留言'}
          </button>
          {!loading && !available && <button type="button" onClick={() => { setLoading(true); setStatus(''); setRetry(value => value + 1); }} className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">重新加载</button>}
          <p role="status" className="text-sm text-slate-600 dark:text-slate-300">{status}</p>
        </div>
      </form>
      <section className="mt-6 space-y-3" aria-label="博客动态" aria-busy={loading}>
        {loading && <p className={card}>正在加载博客动态…</p>}
        {available && comments.length === 0 && <p className={card}>还没有留言。</p>}
        {comments.map((comment) => (
          <article id={`comment-${comment.id}`} className={card + " scroll-mt-24"} key={comment.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h2 className="break-all font-semibold text-slate-900 dark:text-white">{comment.name}</h2>
                <CommentSourceBadge
                  targetType={comment.targetType}
                  targetId={comment.targetId}
                  targetTitle={comment.targetTitle}
                />
              </div>
              <time className="text-xs text-slate-500 dark:text-slate-400" dateTime={new Date(comment.createdAt).toISOString()}>{dateFormat.format(comment.createdAt)}</time>
            </div>
            <p className="mt-3 whitespace-pre-wrap [overflow-wrap:anywhere] text-slate-700 dark:text-slate-200">{comment.body}</p>
          </article>
        ))}
      </section>
    </>
  );
}
