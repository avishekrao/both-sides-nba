import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
export const snapshots=sqliteTable('snapshots',{id:text('id').primaryKey(),payload:text('payload').notNull(),updatedAt:text('updated_at').notNull()});
export const refreshRuns=sqliteTable('refresh_runs',{day:text('day').primaryKey(),status:text('status').notNull(),details:text('details'),updatedAt:text('updated_at').notNull()});
export const feedback=sqliteTable('feedback',{id:text('id').primaryKey(),createdAt:text('created_at').notNull(),kind:text('kind').notNull(),team:text('team'),choice:text('choice'),note:text('note'),evaluation:text('evaluation')});
export const historicalTrades=sqliteTable('historical_trades',{id:text('id').primaryKey(),date:text('date').notNull(),payload:text('payload').notNull()});
