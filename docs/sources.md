# Source feasibility — reviewed December 12, 2026

Status means initial inspection, not production access approval. No reusable complete data feed has been verified. No scraping pipeline has been enabled.

| Need | Candidate | Observed | Unresolved |
| --- | --- | --- | --- |
| Trade input/validation | https://fanspo.com/nba/trade-machine | Describes image sharing and CBA checks; supplied screenshot shows compliant badge | Reliability of link import, badge date and edited rosters |
| Terms | https://fanspo.com/terms | Public user-content terms | No explicit general API or dataset-reuse grant established |
| Potential | https://craftednba.com/player-traits/futures | Projected Peak, Ceiling, Floor based on historical comparable paths | Automated access/reuse, methodology detail, veterans, missing players |
| Impact | https://dunksandthrees.com/about/epm | Published EPM methodology | Free current/historical exports and reuse; actual vs expected metric choice |
| Guarantees | https://www.spotrac.com/nba | Browser research access hit bot verification | Supported free access and guarantee completeness |
| Pick ownership | https://www.prosportstransactions.com/basketball/ | Archive describes transactions and future pick history | Exact future page retrieval failed; full protection chains and reuse |
| Historical trades | https://www.nba.com/news/2024-25-nba-trade-tracker | Official tracker found | Normalize and cross-check complete 2024–25-to-present coverage |
| Pick valuation | https://www.sloansportsconference.com/research-papers/analytics-for-the-front-office-valuing-protections-on-nba-draft-picks | Foster/Binns paper abstract describes risk-adjusted protected-pick pricing | Full-method implementation and modern lottery assumptions need review |
| Pick value curves | https://wsb.wharton.upenn.edu/wp-content/uploads/2024/12/NBA_draft_curves-6.pdf | Research comparing draft value curves found | Select target value and validate implementation |
| Rules reference | https://www.nbpa.com/cba | Official agreement source | V1 delegates validation to Fanspo |

Recommendation: acquire a small, sourced, permitted data snapshot for the sample first; then automate. Keep code licensing separate from data licensing. Do not claim a prototype meets the final spec while these fields are missing.

## Hawks–Bucks sample follow-up

A small manually inspected snapshot is saved in `data/research/hawks-bucks-2026-12-12.json`. Run `node scripts/check-research.mjs` to validate its arithmetic and see blockers. Its salary rows are now used for the exact dated example only, visibly labeled as research. Impact and potential observations remain outside final scoring.

CraftedNBA's visible Plus Minus tables contain both seasons' CPM values: Rollins 0.9 then 0.2; Newell -1.6 then -0.7. The Futures table reports projected peaks of 2.2 and 0.1 respectively. The metric's [methodology](https://craftednba.com/glossary#craftedpm) includes predictive/multi-year components and changed between seasons. These are candidate observations, not a finalized strict two-season impact score. Newell's 55 current-season minutes make small-sample handling material. Automated reuse remains unverified.

SalarySwish's observed rows distinguish Newell's $3,249,480 base from his $3,399,480 cap hit ($150,000 likely incentives). His exercised 2027–28 option contributes $3,560,880; 2028–29 remains an unexercised team option. The [Hawks' announcement](https://www.nba.com/hawks/news/atlanta-hawks-exercise-third-year-contract-option-for-asa-newell) confirms the third-year option. Rollins's rows show $4M in each of 2026–27 and 2027–28, with the latter a player option. Sources: [Newell](https://www.salaryswish.com/players/asa-newell), [Rollins](https://www.salaryswish.com/players/ryan-rollins).

Adding full-season guaranteed base rows yields $6,810,360 for Newell and $8,000,000 for Rollins including player-option exposure. That scenario would add $1,189,640 for Atlanta and save the same for Milwaukee. **This is not the requested remaining-unpaid-salary calculation:** the current season is already underway, salary already paid is unknown, and incentive treatment remains unresolved.

[SalarySwish terms](https://www.salaryswish.com/terms), section (d), prohibit automated collection. It is a research reference, not a backend adapter. Dunks & Threes' [2025–26 Actual EPM request](https://dunksandthrees.com/epm/actual?season=2026) redirected to `subscribe?reason=locked-season`; no attempt was made to bypass that restriction. No approved free production feed was established by this test.

### Accepted salary basis

The user subsequently selected full current-season plus future guaranteed amounts. The earlier remaining-unpaid-cash limitation is therefore superseded. Partial guarantees count only the guaranteed portion; player-option exposure is included and labeled; unknown guarantees block totals. The $1,189,640 sample difference now follows the selected basis, subject to the disclosed source and incentive limitations.

## Player impact — implemented 2026-12-12
SportsDataverse independent BPM implementation, regular season only, season-end years 2026 and 2027. Data: SportsDataverse (sportsdataverse.org), CC BY 4.0. Source: https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_player_impact . Data-use terms: https://github.com/sportsdataverse/sportsdataverse-data/blob/main/DATA-USE.md (upstream terms apply separately). This is not Basketball Reference's published BPM.

`python3 scripts/refresh-impact.py` downloads both season assets, stores derived BPM/minutes records and records asset timestamps/SHA256. It skips a second successful refresh on the same UTC date. Rebuild and deploy to publish a refreshed snapshot. No automatic schedule is installed yet. Missing data never becomes zero; ambiguous names block evidence. Evidence is scoped to its observation date to avoid applying future data to past trades.

Blend: (2 * current minutes * current BPM + previous minutes * previous BPM) / (2 * current minutes + previous minutes). No prior season means current-only with a note; no minutes means unavailable. Small sample threshold is a project heuristic of 500 combined minutes. Team delta sums incoming minus outgoing ratings, not projected team wins. A later roster/minutes model would be needed for that interpretation.

## Daily backend and sample evaluation

The app now ingests SportsDataverse published impact CSVs plus `nba_stats_team_game_logs/team_game_logs_2027.csv`. Standings count completed regular-season wins/losses, require all 30 teams and display the latest game date. The December 12 refresh contains games through December 10. A SQLite/D1 unique date claim permits at most one refresh attempt daily; failed attempts preserve the prior snapshot and are retried the next day. Historical impact snapshots are retained by observation date.

For the sample, two manually observed CraftedNBA peak values remain a dated snapshot. For broader coverage, the app fetches the published [NBA EPM Projections](https://github.com/dannyharlan05/nba-epm-projections) current forecast data and takes the highest forecast of the next five seasons. It identifies the forecast date and source and caches the data on the backend. This is not a statistical expected career peak; current impact and projected peak overlap. The pick factor is zero only when no picks are included. A published draft-value curve and uniform slot assumptions support unprotected values and partial first-year estimates for some protected picks; full protection chains and swaps remain unresolved.

A 54-trade starter collection supplies explanatory historical comparisons. Matching uses dated player impact when available and otherwise asset counts; the collection remains incomplete and is excluded from model decisions.

## Fanspo trade links and expanded history

Public Fanspo NBA trade links are imported by reading the page's embedded trade data. The importer restricts requests to Fanspo's trade URL pattern, rejects redirects and unsupported transactions, retains pick terms provided in the page, and allows optional editing. Fanspo's result is attributed to Fanspo and may be stale; it is not independently verified. Direct page data is an integration with an undocumented format and can change. The published Fanspo terms do not establish a general API or bulk reuse license; only a link submitted by a user is fetched on demand.

The historical starter collection now contains 54 two-team records derived from the NBA's 2024–25 and 2025–26 trade trackers and the 2025/2026 offseason trackers and the 2026–27 season tracker. Multi-team, ambiguous, exception, cash and sign-and-trade entries are excluded. Source links accompany each record. The set is incomplete. Matching uses dated player-impact estimates plus asset counts when available, and otherwise only asset counts; pick quality and contracts are not matched.

## Automatic Fanspo contract lookup

The application fetches a Fanspo player contract page on demand for each player in a current-date trade, using a unique NBA player ID matched from the impact data. It includes explicit guaranteed base salary and player options, and recognizes an exercised team option only when a dated source note supports it. Unknown flags, partial guarantees and unclear or expired option deadlines block the automatic total. Fanspo and SalarySwish can disagree; the sample retains its separate research snapshot with its original source and caveats. Contract estimates exclude unearned incentives. Historical trades never receive current contract data. Fanspo access is an undocumented page integration, not a guaranteed API.

## Unprotected draft pick baseline

The unprotected-pick baseline uses Tirdod Behbehani’s [draft value curve](https://github.com/tirdod/NBA-Draft-Pick-Value), normalized to 100 for the first pick. It assumes each of the 30 positions in a round is equally likely and uses no time discount. This is explicitly a neutral baseline, not a forecast of draft order or a protected-pick value. The model only accepts unambiguously unprotected first- or second-round picks within seven years. Protections, swaps and ambiguous terms remain missing pending credible conveyance distributions.

## Comparison impact

For 39 historical trades, SportsDataverse nba_current_impact provides player ratings as of a date no later than the trade, with game inputs strictly before the rating date. The model was published retrospectively and may embody model-training information unavailable at the original trade date. The app compares sorted player impact values plus a two-point penalty per unmatched player or pick, choosing the closer of the two team orientations. It does not compare contract or pick quality. When a rating is missing, it falls back to asset counts. This is a research approximation, not a validated front-office similarity model. Source: https://hoopr.sportsdataverse.org/reference/load_nba_current_impact.html
