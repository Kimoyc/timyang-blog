import Link from 'next/link';
import { articleDateToTimestamp, formatArticleDate } from '../lib/articleDate';
import type { SiteMoment } from '../lib/siteData';
import type { WallPhotoSummary } from '../lib/photosStore';

export default function LatestMoments({ moments = [], photos = [] }: { moments?: SiteMoment[]; photos?: WallPhotoSummary[] }) {
  const latest = [
    ...moments.map((moment) => ({
      href: `/moments#moment-${encodeURIComponent(moment.id)}`,
      content: moment.content,
      image: moment.images[0],
      date: moment.date,
    })),
    ...photos.map((photo) => ({
      href: `/moments#photo-${encodeURIComponent(photo.id)}`,
      content: photo.caption,
      image: photo.url,
      date: photo.createdAt ? new Date(photo.createdAt).toISOString() : '',
    })),
  ].sort((a, b) => articleDateToTimestamp(b.date) - articleDateToTimestamp(a.date)).slice(0, 3);

  return (
    <div className="flex h-full min-h-[360px] lg:min-h-[460px] w-full flex-col rounded-3xl border border-white/40 bg-white/40 p-5 shadow-xl backdrop-blur-md transition-colors duration-700 dark:border-white/10 dark:bg-slate-800/50 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-xl font-black sm:text-2xl tracking-widest text-slate-900 dark:text-white">
            <span className="h-4 w-1 rounded-full bg-purple-500"></span>
            说说
          </h3>
        </div>
        <Link href="/moments" className="shrink-0 text-xs font-bold text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-300">
          查看全部 →
        </Link>
      </div>

      {latest.length === 0 ? (
        <p className="flex flex-1 items-center justify-center py-8 text-sm font-bold text-slate-500 dark:text-slate-400">还没有说说</p>
      ) : (
        <ul className="flex flex-1 flex-col gap-3">
          {latest.map(({ href, content, image, date }) => (
            <li key={href}>
              <Link href={href} className="group flex min-h-24 items-center gap-4 rounded-2xl border border-white/40 bg-white/35 p-4 transition-all duration-300 hover:border-purple-300/60 hover:bg-white/65 dark:border-white/10 dark:bg-slate-900/30 dark:hover:border-purple-400/30 dark:hover:bg-slate-900/60">
                {image && <img src={image} alt="说说配图" loading="lazy" className="size-16 shrink-0 sm:size-20 rounded-lg object-cover" />}
                <div className="min-w-0">
                  <p className="line-clamp-3 whitespace-pre-wrap text-sm sm:text-base font-semibold leading-relaxed text-slate-700 [overflow-wrap:anywhere] transition-colors group-hover:text-purple-600 dark:text-slate-200 dark:group-hover:text-purple-300">
                    {content || '分享了照片'}
                  </p>
                  {date && <time className="mt-1 block text-[10px] font-bold text-slate-400" dateTime={date}>{formatArticleDate(date)}</time>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
