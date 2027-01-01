import type { Metadata } from 'next';
import { connection } from 'next/server';
import PageTransition from '../../components/PageTransition';
import ActivityFeed from '../../components/ActivityFeed';
import { siteConfig } from '../../siteConfig';
import { getSiteActivity } from '../../lib/siteData';
import CommentBoard from './CommentBoard';

export const metadata: Metadata = {
  alternates: { canonical: "/comments" },
  description: "浏览最近的说说、文章和访客留言。",
  title: `动态 | ${siteConfig.title}`,
};

export default async function CommentsPage() {
  await connection();
  let activities: Awaited<ReturnType<typeof getSiteActivity>> = [];
  try {
    activities = await getSiteActivity(0);
  } catch (error) {
    console.error('读取最近动态失败', error);
  }

  return (
    <div className="min-h-[calc(100dvh-var(--site-dock-height))] pb-16">
      <PageTransition>
        <main className="mx-auto w-full max-w-4xl px-4 pt-28 sm:px-8 md:pt-32">
          <h1 className="mb-2 text-3xl font-black tracking-widest text-slate-900 dark:text-white">动态</h1>
          <p className="mb-6 text-sm font-medium text-slate-600 dark:text-slate-300">我最近的说说、文章和大家的留言。</p>
          <div className="grid divide-y divide-slate-500/20 rounded-2xl border border-white/60 bg-white/75 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <ActivityFeed
              title="说说动态"
              href="/moments"
              items={activities.filter(item => item.type !== 'post').slice(0, 3)}
              empty="暂无说说。"
            />
            <ActivityFeed
              title="文章动态"
              href="/articles"
              items={activities.filter(item => item.type === 'post').slice(0, 3)}
              empty="暂无文章。"
            />
          </div>
          <section id="messages" className="mt-8 scroll-mt-24">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-black tracking-wider text-slate-900 dark:text-white">
              <span className="h-5 w-1 rounded-full bg-indigo-500"></span>
              访客留言
            </h2>
            <CommentBoard />
          </section>
        </main>
      </PageTransition>
    </div>
  );
}
