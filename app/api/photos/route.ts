import { editorPinPattern, getBindings, verifyEditorPin } from '../../../lib/momentsStore';
import { batchDeleteTarget } from '../../../lib/engagementStore';
import { legacyThumbhashes } from '../../../lib/photosStore';

type PhotoRow = { id: string; caption: string; thumbhash?: string | null; createdAt?: number | null };
const maxPhotoBytes = 1_000_000;
const photoId = /^[a-f0-9-]{36}$/;
const thumbhashPattern = /^[A-Za-z0-9+/]+={0,2}$/;
const unavailable = () => Response.json({ error: '照片服务暂不可用，请稍后重试。' }, { status: 503 });
async function withPhotos<T>(db: NonNullable<Awaited<ReturnType<typeof getBindings>>['COMMENTS_DB']>, query: () => Promise<T>) {
  try {
    return await query();
  } catch (error) {
    const message = String(error);
    if (/no such table:\s*(?:main\.)?wall_photos\b/i.test(message)) {
      await db.batch([db.prepare(
        "CREATE TABLE IF NOT EXISTS wall_photos (id TEXT PRIMARY KEY NOT NULL, caption TEXT NOT NULL, image BLOB NOT NULL, thumbhash TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL)",
      )]);
      return query();
    }
    if (/no such column:\s*(?:main\.)?thumbhash\b/i.test(message)) {
      await db.batch([db.prepare("ALTER TABLE wall_photos ADD COLUMN thumbhash TEXT NOT NULL DEFAULT ''")]);
      return query();
    }
    throw error;
  }
}

function toPhoto({ id, caption, thumbhash, createdAt }: PhotoRow) {
  return { id, caption, url: `/api/photos?id=${id}`, thumbhash: thumbhash || legacyThumbhashes[id] || '', createdAt: Number(createdAt) || 0 };
}

export async function GET(request: Request) {
  try {
    const { COMMENTS_DB: db } = await getBindings();
    if (!db) return unavailable();
    const id = new URL(request.url).searchParams.get('id');
    if (id !== null) {
      if (!photoId.test(id)) return new Response(null, { status: 404 });
      const row = await withPhotos(db, () => db.prepare(
        'SELECT image FROM wall_photos WHERE id = ?',
      ).bind(id).first<{ image: number[] | ArrayBuffer }>());
      if (!row) return new Response(null, { status: 404 });
      return new Response(new Uint8Array(row.image instanceof ArrayBuffer ? row.image : Uint8Array.from(row.image).buffer), {
        headers: {
          'Content-Type': 'image/jpeg',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-cache',
        },
      });
    }
    const { results } = await withPhotos(db, () => db.prepare(
      'SELECT id, caption, thumbhash, created_at AS createdAt FROM wall_photos ORDER BY created_at DESC, id DESC',
    ).all<PhotoRow>());
    return Response.json({ photos: results.map(toPhoto) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Unable to read wall photos', error);
    return unavailable();
  }
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) {
    return Response.json({ error: '请在本站删除说说。' }, { status: 403 });
  }
  const id = url.searchParams.get('id') ?? '';
  if (!photoId.test(id)) return Response.json({ error: '说说编号无效。' }, { status: 400 });

  try {
    const { COMMENTS_DB: db, editorPin } = await getBindings();
    if (!db) return Response.json({ error: '暂时无法删除说说，请稍后重试。' }, { status: 503 });
    const rejection = await verifyEditorPin(db, request.headers.get('x-editor-pin') ?? '', editorPin);
    if (rejection) return rejection;
    await withPhotos(db, () => batchDeleteTarget(db, 'photo', id, [
      db.prepare('DELETE FROM wall_photos WHERE id = ?').bind(id),
    ]));
    return Response.json({ id });
  } catch (error) {
    console.error('Unable to delete wall photo', error);
    return Response.json({ error: '暂时无法删除说说，请稍后重试。' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return Response.json({ error: '请在本站上传照片。' }, { status: 403 });
  }
  if (request.headers.get('content-type') !== 'image/jpeg') {
    return Response.json({ error: '请选择可读取的照片。' }, { status: 415 });
  }
  const pin = request.headers.get('x-editor-pin') ?? '';
  const caption = new URL(request.url).searchParams.get('caption')?.trim() ?? '';
  const thumbhash = request.headers.get('x-photo-thumbhash')?.trim() ?? '';
  if (!editorPinPattern.test(pin) || caption.length > 200) {
    return Response.json({ error: '请输入六位数字编辑密码，说明最多 200 字。' }, { status: 400 });
  }
  if (thumbhash.length > 64 || (thumbhash && !thumbhashPattern.test(thumbhash))) {
    return Response.json({ error: '照片占位信息无效。' }, { status: 400 });
  }

  const reader = request.body?.getReader();
  if (!reader) return Response.json({ error: '请选择一张照片。' }, { status: 400 });
  const buffer = new Uint8Array(maxPhotoBytes);
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (size + value.byteLength > maxPhotoBytes) {
        await reader.cancel();
        return Response.json({ error: '照片压缩后仍超过 1 MB，请选择更小的照片。' }, { status: 413 });
      }
      buffer.set(value, size);
      size += value.byteLength;
    }
  } catch {
    return Response.json({ error: '照片上传中断，请重试。' }, { status: 400 });
  }
  if (size < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[size - 2] !== 0xff || buffer[size - 1] !== 0xd9) {
    return Response.json({ error: '照片格式无效。' }, { status: 400 });
  }

  try {
    const { COMMENTS_DB: db, editorPin } = await getBindings();
    if (!db) return unavailable();
    const rejection = await verifyEditorPin(db, pin, editorPin);
    if (rejection) return rejection;
    const id = crypto.randomUUID();
    const createdAt = Date.now();
    await withPhotos(db, () => db.prepare(
      'INSERT INTO wall_photos (id, caption, thumbhash, image, created_at) VALUES (?, ?, ?, ?, ?) RETURNING id',
    ).bind(id, caption, thumbhash, buffer.buffer.slice(0, size), createdAt).first());
    return Response.json({ photo: toPhoto({ id, caption, thumbhash, createdAt }) }, { status: 201 });
  } catch (error) {
    console.error('Unable to save wall photo', error);
    return unavailable();
  }
}
