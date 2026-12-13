import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {reserveRequest} from '../worker/usage-limit.js';

test('daily request budgets are atomic, separate, and reset each day', async () => {
 const sqlite = new DatabaseSync(':memory:');
 sqlite.exec('CREATE TABLE refresh_runs(day TEXT PRIMARY KEY, status TEXT NOT NULL, details TEXT, updated_at TEXT NOT NULL)');
 const db = {prepare: sql => ({bind: (...args) => ({first: async () => sqlite.prepare(sql).get(...args) ?? null})})};
 const day = new Date('2026-12-12T12:00:00Z');
 const attempts = await Promise.all(Array.from({length:25}, () => reserveRequest(db, 'evaluate', day)));
 assert.equal(attempts.filter(Boolean).length, 20);
 assert.equal(await reserveRequest(db, 'extract', day), true);
 assert.equal(await reserveRequest(db, 'evaluate', new Date('2026-12-13T00:00:00Z')), true);
 assert.equal(await reserveRequest(null, 'evaluate', day), false);
 sqlite.close();
});
