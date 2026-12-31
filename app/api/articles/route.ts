import contentFiles from '../../../workers-content.json';
import { articleLength } from '../../../lib/articleLength';
import { withArticleEdits } from '../../../lib/articleEdits';
import { getBindings, verifyEditorPin } from '../../../lib/momentsStore';

export async function PATCH(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return Response.json({ error: '请在本站编辑文章。' }, { status: 403 });
  }
  const slug = new URL(request.url).searchParams.get('slug') ?? '';
  if (!Object.hasOwn(contentFiles.posts, `${slug}.md`)) {
    return Response.json({ error: '找不到文章。' }, { status: 404 });
  }
  const reader = request.body?.getReader();
  if (!reader) return Response.json({ error: '请填写正文。' }, { status: 400 });

  const decoder = new TextDecoder();
  let size = 0;
  let content = '';
  try {
    for (;;) {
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
  if (articleLength(content) <= 100) {
    return Response.json({ error: '正文必须超过 100 字，空白不计。' }, { status: 400 });
  }

  try {
    const { COMMENTS_DB: db, editorPin } = await getBindings();
    if (!db) return Response.json({ error: '文章编辑服务暂不可用。' }, { status: 503 });
    const rejection = await verifyEditorPin(db, request.headers.get('x-editor-pin') ?? '', editorPin);
    if (rejection) return rejection;
    await withArticleEdits(db, () => db.prepare(
      'INSERT INTO article_edits (slug, content) VALUES (?, ?) ON CONFLICT(slug) DO UPDATE SET content = excluded.content RETURNING slug',
    ).bind(slug, content).first());
    return Response.json({ saved: true });
  } catch (error) {
    console.error('Unable to save article edit', error);
    return Response.json({ error: '文章暂时无法保存，请稍后重试。' }, { status: 503 });
  }
}
