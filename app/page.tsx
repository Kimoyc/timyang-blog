import { ArrowDown, ArrowUp } from 'lucide-react';
import { redirect } from 'next/navigation';
import fs from "../workers-content-fs";
import path from 'path';
import matter from 'gray-matter';
import { connection } from 'next/server';
import { getPublishedArticles } from '../lib/articleEdits';
import { articleDateToTimestamp, formatArticleDate } from '../lib/articleDate';
import { getWallPhotos } from '../lib/photosStore';
import { buildActivities, getSiteMoments } from '../lib/siteData';

import DailyBriefing from '../components/DailyBriefing';
import PageTransition from '../components/PageTransition';
import SearchBar from '../components/SearchBar';
import { siteConfig } from '../siteConfig';
import CloudPlayer from '../components/CloudPlayer';
import ThemeToggleBlock from '../components/ThemeToggleBlock';
import ProfileCard from '../components/ProfileCard';
import SiteDashboard from '../components/SiteDashboard';
import { ToastProvider } from '../components/ToastProvider';

import LatestPostsList from '../components/LatestPostsList';
import HomeActivity from '../components/HomeActivity';
import LatestMoments from '../components/LatestMoments';

export const metadata = { alternates: { canonical: '/' } };

type HomeProps = { searchParams: Promise<{ page?: string | string[] }> };

function formatUpdateTime(dateString: string) {
  if (!dateString || dateString === '1970-01-01') return '刚刚更新';
  const normalized = formatArticleDate(dateString);
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(normalized);
  if (!match) return dateString;
  const [, year, month, day, hours, mins] = match;
  if (hours === '00' && mins === '00') return `${year}.${month}.${day}`;
  return `${year}.${month}.${day} ${hours}:${mins}`;
}

export default async function Home({ searchParams }: HomeProps) {
  await connection();
  const { page } = await searchParams;
  if (page === '2') redirect('/#home-moments');
  if (page === '3') redirect('/#home-articles');

  const postsDirectory = path.join(process.cwd(), 'posts');
  let allPosts: any[] = [];
  try {
    if (fs.existsSync(postsDirectory)) {
      const fileNames = fs.readdirSync(postsDirectory).filter(f => f.endsWith('.md'));
      allPosts = fileNames.map(fileName => {
        const fullPath = path.join(postsDirectory, fileName);
        const { data, content } = matter(fs.readFileSync(fullPath, 'utf8'));
        const rawDate = data.date || '1970-01-01';
        return {
          slug: fileName.replace(/\.md$/, ''),
          ...data,
          title: data.title || '',
          description: data.description || '',
          content: content || '',
          date: rawDate,
          formattedDate: formatUpdateTime(rawDate)
        };
      }).sort((a, b) => {
        const dateA = articleDateToTimestamp(a.date);
        const dateB = articleDateToTimestamp(b.date);
        if (dateB !== dateA) return dateB - dateA;
        return b.slug.localeCompare(a.slug);
      });
    }
  } catch (e) {}
  try {
    const { published, removed, metadata, pinned } = await getPublishedArticles();
    allPosts = allPosts.filter(({ slug }) => !removed.has(slug));
    allPosts.push(...published.map((article) => ({
      ...article,
      description: '',
      content: '',
      cover: siteConfig.defaultPostCover,
      formattedDate: formatUpdateTime(article.date),
    })));
    allPosts = allPosts.map((post) => {
      const extra = metadata.get(post.slug);
      return {
        ...post,
        pinnedAt: pinned.get(post.slug),
        cover: extra?.cover ?? post.cover,
        description: extra?.description || post.description || '',
        tags: extra?.tags.length ? extra.tags : (post.tags ?? []),
      };
    });
    allPosts.sort((a, b) => articleDateToTimestamp(b.date) - articleDateToTimestamp(a.date) || b.slug.localeCompare(a.slug));
  } catch (error) {
    console.error('读取在线发布文章失败', error);
  }

  const [allMoments, wallPhotos] = await Promise.all([getSiteMoments(), getWallPhotos()]);
  // 说说时间流已合并文字说说与照片墙照片，统计时按页面实际展示的条目数计算。
  const momentCount = allMoments.length + wallPhotos.length;
  const attachedMomentPhotos = allMoments.reduce((total, moment) => total + (Array.isArray(moment.images) ? moment.images.length : 0), 0);
  const realPhotoCount = wallPhotos.length + attachedMomentPhotos;
  const counts = { post: 0, moment: 0 };
  const latestActivities = buildActivities(
    allPosts.map((post) => ({ slug: post.slug, title: post.title, date: post.date, description: post.description })),
    allMoments,
    wallPhotos,
  ).filter(item => ++counts[item.type === "post" ? "post" : "moment"] <= 3);

  return (
    <ToastProvider>
      <PageTransition>
        <main className="home-sections relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-10">
          <section id="home-overview" aria-label="首页概览" tabIndex={-1}
            className="flex min-h-svh flex-col justify-center gap-5 pb-6 pt-24 focus:outline-none md:gap-6 md:pt-20">
            <div className="mx-auto flex w-full max-w-2xl items-center gap-3">
              <div className="min-w-0 flex-1"><SearchBar posts={allPosts} /></div>
              <ThemeToggleBlock />
            </div>

            <div className="grid gap-5 md:gap-6 lg:grid-cols-[7fr_5fr]">
              <div className="flex min-w-0 flex-col">
                <ProfileCard postCount={allPosts.length} momentCount={momentCount} photoCount={realPhotoCount} />
              </div>
              <div className="flex min-w-0 flex-col">
                <CloudPlayer />
              </div>
            </div>

            <HomeActivity activities={latestActivities} />

            <a href="#home-moments" className="home-section-link self-center">
              <ArrowDown size={16} aria-hidden="true" />
              继续浏览说说
            </a>
          </section>

          <section id="home-moments" aria-label="说说" tabIndex={-1}
            className="flex min-h-svh flex-col gap-5 border-t border-white/20 pb-6 pt-8 focus:outline-none md:pt-20">
            <LatestMoments moments={allMoments} photos={wallPhotos} />
            <a href="#home-articles" className="home-section-link self-center">
              <ArrowDown size={16} aria-hidden="true" />
              继续浏览文章
            </a>
          </section>

          <section id="home-articles" aria-label="文章" tabIndex={-1}
            className="flex min-h-svh flex-col gap-5 border-t border-white/20 pb-6 pt-8 focus:outline-none md:pt-20">
            <LatestPostsList posts={allPosts} />
            <a href="#home-overview" className="home-section-link self-center">
              <ArrowUp size={16} aria-hidden="true" />
              回到首页顶部
            </a>
          </section>

          <details className="mb-8 rounded-2xl border border-white/40 bg-white/55 px-4 py-2 dark:border-white/10 dark:bg-slate-900/75">
            <summary className="cursor-pointer py-2 text-sm font-semibold text-slate-800 dark:text-slate-100">每日选刊与站点数据</summary>
            <div className="flex flex-col gap-6 py-4">
              <DailyBriefing />
              <SiteDashboard />
            </div>
          </details>
        </main>
      </PageTransition>
    </ToastProvider>
  );
}
