import fs from '../workers-content-fs';
import path from 'path';
import matter from 'gray-matter';
import { getPublishedArticles } from './articleEdits';
import { getMomentsSnapshot } from './momentsStore';
import { getWallPhotos, type WallPhotoSummary } from './photosStore';
import { articleDateToTimestamp } from './articleDate';

export type SiteMoment = {
  id: string;
  date: string;
  content: string;
  location: string;
  images: string[];
};

export type ActivityItem = {
  id: string;
  type: 'moment' | 'post' | 'photo';
  date: string;
  title: string;
  excerpt?: string;
  href: string;
};

export async function getSiteMoments(): Promise<SiteMoment[]> {
  let moments: SiteMoment[] = [];
  try {
    const fileMoments = new Map<string, SiteMoment>();
    for (const dir of [path.join(process.cwd(), 'posts', 'moments'), path.join(process.cwd(), 'moments')]) {
      if (!fs.existsSync(dir)) continue;
      for (const fileName of fs.readdirSync(dir).filter((file) => file.endsWith('.md'))) {
        const { data, content } = matter(fs.readFileSync(path.join(dir, fileName), 'utf8'));
        const id = `file-${fileName.replace(/\.md$/, '')}`;
        fileMoments.set(id, {
          id,
          date: data.date || '1970-01-01',
          content: content.trim(),
          location: data.location || '',
          images: Array.isArray(data.images) ? data.images.filter((item: unknown): item is string => typeof item === 'string') : [],
        });
      }
    }
    const snapshot = await getMomentsSnapshot();
    if (snapshot) {
      const removed = new Set(snapshot.removedIds);
      const published = snapshot.moments.map((moment) => ({
        ...moment,
        location: moment.location || '',
        images: [] as string[],
      }));
      moments = [...[...fileMoments.values()].filter((moment) => !removed.has(moment.id)), ...published];
    } else {
      moments = [...fileMoments.values()];
    }
  } catch (error) {
    console.error('读取说说数据失败', error);
  }
  return moments.sort((a, b) => articleDateToTimestamp(b.date) - articleDateToTimestamp(a.date));
}

export function buildActivities(
  posts: { slug: string; title: string; date: string; description?: string }[],
  moments: SiteMoment[],
  photos: WallPhotoSummary[],
): ActivityItem[] {
  const activities: ActivityItem[] = [];
  for (const moment of moments) {
    const content = moment.content.trim();
    activities.push({
      id: `moment-${moment.id}`,
      type: 'moment',
      date: moment.date,
      title: content || '发布了一条说说',
      excerpt: content,
      href: `/moments#moment-${encodeURIComponent(moment.id)}`,
    });
  }
  for (const post of posts) {
    activities.push({
      id: `post-${post.slug}`,
      type: 'post',
      date: post.date,
      title: post.title || '无标题文章',
      excerpt: post.description || '',
      href: `/posts/${encodeURIComponent(post.slug)}`,
    });
  }
  for (const photo of photos) {
    activities.push({
      id: `photo-${photo.id}`,
      type: 'photo',
      date: photo.createdAt ? new Date(photo.createdAt).toISOString() : '',
      title: photo.caption || '分享了一张照片',
      href: `/moments#photo-${encodeURIComponent(photo.id)}`,
    });
  }
  return activities.sort((a, b) => articleDateToTimestamp(b.date) - articleDateToTimestamp(a.date));
}

export async function getSiteActivity(limit = 30) {
  const [moments, photos] = await Promise.all([getSiteMoments(), getWallPhotos()]);
  let posts: { slug: string; title: string; date: string; description?: string }[] = [];
  try {
    const postsDirectory = path.join(process.cwd(), 'posts');
    if (fs.existsSync(postsDirectory)) {
      for (const fileName of fs.readdirSync(postsDirectory).filter((file) => file.endsWith('.md'))) {
        const { data } = matter(fs.readFileSync(path.join(postsDirectory, fileName), 'utf8'));
        posts.push({
          slug: fileName.replace(/\.md$/, ''),
          title: data.title || '',
          date: data.date || '1970-01-01',
          description: data.description || '',
        });
      }
    }
    const { published, removed, metadata } = await getPublishedArticles();
    posts = posts.filter(({ slug }) => !removed.has(slug));
    posts.push(...published.map((article) => ({
      slug: article.slug,
      title: article.title,
      date: article.date,
      description: '',
    })));
    posts = posts.map((post) => ({
      ...post,
      description: metadata.get(post.slug)?.description || post.description || '',
    }));
  } catch (error) {
    console.error('读取文章动态失败', error);
  }
  const activities = buildActivities(posts, moments, photos);
  return limit > 0 ? activities.slice(0, limit) : activities;
}
