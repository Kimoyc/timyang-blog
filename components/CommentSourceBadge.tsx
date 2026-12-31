import Link from 'next/link';
import { Camera, FileText, MessageCircle, MessagesSquare } from 'lucide-react';

export type CommentSource = {
  targetType?: string | null;
  targetId?: string | null;
  targetTitle?: string | null;
};

export function commentSourceHref({ targetType, targetId }: CommentSource) {
  if (targetType === 'moment' && targetId) return `/moments#moment-${encodeURIComponent(targetId)}`;
  if (targetType === 'post' && targetId) return `/posts/${encodeURIComponent(targetId)}`;
  if (targetType === 'photo' && targetId) return `/photowall#photo-${encodeURIComponent(targetId)}`;
  return '/comments';
}

export default function CommentSourceBadge({ targetType, targetId, targetTitle, className = '' }: CommentSource & { className?: string }) {
  const type = targetType === 'moment' || targetType === 'post' || targetType === 'photo' ? targetType : 'general';
  const title = (targetTitle || '').replace(/\s+/g, ' ').trim();
  const label = type === 'moment'
    ? `来自说说 · ${title || '一条说说'}`
    : type === 'post'
      ? `来自文章 · ${title || targetId || '文章'}`
      : type === 'photo'
        ? `来自照片墙 · ${title || '一张照片'}`
      : '来自博客留言';
  const Icon = type === 'moment' ? MessageCircle : type === 'post' ? FileText : type === 'photo' ? Camera : MessagesSquare;

  return (
    <Link
      href={commentSourceHref({ targetType: type, targetId })}
      className={`inline-flex max-w-full items-center gap-1 rounded-full border border-indigo-500/15 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-700 transition-colors hover:bg-indigo-500/20 dark:text-indigo-300 ${className}`}
      title={label}
    >
      <Icon size={10} className="shrink-0" />
      <span className="max-w-[220px] truncate">{label}</span>
    </Link>
  );
}
