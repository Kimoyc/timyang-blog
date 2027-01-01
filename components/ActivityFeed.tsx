import Link from 'next/link';
import { formatArticleDate } from '../lib/articleDate';

type Preview = {
  id: string;
  href: string;
  title: string;
  date: string;
  author?: string;
};

export default function ActivityFeed({ title, href, items, empty, compactOnMobile = false }: {
  title: string;
  href: string;
  items: Preview[];
  empty: string;
  compactOnMobile?: boolean;
}) {
  return (
    <section className={compactOnMobile ? "home-activity-row grid min-w-0 grid-cols-[2.25rem_minmax(0,1fr)] gap-1.5 p-1.5 sm:block sm:p-4" : "min-w-0 p-4"}>
      <div className={compactOnMobile ? "home-activity-label flex flex-col items-center justify-center gap-0.5 sm:mb-3 sm:flex-row sm:justify-between sm:gap-2" : "mb-3 flex items-center justify-between gap-2"}>
        <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
        <Link href={href} aria-label={'查看更多' + title}
          className="shrink-0 text-xs font-bold text-indigo-700 hover:underline dark:text-indigo-200">
          <span className={compactOnMobile ? "hidden sm:inline" : undefined}>更多 </span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
      {items.length > 0 ? (
        <ol className={compactOnMobile ? "home-activity-items grid min-w-0 grid-cols-2 gap-1 sm:block sm:space-y-2" : "space-y-2"}>
          {items.map(item => (
            <li key={item.id} className={compactOnMobile ? "min-w-0 only:col-span-2" : undefined}>
              <Link href={item.href}
                className={`rounded-lg sm:rounded-xl bg-white/60 text-slate-800 hover:bg-white/90 dark:bg-slate-900/40 dark:text-slate-100 dark:hover:bg-slate-900/70 ${compactOnMobile ? "home-activity-item flex h-full flex-col justify-center px-1.5 py-1 sm:block sm:h-auto sm:px-3 sm:py-2" : "block px-3 py-2"}`}>
                <p className={compactOnMobile ? "home-activity-item-title truncate text-xs font-semibold sm:line-clamp-2 sm:whitespace-normal sm:text-sm sm:[overflow-wrap:anywhere]" : "line-clamp-2 text-sm font-semibold [overflow-wrap:anywhere]"}>{item.title}</p>
                <div className={`mt-1 flex-wrap items-center justify-between gap-x-2 text-xs text-slate-600 dark:text-slate-300 ${compactOnMobile ? "hidden sm:flex" : "flex"}`}>
                  {item.author && <span className="truncate">{item.author}</span>}
                  {item.date && <time dateTime={item.date}>{formatArticleDate(item.date)}</time>}
                </div>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="self-center px-1.5 py-2 text-xs text-slate-600 dark:text-slate-300 sm:px-0 sm:text-sm">{empty}</p>
      )}
    </section>
  );
}
