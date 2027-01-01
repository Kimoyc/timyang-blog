import fs from "../../workers-content-fs";
import path from 'path';
import matter from 'gray-matter';
import PageTransition from '../../components/PageTransition';
import { siteConfig } from '../../siteConfig';
import TimelineClient from '../../components/TimelineClient';
import { connection } from 'next/server';
import { getPublishedArticles } from '../../lib/articleEdits';
import { articleDateToTimestamp } from '../../lib/articleDate';
// 🌟 1. 引入 ToastProvider 喵！
import { ToastProvider } from '../../components/ToastProvider';

export const metadata = {
  alternates: { canonical: "/articles" },
  description: "按时间和标签浏览 Kimoyc 的学习笔记与个人文章。",
  title: "文章 | " + siteConfig.title,
};

export default async function ArticlesPage() {
  await connection();
  const postsDirectory = path.join(process.cwd(), 'posts');
  let posts: any[] = [];
  let tagCounts: Record<string, number> = {};

  try {
    if (fs.existsSync(postsDirectory)) {
      const fileNames = fs.readdirSync(postsDirectory).filter(f => f.endsWith('.md'));

      fileNames.forEach(fileName => {
        const slug = fileName.replace(/\.md$/, '');
        const fullPath = path.join(postsDirectory, fileName);

        const fileContents = fs.readFileSync(fullPath, 'utf8');
        const { data } = matter(fileContents);

        const postTags = data.tags && Array.isArray(data.tags) ? data.tags : ['未分类'];

        posts.push({
          slug,
          title: data.title || '无标题',
          date: data.date || '1970-01-01',
          description: data.description || '',
          tags: postTags,
          cover: data.cover || siteConfig.defaultPostCover,
        });
      });

      posts.sort((a, b) => {
        const dateDiff = articleDateToTimestamp(b.date) - articleDateToTimestamp(a.date);
        return dateDiff !== 0 ? dateDiff : b.slug.localeCompare(a.slug);
      });
    }
  } catch(e) {
    console.error("读取文章列表失败", e);
  }

  try {
    const { published, removed, metadata } = await getPublishedArticles();
    posts = posts.filter(({ slug }) => !removed.has(slug));
    for (const article of published) {
      posts.push({
        ...article, description: '', tags: ['未分类'], cover: siteConfig.defaultPostCover,
      });
    }
    posts = posts.map((post) => {
      const extra = metadata.get(post.slug);
      if (!extra) return post;
      return { ...post, cover: extra.cover ?? post.cover, tags: extra.tags.length ? extra.tags : ['未分类'], description: extra.description || post.description || '' };
    });
    posts.sort((a, b) => articleDateToTimestamp(b.date) - articleDateToTimestamp(a.date) || b.slug.localeCompare(a.slug));
  } catch (error) {
    console.error('读取在线发布文章失败', error);
  }

  for (const post of posts) {
    for (const tag of post.tags) tagCounts[tag] = (tagCounts[tag] || 0) + 1;
  }
  const tagsArray = Object.keys(tagCounts)
    .map(name => ({ name, count: tagCounts[name] }))
    .sort((a, b) => b.count - a.count);

  return (
    // 🌟 2. 在最外层用 ToastProvider 包裹整个页面
    <ToastProvider>
      <div className="min-h-[calc(100dvh-var(--site-dock-height))] relative pb-32">
        <PageTransition>
          <TimelineClient posts={posts} tags={tagsArray} />
        </PageTransition>
      </div>
    </ToastProvider>
  );
}
