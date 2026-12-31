import type { Metadata } from 'next';
import { connection } from 'next/server';
import Navbar from '../../components/Navbar';
import PageTransition from '../../components/PageTransition';
import ActivityFeed from '../../components/ActivityFeed';
import { siteConfig } from '../../siteConfig';
import { getSiteActivity } from '../../lib/siteData';
import CommentBoard from './CommentBoard';

export const metadata: Metadata = {
  title: `动态 | ${siteConfig.title}`,
};

export default async function CommentsPage() {
  await connection();
  let activities: Awaited<ReturnType<typeof getSiteActivity>> = [];
  try {
    activities = await getSiteActivity(20);
  } catch (error) {
    console.error('读取最近动态失败', error);
  }

  return (
    <div className="min-h-screen pb-16">
      <Navbar />
      <PageTransition>
        <main className="mx-auto w-full max-w-4xl px-4 pt-28 sm:px-8 md:pt-32">
          <h1 className="mb-2 text-3xl font-black tracking-widest text-slate-900 dark:text-white">动态</h1>
          <p className="mb-6 text-sm font-medium text-slate-600 dark:text-slate-300">我最近的说说、文章和照片更新，以及大家的留言都汇集在这里。</p>
          <ActivityFeed activities={activities} />
          <section className="mt-8">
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
