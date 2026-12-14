import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {reserveRequest} from '../worker/usage-limit.js';

test('evaluations and screenshots share a daily limit, preserving earlier usage', async () => {
 const sqlite = new DatabaseSync(':memory:');
 sqlite.exec("CREATE TABLE refresh_runs(day TEXT PRIMARY KEY, status TEXT NOT NULL, details TEXT, updated_at TEXT NOT NULL); INSERT INTO refresh_runs(day,status,updated_at) VALUES ('api-budget:evaluate:2026-12-12','20',''),('api-budget:extract:2026-12-12','5','')");
 const db = {prepare: sql => ({bind: (...args) => ({first: async () => sqlite.prepare(sql).get(...args) ?? null})})};
 const day = new Date('2026-12-12T12:00:00Z');
 const attempts = await Promise.all(Array.from({length:30}, (_, i) => reserveRequest(db, i % 2 ? 'evaluate' : 'extract', day)));
 assert.equal(attempts.filter(Boolean).length, 25);
 assert.equal(await reserveRequest(db, 'evaluate', day), false);
 assert.equal(await reserveRequest(db, 'feedback', day), true);
 assert.equal(await reserveRequest(db, 'extract', new Date('2026-12-13T00:00:00Z')), true);
 assert.equal(await reserveRequest(null, 'evaluate', day), false);
 sqlite.close();
});

test('the local database bypasses site request caps without affecting hosted defaults', async () => {
 const local = {localUnrestricted:true};
 for(let i=0;i<105;i++) assert.equal(await reserveRequest(local, i%2 ? 'evaluate' : 'extract'),true);
 assert.equal(await reserveRequest(local, 'feedback'),true);
 assert.equal(await reserveRequest(local, 'unknown'),false);
});
