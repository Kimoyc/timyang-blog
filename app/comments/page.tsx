import type { Metadata } from 'next';
import Navbar from '../../components/Navbar';
import PageTransition from '../../components/PageTransition';
import { siteConfig } from '../../siteConfig';
import CommentBoard from './CommentBoard';

export const metadata: Metadata = {
  title: `博客动态 | ${siteConfig.title}`,
};

export default function CommentsPage() {
  return (
    <div className="min-h-screen pb-16">
      <Navbar />
      <PageTransition>
        <main className="mx-auto w-full max-w-3xl px-4 pt-28 sm:px-8 md:pt-32">
          <h1 className="mb-2 text-3xl font-black tracking-widest text-slate-900 dark:text-white">博客动态</h1>
          <p className="mb-6 text-sm font-medium text-slate-600 dark:text-slate-300">说说、文章与博客的最新评论都汇集在这里。</p>
          <CommentBoard />
        </main>
      </PageTransition>
    </div>
  );
}
