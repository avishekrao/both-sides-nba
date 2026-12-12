-- Proposed SQLite / D1 schema. Not provisioned or populated.
CREATE TABLE sources (id TEXT PRIMARY KEY, url TEXT NOT NULL, reuse_status TEXT NOT NULL, checked_at TEXT NOT NULL);
CREATE TABLE snapshots (id TEXT PRIMARY KEY, as_of TEXT NOT NULL, source_id TEXT REFERENCES sources(id), payload_json TEXT NOT NULL);
CREATE TABLE standings (team_id TEXT PRIMARY KEY, wins INTEGER NOT NULL, losses INTEGER NOT NULL, refreshed_date TEXT NOT NULL, snapshot_id TEXT REFERENCES snapshots(id));
CREATE TABLE players (id TEXT PRIMARY KEY, name TEXT NOT NULL, team_id TEXT NOT NULL);
CREATE TABLE contracts (player_id TEXT REFERENCES players(id), season TEXT NOT NULL, guaranteed_remaining_cents INTEGER, source_snapshot_id TEXT REFERENCES snapshots(id), PRIMARY KEY(player_id,season));
CREATE TABLE player_metrics (player_id TEXT REFERENCES players(id), metric TEXT NOT NULL, season TEXT NOT NULL, value REAL, snapshot_id TEXT REFERENCES snapshots(id), PRIMARY KEY(player_id,metric,season,snapshot_id));
CREATE TABLE draft_assets (id TEXT PRIMARY KEY, original_team_id TEXT NOT NULL, owning_team_id TEXT NOT NULL, year INTEGER NOT NULL, round INTEGER NOT NULL, terms_json TEXT NOT NULL, snapshot_id TEXT REFERENCES snapshots(id));
CREATE TABLE historical_trades (id TEXT PRIMARY KEY, trade_date TEXT NOT NULL, assets_json TEXT NOT NULL, features_at_trade_json TEXT, source_id TEXT REFERENCES sources(id));
CREATE TABLE evaluations (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, trade_json TEXT NOT NULL, evidence_json TEXT NOT NULL, decisions_json TEXT NOT NULL, model TEXT, prompt_version TEXT);
CREATE TABLE feedback (id TEXT PRIMARY KEY, evaluation_id TEXT REFERENCES evaluations(id), team_id TEXT NOT NULL, agrees INTEGER NOT NULL CHECK(agrees IN (0,1)), explanation TEXT, created_at TEXT NOT NULL);
