import { getBindings } from './momentsStore';

type Database = NonNullable<Awaited<ReturnType<typeof getBindings>>['COMMENTS_DB']>;
export type PublishedArticle = { slug: string; title: string; content: string; date: string };
type ArticleMetadataRow = { slug: string; tags: string; hasCover: number; description?: string | null };
export type ArticleMetadata = { tags: string[]; cover?: string; description: string };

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
    const message = error instanceof Error ? error.message : String(error);
    if (/no such table:\s*(?:main\.)?(published_articles|removed_articles|article_metadata|pinned_articles)\b/i.test(message)) {
      await db.batch([
        db.prepare('CREATE TABLE IF NOT EXISTS published_articles (slug TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL, date TEXT NOT NULL)'),
        db.prepare('CREATE TABLE IF NOT EXISTS removed_articles (slug TEXT PRIMARY KEY NOT NULL)'),
        db.prepare("CREATE TABLE IF NOT EXISTS article_metadata (slug TEXT PRIMARY KEY NOT NULL, tags TEXT NOT NULL, cover TEXT, description TEXT NOT NULL DEFAULT '')"),
        db.prepare('CREATE TABLE IF NOT EXISTS pinned_articles (slug TEXT PRIMARY KEY NOT NULL, pinned_at INTEGER NOT NULL)'),
      ]);
      return withPublishedArticles(db, query);
    }
    if (/no such column[^:]*:\s*(?:main\.)?(?:article_metadata\.)?description\b|has no column named description/i.test(message)) {
      await db.batch([db.prepare("ALTER TABLE article_metadata ADD COLUMN description TEXT NOT NULL DEFAULT ''")]);
      return query();
    }
    throw error;
  }
}

export function articleMetadata(row: ArticleMetadataRow): ArticleMetadata {
  return {
    tags: JSON.parse(row.tags) as string[],
    cover: row.hasCover ? `/api/articles?cover=${encodeURIComponent(row.slug)}` : undefined,
    description: row.description ?? '',
  };
}

export async function getPublishedArticles() {
  const { COMMENTS_DB: db } = await getBindings();
  if (!db) return { published: [], removed: new Set<string>(), metadata: new Map<string, ArticleMetadata>(), pinned: new Map<string, number>() };
  const [posts, removed, metadata, pins] = await withPublishedArticles(db, () => Promise.all([
    db.prepare('SELECT slug, title, date FROM published_articles ORDER BY date DESC').all<Omit<PublishedArticle, 'content'>>(),
    db.prepare('SELECT slug FROM removed_articles').all<{ slug: string }>(),
    db.prepare('SELECT slug, tags, cover IS NOT NULL AS hasCover, description FROM article_metadata').all<ArticleMetadataRow>(),
    db.prepare('SELECT slug, pinned_at AS pinnedAt FROM pinned_articles').all<{ slug: string; pinnedAt: number }>(),
  ]));
  const removedSlugs = new Set(removed.results.map(({ slug }) => slug));
  return {
    published: posts.results.filter(({ slug }) => !removedSlugs.has(slug)),
    removed: removedSlugs,
    metadata: new Map(metadata.results.map((row) => [row.slug, articleMetadata(row)])),
    pinned: new Map(pins.results.map(({ slug, pinnedAt }) => [slug, pinnedAt])),
  };
}
