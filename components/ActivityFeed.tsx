import Link from 'next/link';
import { formatArticleDate } from '../lib/articleDate';

type Preview = {
  id: string;
  href: string;
  title: string;
  date: string;
  author?: string;
};

export default function ActivityFeed({ title, href, items, empty }: {
  title: string;
  href: string;
  items: Preview[];
  empty: string;
}) {
  return (
    <section className="min-w-0 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
        <Link href={href} aria-label={'查看更多' + title}
          className="shrink-0 text-xs font-bold text-indigo-700 hover:underline dark:text-indigo-200">
          更多 <span aria-hidden="true">→</span>
        </Link>
      </div>
      {items.length > 0 ? (
        <ol className="space-y-2">
          {items.map(item => (
            <li key={item.id}>
              <Link href={item.href}
                className="block rounded-xl bg-white/60 px-3 py-2 text-slate-800 hover:bg-white/90 dark:bg-slate-900/40 dark:text-slate-100 dark:hover:bg-slate-900/70">
                <p className="line-clamp-2 text-sm font-semibold [overflow-wrap:anywhere]">{item.title}</p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 text-xs text-slate-600 dark:text-slate-300">
                  {item.author && <span className="truncate">{item.author}</span>}
                  {item.date && <time dateTime={item.date}>{formatArticleDate(item.date)}</time>}
                </div>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="py-2 text-sm text-slate-600 dark:text-slate-300">{empty}</p>
      )}
    </section>
  );
}
