import { getBindings } from './momentsStore';

export type WallPhotoSummary = {
  id: string;
  caption: string;
  url: string;
  thumbhash: string;
  createdAt: number;
};

// Photos uploaded before ThumbHash support keep a stable placeholder without rewriting their D1 rows.
export const legacyThumbhashes: Record<string, string> = {
  '4ada4c0a-1591-408e-9c83-0334b52c01ce': 'F9YNJIZrZZhwd4dlmYhbX6j2lg==',
  'df28d73b-b4d2-4cd2-83fb-906c9785c3a8': 'GggGDYAc/XVzVni0O/Voay9S9zWW',
};

export async function getWallPhotos(): Promise<WallPhotoSummary[]> {
  try {
    const { COMMENTS_DB: db } = await getBindings();
    if (!db) return [];
    const { results } = await db.prepare(
      'SELECT id, caption, thumbhash, created_at AS createdAt FROM wall_photos ORDER BY created_at DESC, id DESC',
    ).all<{ id: string; caption: string; thumbhash?: string | null; createdAt?: number | null }>();
    return results.map((row) => ({
      id: row.id,
      caption: row.caption || '',
      url: `/api/photos?id=${row.id}`,
      thumbhash: row.thumbhash || legacyThumbhashes[row.id] || '',
      createdAt: Number(row.createdAt) || 0,
    }));
  } catch (error) {
    if (/no such table:\s*(?:main\.)?wall_photos\b/i.test(String(error))) return [];
    console.error('Unable to read wall photos', error);
    return [];
  }
}
