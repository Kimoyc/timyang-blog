import { getBindings } from './momentsStore';

type Database = NonNullable<Awaited<ReturnType<typeof getBindings>>['COMMENTS_DB']>;

export async function withArticleEdits<T>(db: Database, query: () => Promise<T>) {
  try {
    return await query();
  } catch (error) {
    if (!/no such table:\s*(?:main\.)?article_edits\b/i.test(String(error))) throw error;
    await db.batch([db.prepare('CREATE TABLE IF NOT EXISTS article_edits (slug TEXT PRIMARY KEY NOT NULL, content TEXT NOT NULL)')]);
    return query();
  }
}
