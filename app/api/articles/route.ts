import { articleLength } from '../../../lib/articleLength';
import { nowArticleDate } from '../../../lib/articleDate';
import contentFiles from '../../../workers-content.json';
import { withArticleEdits, withPublishedArticles } from '../../../lib/articleEdits';
import { getBindings, verifyEditorPin } from '../../../lib/momentsStore';
import { batchDeleteTarget } from '../../../lib/engagementStore';

async function mutateArticle(request: Request, action: 'publish' | 'edit' | 'delete' | 'pin') {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return Response.json({ error: '请在本站发布文章。' }, { status: 403 });
  }
  const parameters = new URL(request.url).searchParams;
  const title = parameters.get('title')?.trim() ?? '';
  const slug = parameters.get('slug') ?? '';
  const pinned = parameters.get('pinned');
  const writing = action === 'publish' || action === 'edit';
  if (action === 'pin' && pinned !== 'true' && pinned !== 'false') {
    return Response.json({ error: '置顶状态无效。' }, { status: 400 });
  }
  const isFile = Object.hasOwn(contentFiles.posts, `${slug}.md`);
  if (action === 'publish' && (!title || title.length > 120)) {
    return Response.json({ error: '请填写标题，最多 120 字。' }, { status: 400 });
  }
  if (action !== 'publish' && !isFile && !/^article-[0-9a-f-]{36}$/.test(slug)) {
    return Response.json({ error: '找不到文章。' }, { status: 404 });
  }

  const decoder = new TextDecoder();
  let size = 0;
  let content = '';
  let tags: string[] | undefined;
  let cover: string | null = null;
  let description = '';
  const structured = request.headers.get('content-type')?.split(';')[0] === 'application/json';
  const reader = writing ? request.body?.getReader() : undefined;
  try {
    while (reader) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > (structured ? 1_750_000 : 256_000)) {
        await reader.cancel();
        return Response.json({ error: '正文或封面超出上传大小限制。' }, { status: 413 });
      }
      content += decoder.decode(value, { stream: true });
    }
    content += decoder.decode();
    if (structured && writing) {
      const input = JSON.parse(content);
      if (typeof input?.content !== 'string' || !Array.isArray(input.tags)
          || input.tags.length > 8 || input.tags.some((tag: unknown) => typeof tag !== 'string' || tag.trim().length > 20)) {
        return Response.json({ error: '最多添加 8 个标签，每个最多 20 字。' }, { status: 400 });
      }
      content = input.content;
      tags = [...new Set<string>(input.tags.map((tag: string) => tag.trim()).filter(Boolean))];
      if (input.description != null && typeof input.description !== 'string') {
        return Response.json({ error: '文章描述格式无效。' }, { status: 400 });
      }
      description = typeof input.description === 'string' ? input.description.replace(/\s+/g, ' ').trim() : '';
      if (description.length > 300) {
        return Response.json({ error: '文章描述最多 300 字。' }, { status: 400 });
      }
      if (input.cover != null) {
        if (typeof input.cover !== 'string' || input.cover.length > 1_333_336 || !/^[A-Za-z0-9+/]+={0,2}$/.test(input.cover)) {
          return Response.json({ error: '封面格式无效或超过 1 MB。' }, { status: 400 });
        }
        const image = Buffer.from(input.cover, 'base64');
        if (image.length < 4 || image.length > 1_000_000 || image.readUInt16BE(0) !== 0xffd8 || image.readUInt16BE(image.length - 2) !== 0xffd9) {
          return Response.json({ error: '封面格式无效或超过 1 MB。' }, { status: 400 });
        }
        cover = input.cover;
      }
    }
  } catch {
    return Response.json({ error: '正文上传中断，请重试。' }, { status: 400 });
  }
  if (Buffer.byteLength(content) > 256_000) {
    return Response.json({ error: '正文超过 256 KB。' }, { status: 413 });
  }
  if (writing && articleLength(content) <= 100) {
    return Response.json({ error: '正文必须超过 100 字，空白不计。' }, { status: 400 });
  }
  if (writing && structured && !description) {
    return Response.json({ error: '请填写文章描述，最多 300 字。' }, { status: 400 });
  }

  try {
    const { COMMENTS_DB: db, editorPin } = await getBindings();
    if (!db) return Response.json({ error: '文章编辑服务暂不可用。' }, { status: 503 });
    const database = db;
    const rejection = await verifyEditorPin(db, request.headers.get('x-editor-pin') ?? '', editorPin);
    if (rejection) return rejection;
    function save(statement: ReturnType<typeof database.prepare>, targetSlug: string) {
      if (!tags) return statement.first();
      return withPublishedArticles(database, () => database.batch([
        statement,
        database.prepare(`INSERT INTO article_metadata (slug, tags, cover, description) VALUES (?, ?, ?, ?)
          ON CONFLICT(slug) DO UPDATE SET tags = excluded.tags, cover = COALESCE(excluded.cover, article_metadata.cover), description = excluded.description`)
          .bind(targetSlug, JSON.stringify(tags), cover, description),
      ]));
    }
    if (action !== 'publish') {
      const removed = await withPublishedArticles(db, () => db.prepare(
        'SELECT slug FROM removed_articles WHERE slug = ?',
      ).bind(slug).first());
      const exists = isFile || await withPublishedArticles(db, () => db.prepare(
        'SELECT slug FROM published_articles WHERE slug = ?',
      ).bind(slug).first());
      if (!exists || removed) return Response.json({ error: '找不到文章。' }, { status: 404 });
      if (action === 'pin') {
        await withPublishedArticles(db, () => pinned === 'true'
          ? db.prepare(`INSERT INTO pinned_articles (slug, pinned_at)
              SELECT ?, ? WHERE NOT EXISTS (SELECT 1 FROM removed_articles WHERE slug = ?)
              ON CONFLICT(slug) DO NOTHING RETURNING slug`).bind(slug, Date.now(), slug).first()
          : db.prepare('DELETE FROM pinned_articles WHERE slug = ? RETURNING slug').bind(slug).first());
        return Response.json({ slug, pinned: pinned === 'true' });
      }
      if (action === 'delete') {
        await withPublishedArticles(db, () => batchDeleteTarget(db, 'post', slug, [
          db.prepare('INSERT OR IGNORE INTO removed_articles (slug) VALUES (?)').bind(slug),
          db.prepare('DELETE FROM pinned_articles WHERE slug = ?').bind(slug),
        ]));
      } else if (isFile) {
        const statement = db.prepare(
          'INSERT INTO article_edits (slug, content) VALUES (?, ?) ON CONFLICT(slug) DO UPDATE SET content = excluded.content RETURNING slug',
        ).bind(slug, content);
        await withArticleEdits(db, () => save(statement, slug));
      } else {
        const statement = db.prepare('UPDATE published_articles SET content = ? WHERE slug = ? RETURNING slug').bind(content, slug);
        await save(statement, slug);
      }
      return Response.json({ slug });
    }
    const newSlug = `article-${crypto.randomUUID()}`;
    const statement = db.prepare(
      'INSERT INTO published_articles (slug, title, content, date) VALUES (?, ?, ?, ?) RETURNING slug',
    ).bind(newSlug, title, content, nowArticleDate());
    await withPublishedArticles(db, () => save(statement, newSlug));
    return Response.json({ slug: newSlug }, { status: 201 });
  } catch (error) {
    console.error('Unable to save article edit', error);
    return Response.json({ error: '文章暂时无法保存，请稍后重试。' }, { status: 503 });
  }
}

export function POST(request: Request) { return mutateArticle(request, 'publish'); }
export function PATCH(request: Request) { return mutateArticle(request, 'edit'); }
export function PUT(request: Request) { return mutateArticle(request, 'pin'); }
export function DELETE(request: Request) { return mutateArticle(request, 'delete'); }

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get('cover');
  if (!slug) return new Response(null, { status: 404 });
  try {
    const { COMMENTS_DB: db } = await getBindings();
    if (!db) return new Response(null, { status: 503 });
    const row = await withPublishedArticles(db, () => db.prepare(
      'SELECT cover FROM article_metadata WHERE slug = ? AND slug NOT IN (SELECT slug FROM removed_articles)',
    ).bind(slug).first<{ cover: string | null }>());
    if (!row?.cover) return new Response(null, { status: 404 });
    return new Response(Uint8Array.from(Buffer.from(row.cover, 'base64')), {
      headers: { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Unable to read article cover', error);
    return new Response(null, { status: 503 });
  }
}
