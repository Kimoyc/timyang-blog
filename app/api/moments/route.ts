import { getBindings, withTables, getMomentsSnapshot, verifyEditorPin, editorPinPattern, publishedMomentId, momentImageUrl, type Moment } from '../../../lib/momentsStore';
import { batchDeleteTarget } from '../../../lib/engagementStore';

const unavailable = () => Response.json({ error: '说说服务暂不可用。' }, { status: 503 });

const maxImages = 9;
const maxImageBytes = 1_000_000;

export async function GET(request: Request) {
  try {
    const image = new URL(request.url).searchParams.get('image');
    if (image !== null) {
      const [id, position, extra] = image.split('.');
      if (!publishedMomentId.test(id) || !/^[0-8]$/.test(position ?? '') || extra !== undefined) {
        return new Response(null, { status: 404 });
      }
      const { COMMENTS_DB: db } = await getBindings();
      if (!db) return unavailable();
      const row = await withTables(db, () => db.prepare(
        'SELECT image FROM moment_images WHERE moment_id = ? AND position = ?',
      ).bind(id, Number(position)).first<{ image: number[] | ArrayBuffer }>());
      if (!row) return new Response(null, { status: 404 });
      const bytes = row.image instanceof ArrayBuffer ? new Uint8Array(row.image) : Uint8Array.from(row.image);
      return new Response(bytes, {
        headers: { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' },
      });
    }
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
  const contentType = request.headers.get('content-type') ?? '';
  const mime = contentType.split(';')[0];
  const multipart = !deleting && mime === 'multipart/form-data';
  if (!multipart && mime !== 'application/json') {
    return Response.json({ error: '请求格式无效。' }, { status: 415 });
  }

  let input: { pin?: unknown; content?: unknown; location?: unknown; id?: unknown } | null;
  const images: ArrayBuffer[] = [];
  try {
    const reader = request.body?.getReader();
    const limit = (multipart ? maxImages * maxImageBytes : 0) + 16_384;
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let size = 0;
    if (reader) {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > limit) {
          await reader.cancel();
          return Response.json({ error: '说说内容过长。' }, { status: 413 });
        }
        chunks.push(Uint8Array.from(value));
      }
    }
    const body = new Response(new Blob(chunks), { headers: { 'Content-Type': contentType } });
    if (multipart) {
      const form = await body.formData();
      input = { pin: form.get('pin'), content: form.get('content'), location: form.get('location') };
      const files = form.getAll('images');
      if (files.length > maxImages) {
        return Response.json({ error: '最多上传 9 张图片。' }, { status: 400 });
      }
      for (const file of files) {
        if (typeof file === 'string' || file.type !== 'image/jpeg' || file.size > maxImageBytes) {
          return Response.json({ error: '请上传压缩后不超过 1 MB 的 JPEG 图片。' }, { status: 400 });
        }
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216 || bytes.at(-2) !== 255 || bytes.at(-1) !== 217) {
          return Response.json({ error: '图片格式无效。' }, { status: 400 });
        }
        images.push(buffer);
      }
    } else {
      input = await body.json();
    }
  } catch {
    return Response.json({ error: '请求格式无效。' }, { status: 400 });
  }

  const pin = typeof input?.pin === 'string' ? input.pin : '';
  const content = typeof input?.content === 'string' ? input.content.trim() : '';
  const location = typeof input?.location === 'string' ? input.location.trim() : '';
  const id = typeof input?.id === 'string' ? input.id : '';
  const fileId = id.startsWith('file-') ? id.slice(5) : '';
  const isPublishedId = publishedMomentId.test(id);
  if (deleting && (!editorPinPattern.test(pin) || (!isPublishedId && (!fileId || fileId.length > 255)))) {
    return Response.json({ error: '说说编号或六位数字编辑密码无效。' }, { status: 400 });
  }
  if (!deleting && (!editorPinPattern.test(pin) || (!content && images.length === 0) || content.length > 2000 || location.length > 80)) {
    return Response.json({ error: '请填写正文或添加图片，并输入 6 位数字编辑密码。正文最多 2000 字，地点最多 80 字。' }, { status: 400 });
  }

  try {
    const { COMMENTS_DB: db, editorPin } = await getBindings();
    if (!db) return unavailable();
    const rejection = await verifyEditorPin(db, pin, editorPin);
    if (rejection) return rejection;

    if (deleting) {
      if (isPublishedId) {
        await withTables(db, () => batchDeleteTarget(db, 'moment', id, [
          db.prepare('DELETE FROM moment_images WHERE moment_id = ?').bind(id),
          db.prepare('DELETE FROM published_moments WHERE id = ?').bind(id),
        ]));
      } else {
        await withTables(db, () => batchDeleteTarget(db, 'moment', id, [
          db.prepare('INSERT OR IGNORE INTO removed_file_moments (id) VALUES (?)').bind(fileId),
        ]));
      }
      return Response.json({ id });
    }

    const momentId = `published-${crypto.randomUUID()}`;
    const date = new Date().toISOString();
    await withTables(db, () => db.batch([
      db.prepare('INSERT INTO published_moments (id, date, content, location) VALUES (?, ?, ?, ?)').bind(momentId, date, content, location),
      ...images.map((image, position) => db.prepare(
        'INSERT INTO moment_images (moment_id, position, image) VALUES (?, ?, ?)',
      ).bind(momentId, position, image)),
    ]));
    const moment: Moment = { id: momentId, date, content, location, images: images.map((_, position) => momentImageUrl(momentId, position)) };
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
