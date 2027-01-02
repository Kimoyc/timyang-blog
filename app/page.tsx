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

import briefingConfig from '../data/briefingConfig.json';
import DeferredDailyBriefing from '../components/DeferredDailyBriefing';
import PageTransition from '../components/PageTransition';
import SearchBar from '../components/SearchBar';
import { siteConfig } from '../siteConfig';
import ThemeToggleBlock from '../components/ThemeToggleBlock';
import ProfileCard from '../components/ProfileCard';
import SiteDashboard from '../components/SiteDashboard';
import { ToastProvider } from '../components/ToastProvider';
import { SectionLink } from '../components/SectionLink';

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
        const { data } = matter(fs.readFileSync(fullPath, 'utf8'));
        const rawDate = data.date || '1970-01-01';
        return {
          slug: fileName.replace(/\.md$/, ''),
          title: data.title || '',
          description: data.description || '',
          cover: data.cover,
          tags: data.tags,
          date: rawDate,
          formattedDate: formatUpdateTime(rawDate)
        };
      });
    }
  } catch (e) {}
  const [onlineArticles, allMoments, wallPhotos] = await Promise.all([
    getPublishedArticles().catch(error => {
      console.error('读取在线发布文章失败', error);
      return null;
    }),
    getSiteMoments(),
    getWallPhotos(),
  ]);

  if (onlineArticles) {
    const { published, removed, metadata, pinned } = onlineArticles;
    allPosts = allPosts.filter(({ slug }) => !removed.has(slug));
    allPosts.push(...published.map((article) => ({
      ...article,
      description: '',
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
  }
  allPosts.sort((a, b) => articleDateToTimestamp(b.date) - articleDateToTimestamp(a.date) || b.slug.localeCompare(a.slug));
  // 说说时间流已合并文字说说与照片墙照片，统计时按页面实际展示的条目数计算。
  const momentCount = allMoments.length + wallPhotos.length;
  const attachedMomentPhotos = allMoments.reduce((total, moment) => total + (Array.isArray(moment.images) ? moment.images.length : 0), 0);
  const realPhotoCount = wallPhotos.length + attachedMomentPhotos;
  const searchPosts = allPosts.map(({ slug, title, description, date, tags }) => ({ slug, title, description, date, tags }));
  const activityPreviewLimit = 3;
  const counts = { post: 0, moment: 0 };
  const latestActivities = buildActivities(
    allPosts.map((post) => ({ slug: post.slug, title: post.title, date: post.date, description: post.description })),
    allMoments,
    wallPhotos,
  ).filter(item => ++counts[item.type === "post" ? "post" : "moment"] <= activityPreviewLimit);

  return (
    <ToastProvider>
      <PageTransition>
        <main className="home-sections relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-10">
          <section id="home-overview" aria-label="首页概览" tabIndex={-1}
            className="flex min-h-[calc(100dvh-var(--site-dock-height))] flex-col gap-2 pb-2 pt-[3.25rem] focus:outline-none sm:justify-center sm:gap-5 sm:pb-6 sm:pt-24 md:gap-4 md:pb-3 md:pt-20">
            <div className="mx-auto flex w-full max-w-2xl items-center gap-3">
              <div className="min-w-0 flex-1"><SearchBar posts={searchPosts} /></div>
              <ThemeToggleBlock />
            </div>

            <ProfileCard postCount={allPosts.length} momentCount={momentCount} photoCount={realPhotoCount} />

            <HomeActivity activities={latestActivities} limit={activityPreviewLimit} />

            <SectionLink href="#home-moments" className="home-section-link shrink-0 self-center">
              <ArrowDown size={13} strokeWidth={1.75} aria-hidden="true" />
              说说
            </SectionLink>
          </section>

          <section id="home-moments" aria-label="说说" tabIndex={-1}
            className="flex min-h-[calc(100dvh-var(--site-dock-height))] flex-col gap-5 border-t border-white/20 pb-6 pt-14 focus:outline-none md:pt-20">
            <LatestMoments moments={allMoments} photos={wallPhotos} />
            <SectionLink href="#home-articles" className="home-section-link shrink-0 self-center">
              <ArrowDown size={13} strokeWidth={1.75} aria-hidden="true" />
              文章
            </SectionLink>
          </section>

          <section id="home-articles" aria-label="文章" tabIndex={-1}
            className="flex min-h-[calc(100dvh-var(--site-dock-height))] flex-col gap-5 border-t border-white/20 pb-6 pt-14 focus:outline-none md:pt-20">
            <LatestPostsList posts={allPosts} />
            <SectionLink href="#home-overview" className="home-section-link shrink-0 self-center">
              <ArrowUp size={13} strokeWidth={1.75} aria-hidden="true" />
              顶部
            </SectionLink>
          </section>

          <div className="flex flex-col gap-6 pb-8 pt-4">
            {briefingConfig.display.enabled && <DeferredDailyBriefing />}
            <SiteDashboard />
          </div>
        </main>
      </PageTransition>
    </ToastProvider>
  );
}
