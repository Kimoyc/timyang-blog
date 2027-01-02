'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Heart, MessageCircle, Send } from 'lucide-react';

type Comment = {
  id: number;
  name: string;
  body: string;
  createdAt: number;
  targetType: string;
  targetId: string;
  targetTitle: string;
};

const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
const inputClass = 'w-full rounded-xl border border-slate-200 bg-white/85 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-white/10 dark:bg-slate-900/75 dark:text-white dark:placeholder-slate-400';

function getVisitorId() {
  if (typeof window === 'undefined') return 'anonymous';
  const key = 'timyang-visitor-id';
  try {
    const saved = window.localStorage.getItem(key);
    if (saved) return saved;
    const next = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `v-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(key, next);
    return next;
  } catch {
    return 'anonymous';
  }
}

export default function TargetEngagement({
  targetType,
  targetId,
  targetTitle,
  className = 'mt-4',
}: {
  targetType: 'moment' | 'post' | 'photo';
  targetId: string;
  targetTitle?: string;
  className?: string;
}) {
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [liking, setLiking] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState(false);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const visitor = getVisitorId();
    setLoading(true);
    setStatus('');

    Promise.all([
      fetch(`/api/likes?type=${encodeURIComponent(targetType)}&id=${encodeURIComponent(targetId)}&visitor=${encodeURIComponent(visitor)}`, { signal: controller.signal })
        .then(async (response) => {
          const result = await response.json();
          if (!response.ok) throw new Error(result.error);
          return result;
        }),
      fetch(`/api/comments?targetType=${encodeURIComponent(targetType)}&targetId=${encodeURIComponent(targetId)}`, { signal: controller.signal })
        .then(async (response) => {
          const result = await response.json();
          if (!response.ok) throw new Error(result.error);
          return result;
        }),
    ]).then(([likeResult, commentResult]) => {
      if (controller.signal.aborted) return;
      setLikes(Number(likeResult.count) || 0);
      setLiked(Boolean(likeResult.liked));
      setComments(Array.isArray(commentResult.comments) ? commentResult.comments : []);
      setAvailable(true);
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setStatus(error instanceof Error ? error.message : '互动加载失败，请稍后重试。');
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });

    return () => controller.abort();
  }, [targetType, targetId]);

  async function toggleLike() {
    if (liking || !available) return;
    setLiking(true);
    setStatus('');
    try {
      const response = await fetch('/api/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: targetType, id: targetId, visitor: getVisitorId() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setLiked(Boolean(result.liked));
      setLikes(Number(result.count) || 0);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '点赞失败，请稍后重试。');
    } finally {
      setLiking(false);
    }
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!available || sending || !name.trim() || !body.trim()) return;
    setSending(true);
    setStatus('');
    try {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          body,
          targetType,
          targetId,
          targetTitle: (targetTitle || '').replace(/\s+/g, ' ').slice(0, 120),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setComments((previous) => [result.comment, ...previous]);
      setBody('');
      setStatus('评论已发布。');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '评论发布失败，请稍后重试。');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={`border-t border-slate-200/60 pt-4 dark:border-slate-700/60 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleLike}
          disabled={liking || loading}
          aria-pressed={liked}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 md:py-1.5 text-xs font-bold transition-all disabled:opacity-50 ${
            liked
              ? 'border-rose-500 bg-rose-500 text-white shadow-sm'
              : 'border-white/50 bg-white/55 text-slate-600 hover:text-rose-600 dark:border-white/10 dark:bg-slate-900/45 dark:text-slate-300 dark:hover:text-rose-300'
          }`}
        >
          <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
          <span>{liked ? '已赞' : '点赞'}</span>
          {likes > 0 && <span className="tabular-nums">{likes}</span>}
        </button>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 md:py-1.5 text-xs font-bold transition-all ${
            open
              ? 'border-indigo-500 bg-indigo-500 text-white shadow-sm'
              : 'border-white/50 bg-white/55 text-slate-600 hover:text-indigo-600 dark:border-white/10 dark:bg-slate-900/45 dark:text-slate-300 dark:hover:text-indigo-300'
          }`}
        >
          <MessageCircle size={14} />
          <span>评论</span>
          <span className="tabular-nums">{comments.length}</span>
        </button>
        {status && !open && <span role="status" className="text-[11px] text-slate-600 dark:text-slate-300">{status}</span>}
      </div>

      {open && (
        <div className="mt-3 space-y-3">
          {loading ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">正在加载评论…</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">还没有评论，来写第一条吧。</p>
          ) : (
            <div className="space-y-2">
              {comments.map((comment) => (
                <div key={comment.id} className="rounded-xl border border-white/50 bg-white/55 px-3 py-2 dark:border-white/10 dark:bg-slate-900/45">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">{comment.name}</span>
                    <time className="shrink-0 text-[10px] text-slate-400" dateTime={new Date(comment.createdAt).toISOString()}>
                      {dateFormat.format(comment.createdAt)}
                    </time>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 [overflow-wrap:anywhere] dark:text-slate-200">{comment.body}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={submitComment} className="space-y-2 rounded-2xl border border-white/60 bg-white/55 p-3 dark:border-white/10 dark:bg-slate-900/45">
            <input
              className={inputClass}
              name="comment-name"
              placeholder="昵称"
              aria-label="昵称"
              required
              maxLength={30}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <textarea
              className={inputClass}
              name="comment-body"
              placeholder="写评论…"
              aria-label="评论内容"
              required
              rows={2}
              maxLength={1000}
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={!available || sending || !name.trim() || !body.trim()}
                className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3.5 py-2 md:py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send size={12} />
                {sending ? '发布中…' : '发布评论'}
              </button>
              {status && <span role="status" className="text-[11px] text-slate-600 dark:text-slate-300">{status}</span>}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
