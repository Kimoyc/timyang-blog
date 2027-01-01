import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { getPublishedArticles } from '../lib/articleEdits';
import { siteConfig } from '../siteConfig';
import content from '../workers-content.json';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const paths = ['/', '/comments', '/moments', '/articles', '/projects', '/music', '/about'];
  const slugs = new Set(Object.keys(content.posts).filter(file => file.endsWith('.md')).map(file => file.slice(0, -3)));
  try {
    const { published, removed } = await getPublishedArticles();
    for (const article of published) slugs.add(article.slug);
    for (const slug of removed) slugs.delete(slug);
  } catch (error) {
    console.error('无法读取在线文章索引', error);
  }
  for (const slug of slugs) paths.push('/posts/' + encodeURIComponent(slug));
  return paths.map(path => ({ url: siteConfig.url + path }));
}
