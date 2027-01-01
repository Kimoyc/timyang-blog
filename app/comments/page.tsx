import type { Metadata } from 'next';
import { connection } from 'next/server';
import PageTransition from '../../components/PageTransition';
import { siteConfig } from '../../siteConfig';
import { getSiteActivity } from '../../lib/siteData';
import CommentBoard from './CommentBoard';

export const metadata: Metadata = {
  alternates: { canonical: "/comments" },
  description: "浏览全站动态、访客评论、说说与文章，留下你的想法。",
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
    <div className="min-h-screen pb-16">
      <PageTransition>
        <main className="mx-auto w-full max-w-4xl px-4 pt-28 sm:px-8 md:pt-32">
          <h1 className="mb-2 text-3xl font-black tracking-widest text-slate-900 dark:text-white">动态</h1>
          <p className="mb-6 text-sm font-medium text-slate-600 dark:text-slate-300">我最近的说说、文章和大家的留言。</p>
          <CommentBoard activities={activities} />
        </main>
      </PageTransition>
    </div>
  );
}
