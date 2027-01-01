import { getCloudflareContext } from '@opennextjs/cloudflare';
import { cleanupOrphanedEngagement } from '../../../lib/engagementCleanup';

type Statement = {
  bind(...values: (string | number)[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
};

type Comment = {
  id: number;
  name: string;
  body: string;
  createdAt: number;
  targetType: string;
  targetId: string;
  targetTitle: string;
};
type Database = { prepare(query: string): Statement; batch(statements: Statement[]): Promise<unknown> };
type CommentInput = { name?: unknown; body?: unknown; targetType?: unknown; targetId?: unknown; targetTitle?: unknown } | null;

const selectedColumns = 'id, name, body, created_at AS createdAt, target_type AS targetType, target_id AS targetId, target_title AS targetTitle';
// Keep the site owner's explicitly removed comment off both public feeds.
const removedCommentBody = '末日铁拳心动劲舞';

async function ensureCommentTargetColumns(db: Database) {
  const { results } = await db.prepare('PRAGMA table_info(comments)').all<{ name: string }>();
  const columns = new Set(results.map((column) => column.name));
  const additions: Statement[] = [];
  if (!columns.has('target_type')) additions.push(db.prepare("ALTER TABLE comments ADD COLUMN target_type TEXT NOT NULL DEFAULT 'general'"));
  if (!columns.has('target_id')) additions.push(db.prepare("ALTER TABLE comments ADD COLUMN target_id TEXT NOT NULL DEFAULT ''"));
  if (!columns.has('target_title')) additions.push(db.prepare("ALTER TABLE comments ADD COLUMN target_title TEXT NOT NULL DEFAULT ''"));
  if (additions.length > 0) await db.batch(additions);
}

async function withCommentsTable<T>(db: Database, operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/no such table:\s*(?:main\.)?comments\b/i.test(message)) {
      // Wrangler provisions an empty database on the first deployment.
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS comments (
          id INTEGER PRIMARY KEY,
          name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 30),
          body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
          target_type TEXT NOT NULL DEFAULT 'general',
          target_id TEXT NOT NULL DEFAULT '',
          target_title TEXT NOT NULL DEFAULT '',
          created_at INTEGER NOT NULL
        )`),
        db.prepare('CREATE INDEX IF NOT EXISTS comments_created_at ON comments (created_at)'),
        db.prepare('CREATE INDEX IF NOT EXISTS comments_target ON comments (target_type, target_id)'),
      ]);
      return operation();
    }
    if (/no such column:\s*(?:main\.)?(target_type|target_id|target_title)\b/i.test(message)) {
      await ensureCommentTargetColumns(db);
      return operation();
    }
    throw error;
  }
}

async function getDatabase() {
  const { env } = await getCloudflareContext({ async: true });
  return (env as typeof env & { COMMENTS_DB?: Database }).COMMENTS_DB;
}

function unavailable() {
  return Response.json({ error: '评论服务暂不可用，请稍后再试。' }, { status: 503 });
}

async function runEngagementCleanup(db: Database) {
  try {
    const result = await cleanupOrphanedEngagement(db);
    if (result.comments > 0 || result.likes > 0) {
      console.log(`Cleaned orphaned engagement: ${result.comments} comments, ${result.likes} likes`);
    }
  } catch (error) {
    console.error('Failed to clean orphaned engagement', error);
  }
}

export async function GET(request: Request) {
  try {
    const db = await getDatabase();
    if (!db) return unavailable();
    const params = new URL(request.url).searchParams;
    const preview = params.get('preview') === '1';
    const targetType = params.get('targetType')?.trim() ?? '';
    const targetId = params.get('targetId')?.trim() ?? '';
    if (!preview) {
      await withCommentsTable(db, () => db.prepare(
        'DELETE FROM comments WHERE trim(body) = ? RETURNING id',
      ).bind(removedCommentBody).first());
      if (!targetType || !targetId) await runEngagementCleanup(db);
    }
    const { results } = await withCommentsTable(db, () => {
      if (targetType && targetId) {
        return db.prepare(
          `SELECT ${selectedColumns} FROM comments WHERE target_type = ? AND target_id = ? AND trim(body) <> ? ORDER BY id DESC LIMIT 100`,
        ).bind(targetType, targetId, removedCommentBody).all<Comment>();
      }
      return db.prepare(
        `SELECT ${selectedColumns} FROM comments WHERE trim(body) <> ? ORDER BY id DESC LIMIT ?`,
      ).bind(removedCommentBody, preview ? 3 : 100).all<Comment>();
    });
    return Response.json({ comments: results }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Failed to load blog comments', error);
    return unavailable();
  }
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return Response.json({ error: '请从本站提交评论。' }, { status: 403 });
  }

  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return Response.json({ error: '评论格式无效。' }, { status: 415 });
  }

  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let raw = '';
  let size = 0;
  let input: CommentInput;
  try {
    if (reader) {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 8192) {
          await reader.cancel();
          return Response.json({ error: '评论太长。' }, { status: 413 });
        }
        raw += decoder.decode(value, { stream: true });
      }
    }
    input = JSON.parse(raw + decoder.decode());
  } catch {
    return Response.json({ error: '评论格式无效。' }, { status: 400 });
  }

  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  const requestedType = typeof input?.targetType === 'string' ? input.targetType.trim().toLowerCase() : 'general';
  const targetType = requestedType === 'moment' || requestedType === 'post' || requestedType === 'photo' ? requestedType : 'general';
  const targetId = targetType === 'general' ? '' : typeof input?.targetId === 'string' ? input.targetId.trim() : '';
  const rawTitle = typeof input?.targetTitle === 'string' ? input.targetTitle.replace(/\s+/g, ' ').trim() : '';
  const targetTitle = targetType === 'general' ? '博客留言' : rawTitle.slice(0, 120);
  if (!name || name.length > 30 || !body || body.length > 1000) {
    return Response.json({ error: '请填写昵称（最多 30 字）和评论（最多 1000 字）。' }, { status: 400 });
  }
  if (body === removedCommentBody) {
    return Response.json({ error: '这条评论无法发布。' }, { status: 400 });
  }
  if (targetType !== 'general' && (!targetId || targetId.length > 200 || /[\u0000-\u001F]/.test(targetId))) {
    return Response.json({ error: '评论目标无效。' }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    if (!db) return unavailable();
    const now = Date.now();
    const comment = await withCommentsTable(db, () => db.prepare(
      `INSERT INTO comments (name, body, target_type, target_id, target_title, created_at)
       SELECT ?, ?, ?, ?, ?, ?
       WHERE NOT EXISTS (
         SELECT 1 FROM comments
         WHERE created_at > ? AND name = ? AND body = ? AND target_type = ? AND target_id = ?
       ) AND (SELECT COUNT(*) FROM comments WHERE created_at > ?) < 20
       RETURNING ${selectedColumns}`,
    ).bind(
      name, body, targetType, targetId, targetTitle, now,
      now - 60_000, name, body, targetType, targetId,
      now - 60_000,
    ).first<Comment>());

    if (!comment) return Response.json({ error: '评论发送过于频繁，请稍后重试。' }, { status: 429 });
    return Response.json({ comment }, { status: 201 });
  } catch (error) {
    console.error('Failed to save a blog comment', error);
    return unavailable();
  }
}
