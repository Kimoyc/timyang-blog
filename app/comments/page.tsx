import type { Metadata } from 'next';
import Navbar from '../../components/Navbar';
import PageTransition from '../../components/PageTransition';
import { siteConfig } from '../../siteConfig';
import CommentBoard from './CommentBoard';

export const metadata: Metadata = {
  title: `评论 | ${siteConfig.title}`,
};

export default function CommentsPage() {
  return (
    <div className="min-h-screen pb-16">
      <Navbar />
      <PageTransition>
        <main className="mx-auto w-full max-w-3xl px-4 pt-28 sm:px-8 md:pt-32">
          <h1 className="mb-6 text-3xl font-black tracking-widest text-slate-900 dark:text-white">评论</h1>
          <CommentBoard />
        </main>
      </PageTransition>
    </div>
  );
}
