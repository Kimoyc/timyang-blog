export type Statement = {
  bind(...values: (string | number | ArrayBuffer | null)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
};

export type Database = { prepare(sql: string): Statement; batch(statements: Statement[]): Promise<unknown> };

export type EngagementTargetType = 'moment' | 'post' | 'photo';

// Delete a target and its comments/likes in one batch so removed entries never
// leave orphaned comments or likes behind. Tables are checked first because they
// are created lazily on the first comment/like.
export async function batchDeleteTarget(
  db: Database,
  targetType: EngagementTargetType,
  targetId: string,
  statements: Statement[],
) {
  const cleanup: Statement[] = [];
  for (const table of ['comments', 'likes'] as const) {
    const { results } = await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>();
    const columns = new Set(results.map((column) => column.name));
    if (columns.has('target_type') && columns.has('target_id')) {
      cleanup.push(db.prepare(`DELETE FROM ${table} WHERE target_type = ? AND target_id = ?`).bind(targetType, targetId));
    }
  }
  return db.batch([...statements, ...cleanup]);
}
