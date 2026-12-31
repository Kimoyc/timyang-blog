import { getCloudflareContext } from '@opennextjs/cloudflare';
import { timingSafeEqual } from 'node:crypto';

export type Moment = { id: string; date: string; content: string; location: string; images: string[] };
export const publishedMomentId = /^published-[a-f0-9-]{36}$/;

export function momentImageUrl(id: string, position: number) {
  return `/api/moments?image=${id}.${position}`;
}
type Statement = {
  bind(...values: (string | number | ArrayBuffer | null)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
};
type Database = { prepare(sql: string): Statement; batch(statements: Statement[]): Promise<unknown> };


export async function getBindings() {
  const { env } = await getCloudflareContext({ async: true });
  const bindings = env as typeof env & { COMMENTS_DB?: Database; EDITOR_PIN?: string; MOMENTS_PUBLISH_PIN?: string };
  return { COMMENTS_DB: bindings.COMMENTS_DB, editorPin: bindings.EDITOR_PIN ?? bindings.MOMENTS_PUBLISH_PIN };
}

export const editorPinPattern = /^[0-9]{6}$/;

export async function verifyEditorPin(db: Database, pin: string, configuredPin?: string) {
  if (!configuredPin || !editorPinPattern.test(configuredPin)) {
    return Response.json({ error: '站长尚未配置编辑密码。' }, { status: 503 });
  }
  if (!editorPinPattern.test(pin)) {
    return Response.json({ error: '请输入六位数字编辑密码。' }, { status: 400 });
  }
  const windowStart = Math.floor(Date.now() / 60_000) * 60_000;
  const attempt = await withTables(db, () => db.prepare(
    `INSERT INTO moment_publish_limit (id, window_start, attempts) VALUES (1, ?, 1)
     ON CONFLICT(id) DO UPDATE SET window_start = excluded.window_start,
       attempts = CASE WHEN moment_publish_limit.window_start = excluded.window_start
         THEN moment_publish_limit.attempts + 1 ELSE 1 END
     WHERE moment_publish_limit.window_start < excluded.window_start
        OR (moment_publish_limit.window_start = excluded.window_start AND moment_publish_limit.attempts < 8)
     RETURNING attempts`,
  ).bind(windowStart).first<{ attempts: number }>());
  if (!attempt) return Response.json({ error: '核验过于频繁，请稍后再试。' }, { status: 429 });
  if (!timingSafeEqual(Buffer.from(pin), Buffer.from(configuredPin))) {
    return Response.json({ error: '编辑密码不正确。' }, { status: 403 });
  }
  return null;
}

export async function withTables<T>(db: Database, operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!/no such table:\s*(?:main\.)?(published_moments|moment_publish_limit|removed_file_moments|moment_images)\b/i.test(String(error))) throw error;
    await db.batch([
      db.prepare('CREATE TABLE IF NOT EXISTS published_moments (id TEXT PRIMARY KEY, date TEXT NOT NULL, content TEXT NOT NULL, location TEXT NOT NULL)'),
      db.prepare('CREATE TABLE IF NOT EXISTS moment_publish_limit (id INTEGER PRIMARY KEY, window_start INTEGER NOT NULL, attempts INTEGER NOT NULL)'),
      db.prepare('CREATE TABLE IF NOT EXISTS removed_file_moments (id TEXT PRIMARY KEY NOT NULL)'),
      db.prepare('CREATE TABLE IF NOT EXISTS moment_images (moment_id TEXT NOT NULL, position INTEGER NOT NULL, image BLOB NOT NULL, PRIMARY KEY (moment_id, position), FOREIGN KEY (moment_id) REFERENCES published_moments(id) ON DELETE CASCADE)'),
    ]);
    return operation();
  }
}

export async function getMomentsSnapshot() {
  const { COMMENTS_DB: db } = await getBindings();
  if (!db) return null;
  const [moments, removed, attachments] = await withTables(db, () => Promise.all([
    db.prepare('SELECT id, date, content, location FROM published_moments ORDER BY date DESC').all<Omit<Moment, 'images'>>(),
    db.prepare('SELECT id FROM removed_file_moments').all<{ id: string }>(),
    db.prepare('SELECT moment_id AS id, position FROM moment_images ORDER BY moment_id, position').all<{ id: string; position: number }>(),
  ]));
  const images = new Map<string, string[]>();
  for (const { id, position } of attachments.results) {
    const urls = images.get(id) ?? [];
    urls.push(momentImageUrl(id, position));
    images.set(id, urls);
  }
  return {
    moments: moments.results.map((moment) => ({ ...moment, images: images.get(moment.id) ?? [] })),
    removedIds: removed.results.map(({ id }) => `file-${id}`),
  };
}

