'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { articleLength } from '../../lib/articleLength';

export default function ArticleEditor({ slug, source = '' }: { slug?: string; source?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<'write' | 'delete' | null>(null);
  const [content, setContent] = useState(source);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');
  const count = articleLength(content);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const deleting = mode === 'delete';
    if (sending || (!deleting && count <= 100)) return;
    const form = event.currentTarget;
    const title = String(new FormData(form).get('title') ?? '');
    const field = form.elements.namedItem('pin') as HTMLInputElement;
    const pin = field.value;
    field.value = '';
    setSending(true);
    setStatus('');
    try {
      const query = slug ? new URLSearchParams({ slug }) : new URLSearchParams({ title });
      const response = await fetch(`/api/articles?${query}`, {
        method: deleting ? 'DELETE' : slug ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Editor-Pin': pin },
        body: deleting ? undefined : content,
      });
      const result = await response.json();
      if (!response.ok || !result.slug) throw new Error(result.error || '发布失败，请重试。');
      setMode(null);
      if (deleting) {
        router.replace('/timeline');
        router.refresh();
      } else if (slug) {
        setStatus('文章已保存。');
        router.refresh();
      } else {
        router.push(`/posts/${encodeURIComponent(result.slug)}`);
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '发布失败，请重试。');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mb-4 text-sm text-slate-700 dark:text-slate-200">
      <button type="button" aria-expanded={mode === 'write'} disabled={sending} onClick={() => { setMode(mode === 'write' ? null : 'write'); setStatus(''); }} className="rounded-xl bg-indigo-500/10 px-3 py-2 font-semibold text-indigo-700 dark:text-indigo-300">
        {mode === 'write' ? '收起编辑器' : slug ? '编辑文章' : '写新文章'}
      </button>
      {slug && <button type="button" aria-expanded={mode === 'delete'} disabled={sending} onClick={() => { setMode(mode === 'delete' ? null : 'delete'); setStatus(''); }} className="ml-2 rounded-xl bg-rose-500/10 px-3 py-2 font-semibold text-rose-700 dark:text-rose-300">
        {mode === 'delete' ? '取消删除' : '删除文章'}
      </button>}
      {mode && (
        <form key={mode} onSubmit={save} className="mt-3 space-y-3 rounded-2xl border border-white/40 bg-white/50 p-4 text-left dark:border-white/10 dark:bg-slate-900/60">
          {!slug && <label className="block font-semibold">
            标题
            <input name="title" required maxLength={120} className="mt-2 block w-full rounded-xl bg-white/80 p-3 dark:bg-slate-950/60" />
          </label>}
          {mode === 'write' ? <>
            <label className="block font-semibold">
            正文（Markdown）
            <textarea value={content} onChange={(event) => setContent(event.target.value)} rows={14} className="mt-2 block w-full rounded-xl bg-white/80 p-3 font-mono dark:bg-slate-950/60" />
            </label>
            <p>{count} 字，须超过 100 字（空白不计）</p>
          </> : <p>确认删除后，这篇文章将从公开页面移除。</p>}
          <label className="block font-semibold">
            编辑密码
            <input name="pin" type="password" inputMode="numeric" autoComplete="off" required pattern="[0-9]{6}" maxLength={6} className="mt-2 block w-full max-w-xs rounded-xl bg-white/80 p-3 dark:bg-slate-950/60" />
          </label>
          <button type="submit" disabled={sending || (mode === 'write' && count <= 100)} className={`rounded-xl px-4 py-2 font-bold text-white disabled:opacity-50 ${mode === 'delete' ? 'bg-rose-700' : 'bg-indigo-600'}`}>
            {sending ? '正在核验…' : mode === 'delete' ? '确认删除' : slug ? '核验并保存' : '核验并发布'}
          </button>
        </form>
      )}
      {status && <p role="status" className="mt-2">{status}</p>}
    </div>
  );
}
