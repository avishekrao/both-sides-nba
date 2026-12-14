// A shared daily AI-request budget across Worker instances; feedback has its own limit.
export async function reserveRequest(db, kind, now = new Date()) {
 if (!db || !['evaluate', 'extract', 'feedback'].includes(kind)) return false;
 if (db.localUnrestricted === true) return true;
 const day = now.toISOString().slice(0, 10);
 const isFeedback = kind === 'feedback';
 const limit = isFeedback ? 100 : 50;
 const id = 'api-budget:' + (isFeedback ? 'feedback' : 'ai') + ':' + day;
 // Carry over today's pre-upgrade counters when the shared counter is first created.
 const oldEvaluate = isFeedback ? '' : 'api-budget:evaluate:' + day;
 const oldExtract = isFeedback ? '' : 'api-budget:extract:' + day;
 const row = await db.prepare(`INSERT INTO refresh_runs(day,status,updated_at)
 SELECT ?, CAST(COALESCE(SUM(CAST(status AS INTEGER)), 0) + 1 AS TEXT), ?
 FROM refresh_runs WHERE day IN (?, ?)
 HAVING COALESCE(SUM(CAST(status AS INTEGER)), 0) < ?
 ON CONFLICT(day) DO UPDATE SET status=CAST(status AS INTEGER)+1, updated_at=excluded.updated_at
 WHERE CAST(status AS INTEGER) < ? RETURNING status`).bind(id, now.toISOString(), oldEvaluate, oldExtract, limit, limit).first();
 return !!row;
}
