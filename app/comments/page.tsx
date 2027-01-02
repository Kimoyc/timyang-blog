import type { Metadata } from 'next';
import PageTransition from '../../components/PageTransition';
import { siteConfig } from '../../siteConfig';
import CommentBoard from './CommentBoard';

export const metadata: Metadata = {
  alternates: { canonical: "/comments" },
  description: "汇聚全站文章、说说与访客的留言，欢迎在这里留下你的足迹。",
  title: `留言墙 | ${siteConfig.title}`,
};

export default function CommentsPage() {
  return (
    <div className="min-h-[calc(100dvh-var(--site-dock-height))] pb-16">
      <PageTransition>
        <main className="mx-auto w-full max-w-4xl px-4 pt-28 sm:px-8 md:pt-32">
          <h1 className="mb-2 flex items-center gap-2.5 text-3xl font-black tracking-widest text-slate-900 dark:text-white">
            <span className="h-7 w-1.5 rounded-full bg-gradient-to-b from-indigo-400 to-purple-400" aria-hidden="true" />
            留言墙
          </h1>
          <p className="mb-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            全站文章、说说与访客留言都汇聚于此，留下一句话再走吧。
          </p>
          <section id="messages" className="scroll-mt-24">
            <CommentBoard />
          </section>
        </main>
      </PageTransition>
    </div>
  );
}
