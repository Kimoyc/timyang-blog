import Link from 'next/link';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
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

const homePages = [
  { number: 1, href: '/', label: '概览' },
  { number: 2, href: '/?page=2', label: '说说' },
  { number: 3, href: '/?page=3', label: '文章' },
] as const;

type HomeProps = { searchParams: Promise<{ page?: string | string[] }> };
type HomePageNumber = (typeof homePages)[number]['number'];

function getHomePage(page: string | string[] | undefined): HomePageNumber {
  if (page === '2') return 2;
  if (page === '3') return 3;
  return 1;
}

export async function generateMetadata({ searchParams }: HomeProps): Promise<Metadata> {
  const page = homePages[getHomePage((await searchParams).page) - 1];
  if (page.number === 1) return { alternates: { canonical: '/' } };
  return {
    title: `${page.label} | ${siteConfig.title}`,
    alternates: { canonical: page.number === 2 ? '/moments' : '/articles' },
  };
}

function HomePageFrame({ page, children }: { page: HomePageNumber; children: ReactNode }) {
  return (
    <PageTransition>
      <main className="relative z-10 mx-auto flex min-h-svh w-full max-w-6xl flex-col gap-5 px-4 pb-8 pt-24 sm:px-6 md:gap-6 md:pt-20 lg:px-10">
        <nav aria-label="首页分页" className="mx-auto flex w-fit max-w-full gap-1 rounded-2xl border border-white/40 bg-white/60 p-1 shadow-sm dark:border-white/10 dark:bg-slate-900/80">
          {homePages.map(item => (
            <Link key={item.number} href={item.href} prefetch={false} aria-current={page === item.number ? 'page' : undefined}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-white/65 aria-[current=page]:bg-indigo-700 aria-[current=page]:text-white dark:text-slate-200 dark:hover:bg-slate-700 dark:aria-[current=page]:bg-indigo-700">
              {item.label}
            </Link>
          ))}
        </nav>
        {children}
      </main>
    </PageTransition>
  );
}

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
  const page = getHomePage((await searchParams).page);

  if (page === 2) {
    const [moments, photos] = await Promise.all([getSiteMoments(), getWallPhotos()]);
    return (
      <HomePageFrame page={page}>
        <LatestMoments moments={moments} photos={photos} />
      </HomePageFrame>
    );
  }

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

  if (page === 3) {
    return (
      <HomePageFrame page={page}>
        <LatestPostsList posts={allPosts} />
      </HomePageFrame>
    );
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
      <HomePageFrame page={page}>
        <section aria-label="首页概览" className="flex flex-1 flex-col justify-center gap-5 md:gap-6">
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
        </section>

        <details className="rounded-2xl border border-white/40 bg-white/55 px-4 py-2 dark:border-white/10 dark:bg-slate-900/75">
          <summary className="cursor-pointer py-2 text-sm font-semibold text-slate-800 dark:text-slate-100">每日选刊与站点数据</summary>
          <div className="flex flex-col gap-6 py-4">
            <DailyBriefing />
            <SiteDashboard />
          </div>
        </details>
      </HomePageFrame>
    </ToastProvider>
  );
}
