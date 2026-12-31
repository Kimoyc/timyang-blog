import fs from "../workers-content-fs";
import path from 'path';
import matter from 'gray-matter';
import Link from 'next/link';
import { connection } from 'next/server';
import { getPublishedArticles } from '../lib/articleEdits';
import { articleDateToTimestamp, formatArticleDate } from '../lib/articleDate';
import { getWallPhotoCount } from '../lib/photosStore';
import { getMomentsSnapshot } from '../lib/momentsStore';

import Navbar from '../components/Navbar';
import DailyBriefing from '../components/DailyBriefing';
import PageTransition from '../components/PageTransition';
import SearchBar from '../components/SearchBar';
import { siteConfig } from '../siteConfig';
import CloudPlayer from '../components/CloudPlayer';
import ThemeToggleBlock from '../components/ThemeToggleBlock';
import ProfileCard from '../components/ProfileCard';
import SiteDashboard from '../components/SiteDashboard';
import { albums } from '../data/albums';
import LyricBar from '../components/LyricBar';
import { ToastProvider } from '../components/ToastProvider';

import LatestPostsList from '../components/LatestPostsList';
import LatestComments from '../components/LatestComments';
import LatestMoments from '../components/LatestMoments';
import DanmakuBackground from '../components/DanmakuBackground';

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
    const { published, removed, metadata } = await getPublishedArticles();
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
      if (!extra) return post;
      return {
        ...post,
        cover: extra.cover ?? post.cover,
        description: extra.description || post.description || '',
        tags: extra.tags.length ? extra.tags : (post.tags ?? []),
      };
    });
    allPosts.sort((a, b) => articleDateToTimestamp(b.date) - articleDateToTimestamp(a.date) || b.slug.localeCompare(a.slug));
  } catch (error) {
    console.error('读取在线发布文章失败', error);
  }
  const latestPosts = allPosts.slice(0, 3);

  let wallPhotoCount = 0;
  try {
    wallPhotoCount = await getWallPhotoCount();
  } catch (error) {
    console.error('读取照片墙数量失败', error);
  }
  const realPhotoCount = albums.reduce((total, album) => total + album.photos.length, 0) + wallPhotoCount;
  const latestAlbum = albums.length > 0 ? albums[0] : { id: '', title: '照片墙', description: '查看摄影', cover: siteConfig.photoWallImage, date: '' };

  let allMoments: any[] = [];
  try {
    const fileMoments = new Map<string, any>();
    for (const dir of [path.join(process.cwd(), 'posts', 'moments'), path.join(process.cwd(), 'moments')]) {
      if (fs.existsSync(dir)) {
        for (const fileName of fs.readdirSync(dir).filter((file: string) => file.endsWith('.md'))) {
          const fullPath = path.join(dir, fileName);
          const { data, content } = matter(fs.readFileSync(fullPath, 'utf8'));
          const id = `file-${fileName.replace(/\.md$/, '')}`;
          fileMoments.set(id, { id, date: data.date || '1970-01-01', content: content.trim(), location: data.location || '' });
        }
      }
    }
    const snapshot = await getMomentsSnapshot();
    if (snapshot) {
      const removed = new Set(snapshot.removedIds);
      allMoments = [...[...fileMoments.values()].filter((moment) => !removed.has(moment.id)), ...snapshot.moments];
    } else {
      allMoments = [...fileMoments.values()];
    }
    allMoments.sort((a, b) => articleDateToTimestamp(b.date) - articleDateToTimestamp(a.date));
  } catch (error) {
    console.error('读取说说数据失败', error);
  }
  const momentCount = allMoments.length;
  const latestMoments = allMoments.slice(0, 3);

  return (
    <ToastProvider>
      <div className="min-h-screen relative pb-10">
        <Navbar />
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

              {/* 歌词栏 */}
              <div className="w-full mt-[-10px]"><LyricBar/></div>

              {/* 第二行：按顶部导航顺序排列：博客动态 → 说说 → 照片墙 → 文章 */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">

                {/* 博客动态 */}
                <div className="col-span-1 lg:col-span-4 flex flex-col min-h-[300px]">
                  <LatestComments />
                </div>

                {/* 说说 */}
                <div className="col-span-1 lg:col-span-4 flex flex-col min-h-[300px]">
                  <LatestMoments moments={latestMoments} />
                </div>

                {/* 照片墙 */}
                <div className="col-span-1 lg:col-span-4 flex flex-col min-h-[300px]">
                  <Link href="/photowall" className="relative flex h-full min-h-[300px] w-full flex-col overflow-hidden rounded-3xl border border-white/40 bg-white/40 shadow-xl backdrop-blur-md transition-all duration-700 hover:scale-[1.02] group dark:border-white/10 dark:bg-slate-800/50">
                    <img src={latestAlbum.cover} className="absolute inset-0 h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105" alt={latestAlbum.title}/>
                    <div className="absolute inset-0 bg-black/30 transition-colors duration-500 group-hover:bg-black/10 dark:bg-black/50"></div>
                    <div className="absolute bottom-5 left-5 right-5">
                      <h3 className="mb-1 text-2xl font-bold text-white underline decoration-pink-400 sm:text-3xl">{latestAlbum.title}</h3>
                      <p className="line-clamp-1 text-sm text-white/90 sm:text-base">{latestAlbum.description}</p>
                    </div>
                  </Link>
                </div>

                {/* 文章 */}
                <div className="col-span-1 lg:col-span-8 flex flex-col min-h-[300px]">
                  <LatestPostsList posts={latestPosts} />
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
