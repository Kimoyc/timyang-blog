"use client";

import { useState, useMemo, useEffect, useRef, type FormEvent } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { MapPin, Clock, Sparkles, Search, ArrowDownAZ, ArrowUpZA, ChevronLeft, ChevronRight, Ghost, Plus, X } from 'lucide-react';
import TargetEngagement from '../../components/TargetEngagement';
import type { WallPhotoSummary } from '../../lib/photosStore';
import WallPhotoImage from '../../components/WallPhotoImage';
import { articleDateToTimestamp } from '../../lib/articleDate';
import type { SiteMoment } from '../../lib/siteData';
import { preparePhoto } from '../../lib/preparePhoto';

function timeAgo(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffInSeconds < 60) return '刚刚';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} 分钟前`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} 小时前`;
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
}

const publishField = 'mt-2 w-full rounded-xl border border-slate-200 bg-white/85 px-3 py-2 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-white/10 dark:bg-slate-900/80';
const maxDraftImages = 9;

export default function MomentList({ moments, photos = [], authorName, avatarUrl }: {
  moments: SiteMoment[];
  photos?: WallPhotoSummary[];
  authorName: string;
  avatarUrl: string;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [lightbox, setLightbox] = useState<{ images: string[], index: number } | null>(null);
  const [published, setPublished] = useState<SiteMoment[]>([]);
  const [draftImages, setDraftImages] = useState<{ file: File; url: string }[]>([]);
  const previewUrls = useRef(new Set<string>());
  const [editing, setEditing] = useState(false);
  const [sending, setSending] = useState(false);
  const [publishStatus, setPublishStatus] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const urls = previewUrls.current;
    return () => { urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, []);

  function addImages(files: File[]) {
    if (!files.length) return;
    if (draftImages.length + files.length > maxDraftImages) {
      setPublishStatus('最多添加 9 张图片。');
      return;
    }
    if (files.some((file) => file.size === 0 || file.size > 20_000_000)) {
      setPublishStatus('请选择不超过 20 MB 的图片。');
      return;
    }
    const entries = files.map((file) => {
      const url = URL.createObjectURL(file);
      previewUrls.current.add(url);
      return { file, url };
    });
    setDraftImages([...draftImages, ...entries]);
    setPublishStatus('');
  }

  function removeImage(url: string) {
    URL.revokeObjectURL(url);
    previewUrls.current.delete(url);
    setDraftImages((images) => images.filter((image) => image.url !== url));
  }

  async function deleteEntry(event: FormEvent<HTMLFormElement>, id: string, kind: 'moment' | 'photo') {
    event.preventDefault();
    if (sending) return;
    const pinField = event.currentTarget.elements.namedItem('pin') as HTMLInputElement;
    const pin = pinField.value;
    pinField.value = '';
    setSending(true);
    setDeleteError('');
    setPublishStatus('');
    try {
      const response = kind === 'photo' ? await fetch(`/api/photos?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'X-Editor-Pin': pin },
      }) : await fetch('/api/moments', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, pin }),
      });
      const result = await response.json();
      if (!response.ok) {
        setDeleteError(result.error || '删除失败，请稍后重试。');
        return;
      }
      setDeletedIds((previous) => [...previous, id]);
      setDeletingId(null);
      setPublishStatus(kind === 'photo' ? '照片已删除。' : '说说已删除。');
    } catch {
      setDeleteError('删除失败，请稍后重试。');
    } finally {
      setSending(false);
    }
  }

  async function publishMoment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    if (!String(data.get('content') ?? '').trim() && !draftImages.length) {
      setPublishStatus('写点文字或添加一张图片再发布。');
      return;
    }
    const pinField = form.elements.namedItem('pin') as HTMLInputElement;
    pinField.value = '';
    setSending(true);
    setPublishStatus('');
    try {
      for (const [index, { file }] of draftImages.entries()) {
        const { blob } = await preparePhoto(file);
        data.append('images', blob, `photo-${index + 1}.jpg`);
      }
      const response = await fetch('/api/moments', {
        method: 'POST',
        body: data,
      });
      const result = await response.json();
      if (!response.ok || !result.moment) {
        setPublishStatus(result.error || '发布失败，请稍后重试。');
        return;
      }
      setPublished((previous) => [result.moment, ...previous.filter((moment) => moment.id !== result.moment.id)]);
      setSearchQuery('');
      setSortOrder('desc');
      form.reset();
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
      setDraftImages([]);
      setEditing(false);
      setPublishStatus('说说已发布。');
    } catch (error) {
      setPublishStatus(error instanceof Error ? error.message : '发布失败，请稍后重试。');
    } finally {
      setSending(false);
    }
  }

  const processedMoments = useMemo(() => {
    let result = [...(moments ?? []), ...published].filter(({ id }) => !deletedIds.includes(id));

    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      result = result.filter(m =>
        (m.content || '').toLowerCase().includes(query) ||
        (m.location || '').toLowerCase().includes(query)
      );
    }

    return result;
  }, [moments, published, deletedIds, searchQuery]);

  const processedPhotos = useMemo(() => {
    let result = photos.filter(({ id }) => !deletedIds.includes(id));
    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      result = result.filter((photo) => (photo.caption || '').toLowerCase().includes(query));
    }
    return result;
  }, [photos, deletedIds, searchQuery]);

  const feedItems = useMemo(() => {
    const items = [
      ...processedMoments.map((moment) => ({
        kind: 'moment' as const,
        id: moment.id,
        data: moment,
        timestamp: articleDateToTimestamp(moment.date || ''),
      })),
      ...processedPhotos.map((photo) => ({
        kind: 'photo' as const,
        id: photo.id,
        data: photo,
        timestamp: Number(photo.createdAt) || 0,
      })),
    ];
    return items.sort((a, b) => (sortOrder === 'desc' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp));
  }, [processedMoments, processedPhotos, sortOrder]);

  const nextImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!lightbox) return;
    setLightbox({ ...lightbox, index: (lightbox.index + 1) % lightbox.images.length });
  };

  const prevImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!lightbox) return;
    setLightbox({ ...lightbox, index: (lightbox.index - 1 + lightbox.images.length) % lightbox.images.length });
  };

  const renderImages = (images?: string[]) => {
    if (!images || images.length === 0) return null;
    const count = images.length;

    if (count === 1) {
      return (
        <div className="mt-4 md:mt-8 flex justify-start sm:justify-center w-full">
          <div onClick={() => setLightbox({ images, index: 0 })} className="max-w-[80%] sm:max-w-[280px] overflow-hidden rounded-xl md:rounded-2xl border border-slate-200/50 dark:border-white/10 shadow-lg md:shadow-xl cursor-zoom-in group">
            <img src={images[0]} alt="moment" className="w-full h-auto max-h-[300px] md:max-h-[400px] object-contain group-hover:scale-105 transition-transform duration-500" />
          </div>
        </div>
      );
    }

    const columns = count === 4 ? 2 : 3;
    const maxWidth = count === 4 ? '210px' : '320px';

    return (
      <div className="w-full flex justify-start sm:justify-center mt-4 md:mt-8">
        <div className="grid gap-1.5 md:gap-2 sm:mx-auto" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)`, width: '100%', maxWidth: maxWidth }}>
          {images.slice(0, 9).map((src, idx) => {
            const isLastVisible = idx === 8 && count > 9;
            return (
              <div key={idx} onClick={() => setLightbox({ images, index: idx })} className="group relative aspect-square overflow-hidden rounded-lg md:rounded-xl bg-slate-200/20 dark:bg-slate-700/20 border border-slate-200/50 dark:border-white/10 cursor-zoom-in">
                <img src={src} alt="moment" className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                {isLastVisible && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white backdrop-blur-[2px]">
                    <span className="text-lg md:text-xl font-black">+{count - 9}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderDelete = (id: string, kind: 'moment' | 'photo') => (
    <>
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          disabled={sending}
          aria-expanded={deletingId === id}
          onClick={() => { setDeletingId(deletingId === id ? null : id); setDeleteError(''); }}
          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/10 disabled:opacity-50 dark:text-rose-300"
        >
          {deletingId === id ? '取消删除' : kind === 'photo' ? '删除照片' : '删除说说'}
        </button>
      </div>
      {deletingId === id && (
        <form className="mt-2 border-t border-slate-200/60 pt-4 text-sm dark:border-white/10" onSubmit={(event) => deleteEntry(event, id, kind)}>
          <label className="block max-w-xs font-semibold text-slate-800 dark:text-slate-100">
            {kind === 'photo' ? '输入编辑密码以删除这张照片' : '输入编辑密码以删除这条说说'}
            <input className={publishField} name="pin" type="password" inputMode="numeric" autoComplete="off" required pattern="[0-9]{6}" maxLength={6} />
          </label>
          <button type="submit" disabled={sending} className="mt-3 rounded-xl bg-rose-700 px-4 py-2 font-bold text-white hover:bg-rose-800 disabled:opacity-50">
            {sending ? '正在核验…' : '确认删除'}
          </button>
          {deleteError && <p role="alert" className="mt-2 text-rose-700 dark:text-rose-300">{deleteError}</p>}
        </form>
      )}
    </>
  );

  const renderMomentCard = (moment: SiteMoment) => (
    <motion.div
      key={moment.id}
      id={`moment-${moment.id}`}
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.4, type: 'spring', stiffness: 100 }}
      className="flex flex-col bg-white/60 dark:bg-slate-800/50 backdrop-blur-xl rounded-3xl md:rounded-[40px] shadow-lg md:shadow-xl border border-white/40 dark:border-white/10 p-5 md:p-10 transition-shadow hover:shadow-2xl overflow-hidden relative group w-full scroll-mt-28"
    >
      <div className="flex items-center gap-3 md:gap-4 mb-4 md:mb-8 pb-4 md:pb-6 border-b border-slate-200/50 dark:border-slate-700/50 relative">
        <div className="w-10 h-10 md:w-14 md:h-14 shrink-0 rounded-xl md:rounded-2xl overflow-hidden shadow-sm md:shadow-md border-2 border-white dark:border-slate-700">
          <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
        </div>
        <div className="flex flex-col">
          <h3 className="text-base md:text-lg font-black text-[#576b95] dark:text-[#7f99cc] tracking-wide">{authorName}</h3>
          <div className="flex items-center gap-1.5 md:gap-2 text-[10px] md:text-[11px] text-slate-400 font-bold mt-0.5 md:mt-1"><Clock size={10} className="md:w-3 md:h-3" /> {timeAgo(moment.date)}</div>
        </div>
      </div>

      <p className="text-slate-800 dark:text-slate-200 text-[14px] md:text-[16px] leading-relaxed whitespace-pre-wrap font-medium break-words">{moment.content}</p>

      {renderImages(moment.images)}

      <div className="mt-5 md:mt-10 flex items-center justify-between">
        <div className="min-w-0 flex-1 pr-2">
          {moment.location && (
            <span className="inline-flex items-center gap-1 md:gap-1.5 text-[9px] md:text-[11px] font-bold px-2 md:px-3 py-1 md:py-1.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 max-w-full truncate border border-indigo-500/10">
              {/* 🌟 就是这里！shrink-0 已经乖乖放进 className 里面了 */}
              <MapPin size={10} className="md:w-3 md:h-3 shrink-0" />
              <span className="truncate">{moment.location}</span>
            </span>
          )}
        </div>
      </div>
      {renderDelete(moment.id, 'moment')}
      <TargetEngagement targetType="moment" targetId={moment.id} targetTitle={moment.content} />
    </motion.div>
  );

  const renderPhotoCard = (photo: WallPhotoSummary) => (
    <motion.div
      key={`photo-${photo.id}`}
      id={`photo-${photo.id}`}
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.4, type: 'spring', stiffness: 100 }}
      className="flex flex-col bg-white/60 dark:bg-slate-800/50 backdrop-blur-xl rounded-3xl md:rounded-[40px] shadow-lg md:shadow-xl border border-white/40 dark:border-white/10 p-5 md:p-8 transition-shadow hover:shadow-2xl overflow-hidden relative group w-full scroll-mt-28"
    >
      <div className="flex items-center gap-3 md:gap-4 mb-4 md:mb-6 pb-4 md:pb-5 border-b border-slate-200/50 dark:border-slate-700/50 relative">
        <div className="w-10 h-10 md:w-14 md:h-14 shrink-0 rounded-xl md:rounded-2xl overflow-hidden shadow-sm md:shadow-md border-2 border-white dark:border-slate-700">
          <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
        </div>
        <div className="flex flex-col">
          <h3 className="text-base md:text-lg font-black text-[#576b95] dark:text-[#7f99cc] tracking-wide">{authorName}</h3>
          <div className="flex items-center gap-1.5 md:gap-2 text-[10px] md:text-[11px] text-slate-400 font-bold mt-0.5 md:mt-1">
            <Clock size={10} className="md:w-3 md:h-3" />
            {photo.createdAt ? timeAgo(new Date(photo.createdAt).toISOString()) : '照片'}
          </div>
        </div>
      </div>

      {photo.caption && <p className="text-slate-800 dark:text-slate-200 text-[14px] md:text-[16px] leading-relaxed whitespace-pre-wrap font-medium break-words">{photo.caption}</p>}

      <div className="mt-4 md:mt-6 flex justify-start sm:justify-center">
        <button type="button" onClick={() => setLightbox({ images: [photo.url], index: 0 })} className="block w-full max-w-[420px] overflow-hidden rounded-xl md:rounded-2xl border border-slate-200/50 dark:border-white/10 shadow-lg cursor-zoom-in group/photo">
          <WallPhotoImage photo={photo} />
        </button>
      </div>

      {renderDelete(photo.id, 'photo')}
      <TargetEngagement targetType="photo" targetId={photo.id} targetTitle={photo.caption} />
    </motion.div>
  );

  return (
    <div className="w-[95%] md:w-[90%] max-w-6xl mx-auto py-6 md:py-10 mt-24 md:mt-28 relative z-10 flex-1 flex flex-col min-h-[85vh]">

      <div className="mb-8 md:mb-14 text-center relative">
        <motion.h1 initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-2 md:mb-4 tracking-tighter">生活动态</motion.h1>
        <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium italic opacity-80 flex items-center justify-center gap-1.5 md:gap-2">
          <Sparkles size={12} className="md:w-3.5 md:h-3.5 text-indigo-500" /> “ 说说与照片，记录生活里的每个瞬间 ”
        </p>
      </div>

      <div className="mb-10 md:mb-16 flex flex-col items-center gap-5 md:gap-8">
        <button
          type="button"
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-indigo-700"
          aria-expanded={editing}
          aria-controls="moment-editor"
          disabled={sending}
          onClick={() => { setEditing(!editing); setPublishStatus(''); }}
        >
          {editing ? '收起编辑器' : '发布说说'}
        </button>
        <form
          id="moment-editor"
          hidden={!editing}
          onSubmit={publishMoment}
          className="w-full max-w-lg rounded-2xl border border-white/50 bg-white/75 p-5 text-sm text-slate-800 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-slate-800/70 dark:text-slate-100"
        >
          <label className="block font-semibold">
            正文
            <textarea className={publishField} name="content" placeholder="这一刻的想法…" rows={4} maxLength={2000} disabled={sending} />
          </label>
          <div className="mt-3 grid max-w-72 grid-cols-3 gap-2">
            {draftImages.map(({ url }, index) => (
              <div key={url} className="relative aspect-square">
                <img src={url} alt={`待发布图片 ${index + 1}`} className="size-full rounded-lg object-cover" />
                <button type="button" disabled={sending} onClick={() => removeImage(url)} aria-label={`移除第 ${index + 1} 张图片`} className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-black/70 text-white">
                  <X size={15} />
                </button>
              </div>
            ))}
            {draftImages.length < maxDraftImages && (
              <label className="relative grid aspect-square cursor-pointer place-items-center rounded-lg border border-dashed border-slate-400 bg-slate-500/5 text-slate-500 focus-within:ring-2 focus-within:ring-indigo-500">
                <Plus size={25} aria-hidden="true" />
                <input type="file" accept="image/*" multiple disabled={sending} aria-label="添加图片（最多 9 张）" className="absolute inset-0 size-full cursor-pointer opacity-0" onChange={(event) => {
                  addImages(Array.from(event.currentTarget.files ?? []));
                  event.currentTarget.value = '';
                }} />
              </label>
            )}
          </div>
          <label className="mt-4 block font-semibold">
            编辑密码
            <input className={publishField} name="pin" type="password" inputMode="numeric" autoComplete="off" required pattern="[0-9]{6}" maxLength={6} placeholder="6 位数字" />
          </label>
          <button type="submit" disabled={sending} className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-700 disabled:opacity-50">
            {sending ? '正在发布…' : '发布'}
          </button>
        </form>
        {publishStatus && <p role="status" className="rounded-xl bg-white/75 px-4 py-2 text-sm text-slate-700 dark:bg-slate-800/75 dark:text-slate-200">{publishStatus}</p>}
        <div className="relative w-full max-w-lg group px-2 md:px-0">
          <Search className="w-5 h-5 md:w-6 md:h-6 absolute left-6 md:left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors z-20 pointer-events-none" />
          <input type="text" placeholder="搜寻说说或照片..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl border border-white/40 dark:border-white/5 rounded-xl md:rounded-2xl px-5 md:px-6 py-3 md:py-4 pl-12 md:pl-14 text-sm md:text-base text-slate-800 dark:text-white shadow-lg md:shadow-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-medium relative z-10" />
        </div>

        <div className="flex bg-white/50 dark:bg-slate-800/50 p-1 md:p-1.5 rounded-xl md:rounded-2xl border border-white/50 dark:border-white/10 shadow-sm relative z-10">
          <button onClick={() => setSortOrder('desc')} className={`flex items-center gap-1.5 md:gap-2 px-4 md:px-6 py-1.5 md:py-2 rounded-lg md:rounded-xl text-[10px] md:text-xs font-black transition-all duration-300 ${sortOrder === 'desc' ? 'bg-indigo-500 text-white shadow-md md:shadow-lg scale-105' : 'text-slate-500 hover:text-indigo-500'}`}>
            <ArrowDownAZ size={12} className="md:w-3.5 md:h-3.5"/> 最新
          </button>
          <button onClick={() => setSortOrder('asc')} className={`flex items-center gap-1.5 md:gap-2 px-4 md:px-6 py-1.5 md:py-2 rounded-lg md:rounded-xl text-[10px] md:text-xs font-black transition-all duration-300 ${sortOrder === 'asc' ? 'bg-indigo-500 text-white shadow-md md:shadow-lg scale-105' : 'text-slate-500 hover:text-indigo-500'}`}>
            <ArrowUpZA size={12} className="md:w-3.5 md:h-3.5"/> 最早
          </button>
        </div>
      </div>

      <LayoutGroup>
        {feedItems.length > 0 ? (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 md:gap-7 pb-32">
            <AnimatePresence mode='popLayout'>
              {feedItems.map((item) => item.kind === 'moment' ? renderMomentCard(item.data) : renderPhotoCard(item.data))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center py-12 md:py-24 min-h-[300px] md:min-h-[450px]">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center text-center px-6 md:px-10 py-12 md:py-20 bg-white/40 dark:bg-slate-800/30 backdrop-blur-3xl rounded-[32px] md:rounded-[50px] border border-white/30 dark:border-white/10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] max-w-lg w-full mx-auto">
              <div className="w-16 h-16 md:w-24 md:h-24 bg-indigo-500/10 rounded-2xl md:rounded-3xl flex items-center justify-center mb-6 md:mb-8 relative">
                <div className="absolute inset-0 bg-indigo-500/20 blur-2xl rounded-full animate-pulse"></div>
                <Ghost size={32} className="md:w-12 md:h-12 text-indigo-500 relative z-10" strokeWidth={1.5} />
              </div>
              <h2 className="text-xl md:text-3xl font-black text-slate-900 dark:text-white mb-2 md:mb-4 tracking-tight">{searchQuery ? "没找到相关记忆" : "朋友圈空空如也"}</h2>
              <p className="text-slate-500 dark:text-slate-400 font-medium text-sm md:text-lg leading-relaxed px-2 md:px-4">{searchQuery ? `尝试精简你的搜索词，或者换个心情再次出发。` : `还没有记录下任何生活碎片呢。`}</p>
            </motion.div>
          </div>
        )}
      </LayoutGroup>

      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-slate-950/98 backdrop-blur-xl flex items-center justify-center cursor-pointer overflow-hidden"
            onClick={() => setLightbox(null)}
          >
            {lightbox.images.length > 1 && (
              <>
                <button className="absolute left-4 md:left-12 w-10 h-10 md:w-14 md:h-14 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-all z-50 border border-white/5 backdrop-blur-md" onClick={prevImg}><ChevronLeft size={24} className="md:w-9 md:h-9"/></button>
                <button className="absolute right-4 md:right-12 w-10 h-10 md:w-14 md:h-14 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-all z-50 border border-white/5 backdrop-blur-md" onClick={nextImg}><ChevronRight size={24} className="md:w-9 md:h-9"/></button>
              </>
            )}
            <motion.div key={lightbox.index} initial={{ opacity: 0, scale: 0.9, x: 50 }} animate={{ opacity: 1, scale: 1, x: 0 }} exit={{ opacity: 0, scale: 0.9, x: -50 }} className="relative w-full h-full flex flex-col items-center justify-center p-4 md:p-12 pointer-events-none">
              <img src={lightbox.images[lightbox.index]} className="max-w-full max-h-[75vh] md:max-h-[85vh] object-contain rounded-2xl shadow-[0_0_80px_rgba(0,0,0,0.5)] border border-white/10 pointer-events-auto" alt="fullscreen" />
              <div className="absolute bottom-8 md:bottom-10 px-4 md:px-5 py-1.5 md:py-2 rounded-full bg-white/10 backdrop-blur-md text-white/90 text-[10px] md:text-xs font-black tracking-widest border border-white/10">
                {lightbox.index + 1} / {lightbox.images.length}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
