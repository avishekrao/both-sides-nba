# Both Sides — NBA Trade Lab

A class-project prototype for casual NBA fans. One evaluator gathers deterministic evidence, then makes two independent model calls: each team accepts or rejects the proposed trade. Both must say yes. Model decisions are judgments, not predictions of NBA front offices.

## Run locally

Requires Node 22.13+ and Python 3 for the optional snapshot downloader.

```sh
npm ci
npm test
npm run dev
```

Open http://127.0.0.1:4317 and load the Hawks–Bucks example. The app creates an ignored local SQLite database and applies schema migrations automatically. AI is disabled by default, so this flow incurs no model charges.

For optional live AI, configure an ignored `.env.local` using `.env.example` as a guide. Supply your own OpenAI API key, model and `AI_ENABLED=true` only after reviewing API billing. Never commit keys. The key used by the original author is not distributed. Two independent Responses API calls power decisions; screenshot extraction uses an additional call. No other team's decision is included in a team's prompt. Automated tests use a mocked transport, not paid API calls.

## What works

- Fanspo link import or screenshot upload followed by an automatic decision, with editable extracted details and an attributed Fanspo validation status (screenshot extraction requires AI).
- Two-season SportsDataverse BPM blend for 654 players: current minutes count twice.
- Sample guaranteed salary and projected-peak evidence for Ryan Rollins / Asa Newell on December 12, 2026.
- No-pick trades receive a factual zero pick delta. For other trades, explicitly unprotected picks get an estimated research-based baseline. Simple top-protected picks get a clearly labeled first-year conveyance estimate; full rollover chains and swaps remain unresolved.
- A protection-path expected-value calculator with validation; no fabricated pick probability model.
- Daily standings and impact ingestion with persisted timestamps, checksums and one-attempt-per-UTC-day enforcement.
- Shared feedback in SQLite/D1, plus browser-local export fallback.
- A 54-trade historical starter collection, with comparisons using dated player-impact estimates and asset counts when available; otherwise it falls back to asset counts.
- Two independent yes/no model calls behind a disabled-by-default switch.

## Data refresh and storage

The hosted app uses Cloudflare D1 with the schema in `db/schema.js` and generated `drizzle/` migrations. Local preview uses Node SQLite with the same migrations. `POST /api/admin/refresh` fetches published SportsDataverse CSV assets, updates impact and standings atomically, and preserves the last good snapshot on failure. One attempt per UTC day avoids repeated source requests; a failed run is retried the following day. `POST /api/admin/seed` idempotently populates the starter historical collection. The app limits the entire site to 20 evaluations and 20 screenshot extractions per UTC day, plus 100 feedback submissions, using atomic database counters. Each completed evaluation can make two model calls. These endpoints require `OWNER_PRIVATE_ADMIN=true` and rely on the existing owner-only Sites access boundary. **Disable these routes and add administrator authorization before broadening site access.**

Refresh does not scrape salary or potential sites. Their manual snapshots never silently update. Historical proposal dates must match the applicable impact snapshot; old data is not replaced with future evidence.

## Limits and unfinished work

This is not a complete NBA trade evaluator. Automatic salary coverage uses Fanspo contract pages for guaranteed contracts and explicit unconditional partial guarantees. Ambiguous amounts and option statuses remain unavailable; known subtotals are shown when possible. Future potential uses external five-season EPM forecasts when available, taking the highest projected season; older forecasts and source gaps are disclosed. The sample also has a dated CraftedNBA research snapshot. Fans are not asked to source those values. Unprotected picks use a published draft-value curve with an equal-slot assumption; simple protected picks show a partial first-year conveyance estimate that excludes later compensation. Full protected-pick and swap values need reliable conveyance terms and probabilities. The historical collection is incomplete. When player-quality estimates are available, matching uses estimates derived from pre-trade games by a model published later; pick quality and contracts are not matched. Otherwise matching uses asset counts only. Team defaults depend on the source's latest completed game, which may lag the refresh date. Fanspo legality is not independently verified. No sign-and-trades or trade exceptions are supported.

AI remains disabled on the hosted prototype pending billing review and hosted secret configuration. No live model test has been performed. The interface and adapter are tested with mocked responses. Source timestamps and uncertainty are displayed with evidence.

## Development

`npm test` runs numerical, validation and orchestration tests. `npm run build` emits the Worker. `npm run db:generate` generates schema migrations; never edit applied migrations. `python3 scripts/refresh-impact.py` refreshes the bundled fallback snapshot at most once daily. Private local state belongs in `.local/`; `.env*`, `.dev.vars*` and `node_modules/` are ignored.

## Attribution and license

Code: MIT. Data licenses are separate. Data: SportsDataverse (sportsdataverse.org), CC BY 4.0 — https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_player_impact . The compilation license does not override upstream provider terms. Small manual salary/potential observations link to their sources; automatic salary lookup uses Fanspo contract pages; no automated CraftedNBA collector is enabled. See `docs/sources.md` for methodology and limitations.

## Class project status

Built: prototype and tests. Shipped: owner-private deployment only; external-user verification pending. Launch: no community post sent. Listen: collection works; real-user feedback and resulting changes still need to be documented in `docs/feedback-log.md`.

## Refresh outside Codex

GitHub Actions runs `.github/workflows/refresh-evidence.yml` daily at 14:17 UTC and can also be run manually from the Actions tab. It downloads public SportsDataverse release assets, validates them, and commits `data/published/latest.json`. On page load, the hosted site checks this published snapshot and atomically adopts it if newer; the last good database data remains available if GitHub or the source is unavailable. The workflow has no OpenAI key and makes no paid model requests. GitHub scheduled runs may be delayed or disabled after repository inactivity. Source observation dates are displayed in the app.
