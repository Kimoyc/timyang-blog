'use client';

import { useRef, useState, type FormEvent } from 'react';

export type WallPhoto = { id: string; url: string; caption: string };

const field = 'mt-2 block w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm dark:border-white/10 dark:bg-slate-900/70';

async function preparePhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('浏览器无法处理这张照片。');
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.65, 0.48]) {
      const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (jpeg && jpeg.size <= 1_000_000) return jpeg;
    }
    throw new Error('照片压缩后仍超过 1 MB，请选择更小的照片。');
  } finally {
    bitmap.close();
  }
}

export default function PhotoUpload({ onPublish }: { onPublish: (photo: WallPhoto) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get('photo');
    if (!(file instanceof File) || !file.size || file.size > 20_000_000) {
      setError('请选择一张不超过 20 MB 的照片。');
      return;
    }
    const pin = String(data.get('pin') ?? '');
    (form.elements.namedItem('pin') as HTMLInputElement).value = '';
    setSending(true);
    setError('');
    try {
      const jpeg = await preparePhoto(file);
      const query = new URLSearchParams({ caption: String(data.get('caption') ?? '') });
      const response = await fetch(`/api/photos?${query}`, {
        method: 'POST',
        headers: { 'Content-Type': 'image/jpeg', 'X-Editor-Pin': pin },
        body: jpeg,
      });
      const result = await response.json();
      if (!response.ok || !result.photo) throw new Error(result.error || '照片发布失败，请重试。');
      onPublish(result.photo);
      form.reset();
      dialog.current?.close();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '照片发布失败，请重试。');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label="添加照片"
        title="添加照片"
        onClick={() => { setError(''); dialog.current?.showModal(); }}
        className="fixed right-5 bottom-24 z-40 grid size-11 place-items-center rounded-full border border-white/30 bg-indigo-600/95 text-2xl text-white shadow-lg backdrop-blur-md hover:bg-indigo-700 sm:right-8"
      >
        <span aria-hidden="true">＋</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="upload-photo-title"
        onCancel={(event) => { if (sending) event.preventDefault(); }}
        className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md rounded-3xl border border-white/50 bg-white/95 text-slate-900 shadow-2xl backdrop:bg-slate-950/65 backdrop:backdrop-blur-sm dark:border-white/10 dark:bg-slate-800 dark:text-white"
      >
        <form onSubmit={publish} className="space-y-4 p-5 sm:p-7">
          <h2 id="upload-photo-title" className="text-xl font-bold">添加照片</h2>
          <label className="block text-sm font-semibold">
            照片
            <input required type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/avif" className={field} />
          </label>
          <label className="block text-sm font-semibold">
            照片说明（可选）
            <textarea name="caption" maxLength={200} rows={3} className={field} />
          </label>
          <label className="block text-sm font-semibold">
            编辑密码
            <input required type="password" name="pin" inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6} className={field} />
          </label>
          {error && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" disabled={sending} onClick={() => dialog.current?.close()} className="rounded-xl px-4 py-2 text-sm font-semibold hover:bg-slate-500/10">取消</button>
            <button type="submit" disabled={sending} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50">{sending ? '正在发布…' : '发布照片'}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
