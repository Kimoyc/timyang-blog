import { getCloudflareContext } from '@opennextjs/cloudflare';

type Statement = {
  bind(...values: (string | number)[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
};

type Database = { prepare(query: string): Statement; batch(statements: Statement[]): Promise<unknown> };
type LikeRow = { count: number };

const targetTypes = new Set(['moment', 'post', 'photo']);
const visitorPattern = /^[A-Za-z0-9_-]{1,80}$/;

async function getDatabase() {
  const { env } = await getCloudflareContext({ async: true });
  return (env as typeof env & { COMMENTS_DB?: Database }).COMMENTS_DB;
}

async function withLikesTable<T>(db: Database, operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!/no such table:\s*(?:main\.)?likes\b/i.test(String(error))) throw error;
    await db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS likes (
        target_type TEXT NOT NULL,
        target_id TEXT NOT NULL,
        visitor_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (target_type, target_id, visitor_id)
      )`),
      db.prepare('CREATE INDEX IF NOT EXISTS likes_target ON likes (target_type, target_id)'),
    ]);
    return operation();
  }
}

function unavailable() {
  return Response.json({ error: '点赞服务暂不可用，请稍后再试。' }, { status: 503 });
}

function validTarget(type: string | null, id: string | null): type is 'moment' | 'post' | 'photo' {
  return Boolean(type && id && targetTypes.has(type) && id.length <= 200 && !/[\u0000-\u001F]/.test(id));
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const type = params.get('type');
  const id = params.get('id')?.trim() ?? '';
  const visitor = params.get('visitor')?.trim() ?? '';
  if (!validTarget(type, id)) {
    return Response.json({ error: '点赞目标无效。' }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    if (!db) return unavailable();
    const result = await withLikesTable(db, async () => {
      const row = await db.prepare(
        'SELECT COUNT(*) AS count FROM likes WHERE target_type = ? AND target_id = ?',
      ).bind(type, id).first<LikeRow>();
      let liked = false;
      if (visitorPattern.test(visitor)) {
        const existing = await db.prepare(
          'SELECT 1 AS found FROM likes WHERE target_type = ? AND target_id = ? AND visitor_id = ?',
        ).bind(type, id, visitor).first<{ found: number }>();
        liked = Boolean(existing);
      }
      return { count: row?.count ?? 0, liked };
    });
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Unable to read likes', error);
    return unavailable();
  }
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return Response.json({ error: '请在本站点赞。' }, { status: 403 });
  }
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return Response.json({ error: '请求格式无效。' }, { status: 415 });
  }

  let input: { type?: unknown; id?: unknown; visitor?: unknown } | null;
  try {
    const raw = await request.text();
    if (raw.length > 2048) return Response.json({ error: '请求内容过长。' }, { status: 413 });
    input = JSON.parse(raw);
  } catch {
    return Response.json({ error: '请求格式无效。' }, { status: 400 });
  }

  const type = typeof input?.type === 'string' ? input.type : null;
  const id = typeof input?.id === 'string' ? input.id.trim() : '';
  const visitor = typeof input?.visitor === 'string' ? input.visitor.trim() : '';
  if (!validTarget(type, id) || !visitorPattern.test(visitor)) {
    return Response.json({ error: '点赞信息无效。' }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    if (!db) return unavailable();
    const result = await withLikesTable(db, async () => {
      const existing = await db.prepare(
        'SELECT 1 AS found FROM likes WHERE target_type = ? AND target_id = ? AND visitor_id = ?',
      ).bind(type, id, visitor).first<{ found: number }>();
      if (existing) {
        await db.prepare(
          'DELETE FROM likes WHERE target_type = ? AND target_id = ? AND visitor_id = ? RETURNING visitor_id',
        ).bind(type, id, visitor).first();
      } else {
        await db.prepare(
          'INSERT OR IGNORE INTO likes (target_type, target_id, visitor_id, created_at) VALUES (?, ?, ?, ?) RETURNING visitor_id',
        ).bind(type, id, visitor, Date.now()).first();
      }
      const row = await db.prepare(
        'SELECT COUNT(*) AS count FROM likes WHERE target_type = ? AND target_id = ?',
      ).bind(type, id).first<LikeRow>();
      return { liked: !existing, count: row?.count ?? 0 };
    });
    return Response.json(result);
  } catch (error) {
    console.error('Unable to update like', error);
    return unavailable();
  }
}
