'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { articleLength } from '../../lib/articleLength';
import { preparePhoto } from '../../lib/preparePhoto';

export default function ArticleEditor({ slug, source = '', initialTags = [], initialDescription = '', currentCover, pinned = false }: {
  slug?: string;
  source?: string;
  initialTags?: string[];
  initialDescription?: string;
  currentCover?: string;
  pinned?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<'write' | 'delete' | 'pin' | null>(null);
  const [content, setContent] = useState(source);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');
  const count = articleLength(content);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const deleting = mode === 'delete';
    const changingPin = mode === 'pin';
    const writing = mode === 'write';
    if (sending || (writing && count <= 100)) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get('title') ?? '');
    const tags = String(data.get('tags') ?? '').split(/[,，、]/).map((tag) => tag.trim()).filter(Boolean);
    const description = String(data.get('description') ?? '').trim();
    const field = form.elements.namedItem('pin') as HTMLInputElement;
    const pin = field.value;
    field.value = '';
    setSending(true);
    setStatus('');
    try {
      const file = data.get('cover');
      let cover: string | undefined;
      if (writing && file instanceof File && file.size) {
        if (file.size > 20_000_000) throw new Error('请选择一张不超过 20 MB 的封面。');
        const { blob } = await preparePhoto(file);
        cover = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',')[1]);
          reader.onerror = () => reject(new Error('封面读取失败，请重试。'));
          reader.readAsDataURL(blob);
        });
      }
      const query = slug ? new URLSearchParams({ slug }) : new URLSearchParams({ title });
      if (changingPin) query.set('pinned', String(!pinned));
      const response = await fetch(`/api/articles?${query}`, {
        method: changingPin ? 'PUT' : deleting ? 'DELETE' : slug ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Editor-Pin': pin },
        body: writing ? JSON.stringify({ content, tags, cover, description }) : undefined,
      });
      const result = await response.json();
      if (!response.ok || !result.slug) throw new Error(result.error || '发布失败，请重试。');
      setMode(null);
      if (deleting) {
        router.replace('/articles');
        router.refresh();
      } else if (slug) {
        setStatus(changingPin ? (result.pinned ? '文章已置顶。' : '已取消置顶。') : '文章已保存。');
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
      {slug && <button type="button" aria-expanded={mode === 'pin'} disabled={sending} onClick={() => { setMode(mode === 'pin' ? null : 'pin'); setStatus(''); }} className="ml-2 rounded-xl bg-indigo-500/10 px-3 py-2 font-semibold text-indigo-700 dark:text-indigo-300">
        {pinned ? '取消置顶' : '置顶文章'}
      </button>}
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
              封面图片（可选）
              {currentCover && <img src={currentCover} alt="当前文章封面" className="mt-2 h-20 w-32 rounded-lg object-cover" />}
              <input type="file" name="cover" accept="image/*" className="mt-2 block w-full rounded-xl bg-white/80 p-3 dark:bg-slate-950/60" />
              <span className="mt-1 block text-xs font-normal">支持从手机相册选择照片，会自动压缩为 JPG 后上传。</span>
            </label>
            <label className="block font-semibold">
              标签
              <input name="tags" defaultValue={initialTags.join('，')} placeholder="日常，随笔" maxLength={168} className="mt-2 block w-full rounded-xl bg-white/80 p-3 dark:bg-slate-950/60" />
              <span className="mt-1 block text-xs font-normal">用逗号分隔，最多 8 个。</span>
            </label>
            <label className="block font-semibold">
              文章描述
              <textarea name="description" required maxLength={300} rows={2} defaultValue={initialDescription} placeholder="用一小段话概括这篇文章…" className="mt-2 block w-full rounded-xl bg-white/80 p-3 dark:bg-slate-950/60" />
              <span className="mt-1 block text-xs font-normal">最多 300 字，会显示在文章列表、首页和搜索结果中。</span>
            </label>
            <label className="block font-semibold">
            正文（Markdown）
            <textarea value={content} onChange={(event) => setContent(event.target.value)} rows={14} className="mt-2 block w-full rounded-xl bg-white/80 p-3 font-mono dark:bg-slate-950/60" />
            </label>
            <p>{count} 字，须超过 100 字（空白不计）</p>
          </> : mode === 'delete' && <p>确认删除后，这篇文章将从公开页面移除。</p>}
          <label className="block font-semibold">
            编辑密码
            <input name="pin" type="password" inputMode="numeric" autoComplete="off" required pattern="[0-9]{6}" maxLength={6} className="mt-2 block w-full max-w-xs rounded-xl bg-white/80 p-3 dark:bg-slate-950/60" />
          </label>
          <button type="submit" disabled={sending || (mode === 'write' && count <= 100)} className={`rounded-xl px-4 py-2 font-bold text-white disabled:opacity-50 ${mode === 'delete' ? 'bg-rose-700' : 'bg-indigo-600'}`}>
            {sending ? '正在核验…' : mode === 'pin' ? (pinned ? '确认取消置顶' : '确认置顶') : mode === 'delete' ? '确认删除' : slug ? '核验并保存' : '核验并发布'}
          </button>
        </form>
      )}
      {status && <p role="status" className="mt-2">{status}</p>}
    </div>
  );
}
