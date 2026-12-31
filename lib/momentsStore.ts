import { getCloudflareContext } from '@opennextjs/cloudflare';

export type Moment = { id: string; date: string; content: string; location: string };
type Statement = {
  bind(...values: (string | number)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
};
type Database = { prepare(sql: string): Statement; batch(statements: Statement[]): Promise<unknown> };


export async function getBindings() {
  const { env } = await getCloudflareContext({ async: true });
  return env as typeof env & { COMMENTS_DB?: Database; MOMENTS_PUBLISH_PIN?: string };
}

export async function withTables<T>(db: Database, operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!/no such table:\s*(?:main\.)?(published_moments|moment_publish_limit|removed_file_moments)\b/i.test(String(error))) throw error;
    await db.batch([
      db.prepare('CREATE TABLE IF NOT EXISTS published_moments (id TEXT PRIMARY KEY, date TEXT NOT NULL, content TEXT NOT NULL, location TEXT NOT NULL)'),
      db.prepare('CREATE TABLE IF NOT EXISTS moment_publish_limit (id INTEGER PRIMARY KEY, window_start INTEGER NOT NULL, attempts INTEGER NOT NULL)'),
      db.prepare('CREATE TABLE IF NOT EXISTS removed_file_moments (id TEXT PRIMARY KEY NOT NULL)'),
    ]);
    return operation();
  }
}

export async function getMomentsSnapshot() {
  const { COMMENTS_DB: db } = await getBindings();
  if (!db) return null;
  const [moments, removed] = await withTables(db, () => Promise.all([
    db.prepare('SELECT id, date, content, location FROM published_moments ORDER BY date DESC').all<Moment>(),
    db.prepare('SELECT id FROM removed_file_moments').all<{ id: string }>(),
  ]));
  return { moments: moments.results, removedIds: removed.results.map(({ id }) => `file-${id}`) };
}

