import { getCloudflareContext } from '@opennextjs/cloudflare';

type Statement = {
  bind(...values: (string | number)[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
};

type Comment = { id: number; name: string; body: string; createdAt: number };
type Database = { prepare(query: string): Statement; batch(statements: Statement[]): Promise<unknown> };

async function withCommentsTable<T>(db: Database, operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!(error instanceof Error) || !/no such table:\s*(?:main\.)?comments\b/i.test(error.message)) throw error;
    // Wrangler provisions an empty database on the first deployment.
    await db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 30),
        body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
        created_at INTEGER NOT NULL
      )`),
      db.prepare('CREATE INDEX IF NOT EXISTS comments_created_at ON comments (created_at)'),
    ]);
    return operation();
  }
}

async function getDatabase() {
  const { env } = await getCloudflareContext({ async: true });
  return (env as typeof env & { COMMENTS_DB?: Database }).COMMENTS_DB;
}

function unavailable() {
  return Response.json({ error: '评论服务暂不可用，请稍后再试。' }, { status: 503 });
}

export async function GET() {
  try {
    const db = await getDatabase();
    if (!db) return unavailable();
    const { results } = await withCommentsTable(db, () => db.prepare(
      'SELECT id, name, body, created_at AS createdAt FROM comments ORDER BY id DESC LIMIT 50',
    ).all<Comment>());
    return Response.json({ comments: results }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Failed to load blog comments', error);
    return unavailable();
  }
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return Response.json({ error: '请从本站提交留言。' }, { status: 403 });
  }

  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return Response.json({ error: '留言格式无效。' }, { status: 415 });
  }

  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let raw = '';
  let size = 0;
  let input: { name?: unknown; body?: unknown } | null;
  try {
    if (reader) {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 8192) {
          await reader.cancel();
          return Response.json({ error: '留言太长。' }, { status: 413 });
        }
        raw += decoder.decode(value, { stream: true });
      }
    }
    input = JSON.parse(raw + decoder.decode());
  } catch {
    return Response.json({ error: '留言格式无效。' }, { status: 400 });
  }

  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  if (!name || name.length > 30 || !body || body.length > 1000) {
    return Response.json({ error: '请填写昵称（最多 30 字）和留言（最多 1000 字）。' }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    if (!db) return unavailable();
    const now = Date.now();
    const comment = await withCommentsTable(db, () => db.prepare(
      `INSERT INTO comments (name, body, created_at)
       SELECT ?, ?, ?
       WHERE NOT EXISTS (
         SELECT 1 FROM comments WHERE created_at > ? AND name = ? AND body = ?
       ) AND (SELECT COUNT(*) FROM comments WHERE created_at > ?) < 20
       RETURNING id, name, body, created_at AS createdAt`,
    ).bind(name, body, now, now - 60_000, name, body, now - 60_000).first<Comment>());

    if (!comment) return Response.json({ error: '留言发送过于频繁，请稍后重试。' }, { status: 429 });
    return Response.json({ comment }, { status: 201 });
  } catch (error) {
    console.error('Failed to save a blog comment', error);
    return unavailable();
  }
}
