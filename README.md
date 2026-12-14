# All Sides — NBA Trade Lab

All Sides is a single-purpose NBA trade-evaluation agent for casual fans. It gathers available evidence and independently evaluates each team’s perspective, making a separate model call for each of two or three teams. Each team accepts or rejects the proposed trade; all must say yes. The workflow is directed by application code, while the model weighs the evidence and explains each decision. Model decisions are judgments, not predictions of NBA front offices.

[Try the public deployment](https://all-sides-nba-trade-lab.reliableclef16.chatgpt.site/). The hosted site uses a configured OpenAI API key and model.

The public site has a shared limit of **50 evaluations and screenshot extractions combined per UTC day**, plus 100 feedback submissions per UTC day. A link evaluation uses one request; a screenshot followed by an evaluation uses two. The counters reset at midnight UTC. OpenAI account limits and available credits also apply. For planning purposes, assume the public deployment expires on **January 11, 2027**, when its configured API key expires. This is an assumed availability date, not a confirmed hosting expiration; AI features require a valid key.


## Agent workflow

```mermaid
flowchart TD
    A[Fanspo link or screenshot] --> B[Import or extract trade details]
    B --> C[Gather available evidence]
    C --> D[Player quality and potential]
    C --> E[Contracts and team context]
    D --> F[Independent model call for each team]
    E --> F
    F --> G[Each team: yes or no and explanation]
    G --> H{Every team says yes?}
    H -->|Yes| I[Trade succeeds]
    H -->|No| J[Trade fails]
    G --> K[Expandable evidence and feedback]
```

The evaluator supports two or three teams. Screenshot extraction uses an additional model call; missing evidence is identified rather than automatically blocking a decision.

## Run locally

You need Node.js 22.13 or newer, npm, and an OpenAI API key with access to a supported model. API calls use your own OpenAI account and may incur charges. The key stays on your machine and is sent to OpenAI; it is not sent to the hosted All Sides site.

1. Clone the repository and install dependencies:

   ```sh
   git clone https://github.com/avishekrao/both-sides-nba.git
   cd both-sides-nba
   npm ci
   ```

2. Copy `.env.example` to `.env.local`, then edit `.env.local` in a text editor:

   ```sh
   cp .env.example .env.local
   ```

   Set `OPENAI_API_KEY` to your own key, set `AI_ENABLED=true`, and leave `OPENAI_MODEL=gpt-6-luna` or choose another available model that supports image input and structured outputs. Keep `OWNER_PRIVATE_ADMIN=false`. The `.env.local` file is ignored by Git; do not share or commit it.

3. Start the app:

   ```sh
   npm run dev
   ```

4. Open http://127.0.0.1:4317, then submit a public Fanspo link or upload a screenshot. Press Ctrl+C in the terminal to stop the server.

The local server listens only on your computer and creates an ignored SQLite database in `.local/`. Each team decision makes a separate Responses API call; screenshot extraction makes an additional call. Model calls use `store: false`. Evidence is retrieved from external sources when available, and uploaded screenshots are sent to OpenAI for analysis. The local server has no application-imposed daily request or feedback caps; your own OpenAI account limits, credit balance, rate limits and charges still apply. Run `npm test` to check the implementation without making paid model calls.

To explore without API charges, leave `AI_ENABLED=false`; AI-powered screenshot extraction and verdicts will be unavailable.

## What works

- Two- or three-team Fanspo link import or screenshot upload followed by automatic decisions, with editable extracted details and source-reported validation when available (screenshot extraction requires AI).
- Two-season SportsDataverse BPM blend for 654 players: current minutes count twice.
- Sample guaranteed salary and projected-peak evidence for Ryan Rollins / Asa Newell on December 12, 2026.
- Draft picks are considered qualitatively by each model call using their stated year, round and protections. No numeric pick value is shown.
- Daily standings and impact ingestion with persisted timestamps, checksums and one-attempt-per-UTC-day enforcement.
- Shared feedback in SQLite/D1, plus browser-local export fallback.
- One independent yes/no model call per team. AI is disabled by default in local development.

## Data refresh and storage

The hosted app uses Cloudflare D1 with the schema in `db/schema.js` and generated `drizzle/` migrations. Local preview uses Node SQLite with the same migrations. `POST /api/admin/refresh` fetches published SportsDataverse CSV assets, updates impact and standings atomically, and preserves the last good snapshot on failure. One attempt per UTC day avoids repeated source requests; a failed run is retried the following day. `POST /api/admin/seed` idempotently populates the starter historical collection. The hosted app allows 50 combined evaluations and screenshot extractions per UTC day, plus 100 feedback submissions, using atomic database counters. Each evaluation can make two or three model calls; screenshot extraction adds one. These endpoints require `OWNER_PRIVATE_ADMIN=true` and rely on the existing owner-only Sites access boundary. **Disable these routes and add administrator authorization before broadening site access.**

Refresh does not scrape salary or potential sites. Their manual snapshots never silently update. Historical proposal dates must match the applicable impact snapshot; old data is not replaced with future evidence.

## Limits and unfinished work

This is not a complete NBA trade evaluator. Automatic salary coverage uses Fanspo contract pages for guaranteed contracts and explicit unconditional partial guarantees. Ambiguous amounts and option statuses remain unavailable; known subtotals are shown when possible. Future potential uses external five-season EPM forecasts when available, taking the highest projected season; older forecasts and source gaps are disclosed. The sample also has a dated CraftedNBA research snapshot. Fans are not asked to source those values. Draft picks are considered qualitatively by the model using the stated year, round, and protections. Their value and future position are uncertain and are not numerically scored. The historical collection is incomplete and is retained for future research. The model considers dated standings and an ESPN roster when available; the league-wide Fanspo cap sheets supply team cap and apron estimates, fetched at most once daily when available; the retrieval date does not establish source freshness. Fanspo legality is not independently verified. No sign-and-trades or trade exceptions are supported.

AI is enabled on the public deployment. A two-team evaluation and screenshot extraction have been smoke-tested against the live service; automated tests use mocked model responses. Source timestamps and uncertainty are displayed with evidence.

## Development

`npm test` runs numerical, validation and orchestration tests. `npm run build` emits the Worker. `npm run db:generate` generates schema migrations; never edit applied migrations. `python3 scripts/refresh-impact.py` refreshes the bundled fallback snapshot at most once daily. Private local state belongs in `.local/`; `.env*`, `.dev.vars*` and `node_modules/` are ignored.

## Attribution and license

Code: MIT. Data licenses are separate. Data: SportsDataverse (sportsdataverse.org), CC BY 4.0 — https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_player_impact . The compilation license does not override upstream provider terms. Small manual salary/potential observations link to their sources; automatic salary lookup uses Fanspo contract pages; no automated CraftedNBA collector is enabled. See `docs/sources.md` for methodology and limitations.

## Class project status

Built: prototype, public repository, MIT license and tests. Shipped: the public deployment was tested on a cell phone that did not belong to the project owner, using a Fanspo trade link. Launch: Reddit outreach is documented in [the launch log](docs/launch-log.md). Listen: not attempted. No feedback was collected and no changes were made as a result of that feedback; see [the feedback log](docs/feedback-log.md).

## Refresh outside Codex

GitHub Actions runs `.github/workflows/refresh-evidence.yml` daily at 14:17 UTC and can also be run manually from the Actions tab. It downloads public SportsDataverse release assets, validates them, and commits `data/published/latest.json`. On page load, the hosted site checks this published snapshot and atomically adopts it if newer; the last good database data remains available if GitHub or the source is unavailable. The workflow has no OpenAI key and makes no paid model requests. GitHub scheduled runs may be delayed or disabled after repository inactivity. Source observation dates are displayed in the app.
