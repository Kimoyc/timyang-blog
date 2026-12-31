import { articleLength } from '../../../lib/articleLength';
import contentFiles from '../../../workers-content.json';
import { withArticleEdits, withPublishedArticles } from '../../../lib/articleEdits';
import { getBindings, verifyEditorPin } from '../../../lib/momentsStore';

async function mutateArticle(request: Request, action: 'publish' | 'edit' | 'delete') {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return Response.json({ error: '请在本站发布文章。' }, { status: 403 });
  }
  const parameters = new URL(request.url).searchParams;
  const title = parameters.get('title')?.trim() ?? '';
  const slug = parameters.get('slug') ?? '';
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
  const reader = action === 'delete' ? undefined : request.body?.getReader();
  try {
    while (reader) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 256_000) {
        await reader.cancel();
        return Response.json({ error: '正文超过 256 KB。' }, { status: 413 });
      }
      content += decoder.decode(value, { stream: true });
    }
    content += decoder.decode();
  } catch {
    return Response.json({ error: '正文上传中断，请重试。' }, { status: 400 });
  }
  if (action !== 'delete' && articleLength(content) <= 100) {
    return Response.json({ error: '正文必须超过 100 字，空白不计。' }, { status: 400 });
  }

  try {
    const { COMMENTS_DB: db, editorPin } = await getBindings();
    if (!db) return Response.json({ error: '文章编辑服务暂不可用。' }, { status: 503 });
    const rejection = await verifyEditorPin(db, request.headers.get('x-editor-pin') ?? '', editorPin);
    if (rejection) return rejection;
    if (action !== 'publish') {
      const removed = await withPublishedArticles(db, () => db.prepare(
        'SELECT slug FROM removed_articles WHERE slug = ?',
      ).bind(slug).first());
      const exists = isFile || await withPublishedArticles(db, () => db.prepare(
        'SELECT slug FROM published_articles WHERE slug = ?',
      ).bind(slug).first());
      if (!exists || removed) return Response.json({ error: '找不到文章。' }, { status: 404 });
      if (action === 'delete') {
        await db.prepare('INSERT OR IGNORE INTO removed_articles (slug) VALUES (?) RETURNING slug').bind(slug).first();
      } else if (isFile) {
        await withArticleEdits(db, () => db.prepare(
          'INSERT INTO article_edits (slug, content) VALUES (?, ?) ON CONFLICT(slug) DO UPDATE SET content = excluded.content RETURNING slug',
        ).bind(slug, content).first());
      } else {
        await db.prepare('UPDATE published_articles SET content = ? WHERE slug = ? RETURNING slug').bind(content, slug).first();
      }
      return Response.json({ slug });
    }
    const newSlug = `article-${crypto.randomUUID()}`;
    await withPublishedArticles(db, () => db.prepare(
      'INSERT INTO published_articles (slug, title, content, date) VALUES (?, ?, ?, ?) RETURNING slug',
    ).bind(newSlug, title, content, new Date().toISOString()).first());
    return Response.json({ slug: newSlug }, { status: 201 });
  } catch (error) {
    console.error('Unable to save article edit', error);
    return Response.json({ error: '文章暂时无法保存，请稍后重试。' }, { status: 503 });
  }
}

export function POST(request: Request) { return mutateArticle(request, 'publish'); }
export function PATCH(request: Request) { return mutateArticle(request, 'edit'); }
export function DELETE(request: Request) { return mutateArticle(request, 'delete'); }
