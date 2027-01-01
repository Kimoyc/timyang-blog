import { cleanupOrphanedEngagement } from '../../../../lib/engagementCleanup';
import { getBindings, verifyEditorPin } from '../../../../lib/momentsStore';

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: '请在本站操作。' }, { status: 403 });
  }
  try {
    const { COMMENTS_DB: db, editorPin } = await getBindings();
    if (!db) return Response.json({ error: '评论服务暂不可用，请稍后再试。' }, { status: 503 });
    const rejection = await verifyEditorPin(db, request.headers.get('x-editor-pin') ?? '', editorPin);
    if (rejection) return rejection;
    const result = await cleanupOrphanedEngagement(db);
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Failed to clean orphaned engagement', error);
    return Response.json({ error: '清理失败，请稍后再试。' }, { status: 503 });
  }
}
