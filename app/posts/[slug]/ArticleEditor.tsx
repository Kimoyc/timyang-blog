'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { articleLength } from '../../../lib/articleLength';

export default function ArticleEditor({ slug, source }: { slug: string; source: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState(source);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');
  const count = articleLength(content);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || count <= 100) return;
    const field = event.currentTarget.elements.namedItem('pin') as HTMLInputElement;
    const pin = field.value;
    field.value = '';
    setSending(true);
    setStatus('');
    try {
      const response = await fetch(`/api/articles?${new URLSearchParams({ slug })}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Editor-Pin': pin },
        body: content,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '保存失败，请重试。');
      setOpen(false);
      setStatus('文章已保存。');
      router.refresh();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '保存失败，请重试。');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mb-4 text-sm text-slate-700 dark:text-slate-200">
      <button type="button" aria-expanded={open} disabled={sending} onClick={() => { setOpen(!open); setStatus(''); }} className="rounded-xl bg-indigo-500/10 px-3 py-2 font-semibold text-indigo-700 dark:text-indigo-300">
        {open ? '收起编辑器' : '编辑文章'}
      </button>
      {open && (
        <form onSubmit={save} className="mt-3 space-y-3 rounded-2xl border border-white/40 bg-white/50 p-4 dark:border-white/10 dark:bg-slate-900/60">
          <label className="block font-semibold">
            正文（Markdown）
            <textarea value={content} onChange={(event) => setContent(event.target.value)} rows={14} className="mt-2 block w-full rounded-xl bg-white/80 p-3 font-mono dark:bg-slate-950/60" />
          </label>
          <p>{count} 字，须超过 100 字（空白不计）</p>
          <label className="block font-semibold">
            编辑密码
            <input name="pin" type="password" inputMode="numeric" autoComplete="off" required pattern="[0-9]{6}" maxLength={6} className="mt-2 block w-full max-w-xs rounded-xl bg-white/80 p-3 dark:bg-slate-950/60" />
          </label>
          <button type="submit" disabled={sending || count <= 100} className="rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white disabled:opacity-50">{sending ? '正在保存…' : '核验并保存'}</button>
        </form>
      )}
      {status && <p role="status" className="mt-2">{status}</p>}
    </div>
  );
}
