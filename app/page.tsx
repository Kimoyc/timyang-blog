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
import ActivityFeed from '../components/ActivityFeed';
import LatestMoments from '../components/LatestMoments';
import DanmakuBackground from '../components/DanmakuBackground';

export const metadata = { alternates: { canonical: "/" } };

function formatUpdateTime(dateString: string) {
  if (!dateString || dateString === '1970-01-01') return '刚刚更新';
  const normalized = formatArticleDate(dateString);
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(normalized);
  if (!match) return dateString;
  const [, year, month, day, hours, mins] = match;
  if (hours === '00' && mins === '00') return `${year}.${month}.${day}`;
  return `${year}.${month}.${day} ${hours}:${mins}`;
}

export default async function Home() {
  await connection();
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
      <div className="min-h-screen relative pb-10">
        <PageTransition>
          {/* 🌟 调整整体容器的内边距，适应手机端更小的屏幕 */}
          <div className="w-full max-w-6xl mx-auto mt-24 sm:mt-28 px-4 sm:px-6 lg:px-10 relative z-10">
            <SearchBar posts={allPosts} />

            <main className="flex flex-col gap-6 w-full mt-6">
              {/* 第一行：个人信息 + 播放器 */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
                {/* 手机上占满1列，电脑上占7列 */}
                <div className="col-span-1 lg:col-span-7 flex flex-col">
                    <ProfileCard postCount={allPosts.length} momentCount={momentCount} photoCount={realPhotoCount}/>
                </div>
                {/* 手机上占满1列，电脑上占5列 */}
                <div className="col-span-1 lg:col-span-5 flex flex-col">
                    <CloudPlayer/>
                </div>
              </div>

              {/* 第二行：按顶部导航顺序排列：动态 → 说说（含照片）→ 文章 */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">

                {/* 动态 */}
                <div className="col-span-1 lg:col-span-8 min-w-0 flex flex-col min-h-[300px]">
                  <ActivityFeed activities={latestActivities} compact />
                </div>

                {/* 说说与照片 */}
                <div className="col-span-1 lg:col-span-4 min-w-0 flex flex-col min-h-[300px]">
                  <LatestMoments moments={allMoments} photos={wallPhotos} />
                </div>

                {/* 文章 */}
                <div className="col-span-1 lg:col-span-8 flex flex-col min-h-[300px]">
                  <LatestPostsList posts={allPosts} />
                </div>

                {/* 主题切换 */}
                <div className="col-span-1 lg:col-span-4 flex flex-col min-h-[160px]">
                  <ThemeToggleBlock />
                  </div>
              </div>

              {/* 每日选刊：位于首页内容矩阵下方 */}
              <DailyBriefing />

              {/* 底部数据面板 */}
              <div className="w-full mt-4"><SiteDashboard/></div>
            </main>
          </div>
        </PageTransition>
      </div>
    </ToastProvider>
  );
}
