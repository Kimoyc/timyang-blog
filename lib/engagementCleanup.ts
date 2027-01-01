import contentFiles from '../workers-content.json';
import { withPublishedArticles } from './articleEdits';
import type { Database, EngagementTargetType } from './engagementStore';
import { withTables } from './momentsStore';

const contentCollections = contentFiles as unknown as Record<string, Record<string, string>>;
const targetTypes: EngagementTargetType[] = ['moment', 'post', 'photo'];

type TargetSet = Record<EngagementTargetType, Set<string>>;
type TargetPair = { targetType: EngagementTargetType; targetId: string };
type BatchResult = { results?: Array<{ target_id?: string }> };

function collectStaticTargets(): TargetSet {
  const targets: TargetSet = { moment: new Set(), post: new Set(), photo: new Set() };
  for (const collection of ['moments', 'posts/moments']) {
    for (const fileName of Object.keys(contentCollections[collection] ?? {})) {
      if (fileName.endsWith('.md')) targets.moment.add(`file-${fileName.slice(0, -3)}`);
    }
  }
  for (const fileName of Object.keys(contentCollections.posts ?? {})) {
    if (fileName.endsWith('.md')) targets.post.add(fileName.slice(0, -3));
  }
  return targets;
}

async function collectValidTargets(db: Database): Promise<TargetSet> {
  const targets = collectStaticTargets();
  const [publishedMoments, removedFileMoments] = await withTables(db, () => Promise.all([
    db.prepare('SELECT id FROM published_moments').all<{ id: string }>(),
    db.prepare('SELECT id FROM removed_file_moments').all<{ id: string }>(),
  ]));
  for (const { id } of removedFileMoments.results) targets.moment.delete(`file-${id}`);
  for (const { id } of publishedMoments.results) targets.moment.add(id);

  const [publishedArticles, removedArticles] = await withPublishedArticles(db, () => Promise.all([
    db.prepare('SELECT slug FROM published_articles').all<{ slug: string }>(),
    db.prepare('SELECT slug FROM removed_articles').all<{ slug: string }>(),
  ]));
  for (const { slug } of publishedArticles.results) targets.post.add(slug);
  for (const { slug } of removedArticles.results) targets.post.delete(slug);

  try {
    const { results } = await db.prepare('SELECT id FROM wall_photos').all<{ id: string }>();
    for (const { id } of results) targets.photo.add(id);
  } catch (error) {
    if (!/no such table:\s*(?:main\.)?wall_photos\b/i.test(String(error))) throw error;
  }
  return targets;
}

async function readTargetPairs(db: Database, table: 'comments' | 'likes'): Promise<TargetPair[]> {
  try {
    const { results } = await db.prepare(
      `SELECT DISTINCT target_type AS targetType, target_id AS targetId FROM ${table}
       WHERE target_type IN ('moment', 'post', 'photo')`,
    ).all<TargetPair>();
    return results.filter(({ targetType, targetId }) => targetTypes.includes(targetType) && typeof targetId === 'string');
  } catch (error) {
    const message = String(error);
    if (/no such table:\s*(?:main\.)?(?:comments|likes)\b/i.test(message)
      || /no such column[^:]*:\s*(?:main\.)?(?:(?:comments|likes)\.)?(?:target_type|target_id)\b/i.test(message)) {
      return [];
    }
    throw error;
  }
}

async function deleteOrphanPairs(db: Database, table: 'comments' | 'likes', pairs: TargetPair[]) {
  let deleted = 0;
  let reported = false;
  for (let index = 0; index < pairs.length; index += 50) {
    const statements = pairs.slice(index, index + 50).map(({ targetType, targetId }) => db.prepare(
      `DELETE FROM ${table} WHERE target_type = ? AND target_id = ? RETURNING target_id`,
    ).bind(targetType, targetId));
    const results = await db.batch(statements) as BatchResult[] | undefined;
    if (Array.isArray(results)) {
      reported = true;
      for (const result of results) deleted += result?.results?.length ?? 0;
    }
  }
  return pairs.length === 0 ? 0 : reported ? deleted : pairs.length;
}

export type CleanupResult = { comments: number; likes: number; targets: TargetPair[] };

export async function cleanupOrphanedEngagement(db: Database): Promise<CleanupResult> {
  const targets = await collectValidTargets(db);
  const [commentPairs, likePairs] = await Promise.all([
    readTargetPairs(db, 'comments'),
    readTargetPairs(db, 'likes'),
  ]);
  const orphanComments = commentPairs.filter(({ targetType, targetId }) => !targets[targetType].has(targetId));
  const orphanLikes = likePairs.filter(({ targetType, targetId }) => !targets[targetType].has(targetId));

  const [comments, likes] = await Promise.all([
    deleteOrphanPairs(db, 'comments', orphanComments),
    deleteOrphanPairs(db, 'likes', orphanLikes),
  ]);
  const targetKeys = new Set<string>();
  const orphanTargets: TargetPair[] = [];
  for (const pair of [...orphanComments, ...orphanLikes]) {
    const key = `${pair.targetType}:${pair.targetId}`;
    if (targetKeys.has(key)) continue;
    targetKeys.add(key);
    orphanTargets.push(pair);
  }
  return { comments, likes, targets: orphanTargets };
}
