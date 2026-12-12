# Both Sides — NBA Trade Lab

An early, screenshot-first prototype for evaluating a proposed NBA trade from both teams' perspectives. **Not yet a functioning live trade evaluator.** It never invents player metrics or acceptance decisions when data is absent.

## Run locally

Requires Node.js 20 or newer. No package installation is required.

```sh
npm run dev
```

Open http://127.0.0.1:4317. Click **Load Hawks–Bucks example**, review the two teams and assets, confirm the checkbox, and evaluate. The expected result is an explicit missing-data status. Try a failing Fanspo verdict to test the legality gate.

```sh
npm test
npm run build
```

The build creates a standalone Cloudflare Worker at `dist/server/index.js`. Sites deployment identity is in `.openai/hosting.json`; replace that identity when deploying your own copy.

## Implemented

- Responsive screenshot preview and editable two-team trade confirmation.
- Manually transcribed example from the user's December 12, 2026 Fanspo screenshot: Atlanta sends Asa Newell; Milwaukee sends Ryan Rollins; no picks shown.
- Optional image extraction through the Responses API with a strict JSON schema. Set server environment variables `OPENAI_API_KEY` and `OPENAI_MODEL` to a vision/structured-output-capable model to enable it. Never put keys in browser code. Model calls may cost money; free data sources does not imply free inference.
- Fanspo validation attribution, pass/fail/unknown handling, manual strategy overrides.
- Pure functions for deterministic raw factor differences and record-based default strategies.
- Independent evaluation orchestration, tested with mock model calls. Not connected to live evidence or the public evaluation endpoint yet.
- Expandable factor availability, trade JSON export, browser-local feedback with JSON export.
- Fifteen tests for boundaries, isolation, signs, validation, partial guarantees, options, incentives, and missing-data handling.

## Not implemented / blocked

- Approved reusable data feeds, complete contract guarantees, current/previous-season impact values, future projections and pick ownership.
- Actual four-score normalization, strategy weights and protected-pick valuation.
- Daily backend standings refresh and its persistence.
- Populated historical-trade database and comparable-trade retrieval.
- A dated salary research snapshot is now shown for the exact supplied Hawks–Bucks example. It is not a live feed.
- Live yes/no decisions: `/api/evaluate` deliberately returns missing-data status until trustworthy server-side evidence is connected.
- Shared feedback storage, public GitHub repository and public launch. The current deployment is owner-private.

Image extraction has not been tested against a live model; no API credentials were configured during creation. The sample is manual transcription, not proof of extraction accuracy. Fanspo badges are reported evidence, not independent NBA approval; edited trade fields can invalidate the badge and must be reconfirmed in Fanspo.

## Architecture

`worker/core.js` contains pure scoring/strategy/validation and independent evaluation orchestration. `worker/index.js` serves the app and extraction/evaluation endpoints. `worker/page.js` is the embedded interface. `scripts/dev.mjs` is a dependency-free local server; `scripts/build.mjs` makes one deployable module. See `docs/spec.md`, `docs/sources.md`, and `data/schema.sql` for planned integrations.

Before public deployment, add shared storage, authentication/rate limits for model endpoints, upload-stream size enforcement, and verified data adapters. Do not enable a paid model key on an unrestricted public endpoint.

## Feedback / class launch

Prototype notes are local to the visitor's browser. Export them and record what changed in `docs/feedback-log.md`. This is not yet the final class submission: it still needs live evaluations, a public repository, an external user, a launch post and a documented feedback-driven change.

Code: MIT licensed. Third-party datasets and screenshots are not relicensed by this repository.

## Salary policy update

The user selected full-current-season plus future guarantees, rather than unpaid cash from the trade date. `worker/salary.js` calculates integer-cent totals, supports partial guarantees, labels player options and blocks unknown guarantees. The exact December 12 sample shows $1,189,640 savings for Milwaukee and added commitment for Atlanta, based on reported guaranteed base amounts. Source links and uncertainty appear in the expandable factors. `worker/salary-snapshot.js` embeds the bounded research snapshot. Update it from reviewed source data, not by scraping restricted providers.

Player impact now uses a dated SportsDataverse BPM/minutes snapshot covering 654 players in 2025–26 and 2026–27. Expand factors after evaluating the supplied example to see the blend, net ratings, minutes and attribution. Refresh manually with `python3 scripts/refresh-impact.py`, then rebuild/deploy. Daily scheduling is not installed. All 18 tests pass, including missing data, season weighting and date scoping. See docs/sources.md for data attribution and limitations.
