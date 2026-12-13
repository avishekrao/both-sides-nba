// Global daily request budget is shared across Worker instances through D1.
// Keep it separate from refresh run identifiers, which are bare dates.
export async function reserveRequest(db, kind, now = new Date()) {
 if (!db || !['evaluate', 'extract', 'feedback'].includes(kind)) return false;
 const limit = kind === 'feedback' ? 100 : 20;
 const day = now.toISOString().slice(0, 10);
 const id = 'api-budget:' + kind + ':' + day;
 const row = await db.prepare(`INSERT INTO refresh_runs(day,status,updated_at) VALUES(?,'1',?)
 ON CONFLICT(day) DO UPDATE SET status=CAST(status AS INTEGER)+1, updated_at=excluded.updated_at
 WHERE CAST(status AS INTEGER) < ? RETURNING status`).bind(id, now.toISOString(), limit).first();
 return !!row;
}
