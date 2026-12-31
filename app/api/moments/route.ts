import { getBindings, withTables, getMomentsSnapshot, verifyEditorPin, editorPinPattern, type Moment } from '../../../lib/momentsStore';

const unavailable = () => Response.json({ error: '说说服务暂不可用。' }, { status: 503 });

export async function GET() {
  try {
    const snapshot = await getMomentsSnapshot();
    if (!snapshot) return unavailable();
    return Response.json({ moments: snapshot.moments }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Unable to read published moments', error);
    return unavailable();
  }
}

async function mutateMoment(request: Request, deleting: boolean) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return Response.json({ error: '请在本站操作说说。' }, { status: 403 });
  }
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return Response.json({ error: '请求格式无效。' }, { status: 415 });
  }

  let input: { pin?: unknown; content?: unknown; location?: unknown; id?: unknown } | null;
  try {
    const reader = request.body?.getReader();
    const decoder = new TextDecoder();
    let size = 0;
    let raw = '';
    if (reader) {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 16_384) {
          await reader.cancel();
          return Response.json({ error: '说说内容过长。' }, { status: 413 });
        }
        raw += decoder.decode(value, { stream: true });
      }
    }
    input = JSON.parse(raw + decoder.decode());
  } catch {
    return Response.json({ error: '请求格式无效。' }, { status: 400 });
  }

  const pin = typeof input?.pin === 'string' ? input.pin : '';
  const content = typeof input?.content === 'string' ? input.content.trim() : '';
  const location = typeof input?.location === 'string' ? input.location.trim() : '';
  const id = typeof input?.id === 'string' ? input.id : '';
  const fileId = id.startsWith('file-') ? id.slice(5) : '';
  const isPublishedId = /^published-[a-f0-9-]{36}$/.test(id);
  if (deleting && (!editorPinPattern.test(pin) || (!isPublishedId && (!fileId || fileId.length > 255)))) {
    return Response.json({ error: '说说编号或六位数字编辑密码无效。' }, { status: 400 });
  }
  if (!deleting && (!editorPinPattern.test(pin) || !content || content.length > 2000 || location.length > 80)) {
    return Response.json({ error: '请填写正文和 6 位数字编辑密码。正文最多 2000 字，地点最多 80 字。' }, { status: 400 });
  }

  try {
    const { COMMENTS_DB: db, editorPin } = await getBindings();
    if (!db) return unavailable();
    const rejection = await verifyEditorPin(db, pin, editorPin);
    if (rejection) return rejection;

    if (deleting) {
      if (isPublishedId) {
        await db.prepare('DELETE FROM published_moments WHERE id = ? RETURNING id').bind(id).first();
      } else {
        await withTables(db, () => db.prepare(
          'INSERT OR IGNORE INTO removed_file_moments (id) VALUES (?) RETURNING id',
        ).bind(fileId).first());
      }
      return Response.json({ id });
    }

    const moment = await db.prepare(
      'INSERT INTO published_moments (id, date, content, location) VALUES (?, ?, ?, ?) RETURNING id, date, content, location',
    ).bind(`published-${crypto.randomUUID()}`, new Date().toISOString(), content, location).first<Moment>();
    return Response.json({ moment }, { status: 201 });
  } catch (error) {
    console.error('Unable to update moment', error);
    return unavailable();
  }
}

export function POST(request: Request) {
  return mutateMoment(request, false);
}

export function DELETE(request: Request) {
  return mutateMoment(request, true);
}
