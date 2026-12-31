import { getBindings } from './momentsStore';

export async function getWallPhotoCount() {
  try {
    const { COMMENTS_DB: db } = await getBindings();
    if (!db) return 0;
    const row = await db.prepare('SELECT COUNT(*) AS count FROM wall_photos').first<{ count: number }>();
    return Number(row?.count) || 0;
  } catch (error) {
    if (/no such table:\s*(?:main\.)?wall_photos\b/i.test(String(error))) return 0;
    console.error('Unable to count wall photos', error);
    return 0;
  }
}
