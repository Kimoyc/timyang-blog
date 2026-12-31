import { getBindings } from './momentsStore';

type Database = NonNullable<Awaited<ReturnType<typeof getBindings>>['COMMENTS_DB']>;
export type PublishedArticle = { slug: string; title: string; content: string; date: string };

export async function withArticleEdits<T>(db: Database, query: () => Promise<T>) {
  try {
    return await query();
  } catch (error) {
    if (!/no such table:\s*(?:main\.)?article_edits\b/i.test(String(error))) throw error;
    await db.batch([db.prepare('CREATE TABLE IF NOT EXISTS article_edits (slug TEXT PRIMARY KEY NOT NULL, content TEXT NOT NULL)')]);
    return query();
  }
}

export async function withPublishedArticles<T>(db: Database, query: () => Promise<T>) {
  try {
    return await query();
  } catch (error) {
    if (!/no such table:\s*(?:main\.)?(published_articles|removed_articles)\b/i.test(String(error))) throw error;
    await db.batch([
      db.prepare('CREATE TABLE IF NOT EXISTS published_articles (slug TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL, date TEXT NOT NULL)'),
      db.prepare('CREATE TABLE IF NOT EXISTS removed_articles (slug TEXT PRIMARY KEY NOT NULL)'),
    ]);
    return query();
  }
}

export async function getPublishedArticles() {
  const { COMMENTS_DB: db } = await getBindings();
  if (!db) return { published: [], removed: new Set<string>() };
  const [posts, removed] = await withPublishedArticles(db, () => Promise.all([
    db.prepare('SELECT slug, title, date FROM published_articles ORDER BY date DESC').all<Omit<PublishedArticle, 'content'>>(),
    db.prepare('SELECT slug FROM removed_articles').all<{ slug: string }>(),
  ]));
  const removedSlugs = new Set(removed.results.map(({ slug }) => slug));
  return { published: posts.results.filter(({ slug }) => !removedSlugs.has(slug)), removed: removedSlugs };
}
