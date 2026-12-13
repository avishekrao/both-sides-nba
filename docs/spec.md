# V1 specification

Audience: casual NBA fans; extensible architecture for later advanced use. One agent, two independent team model calls. Two yes decisions mean success; otherwise failure. No debate or counteroffers.

Input: two- or three-team Fanspo link or screenshot; three-team assets require an explicit destination; the user may edit extracted players, picks, protections and date. A source-reported failure stops evaluation; unknown validation does not block a team decision and is disclosed. Compliance is not independently verified. Exclude sign-and-trades and trades using exceptions.

Defaults: record below .400 => Build for the future; .400–.600 inclusive => Stay balanced; above .600 => Win now. No games or missing record => balanced with an explicit missing-data label. Backend record/default refresh at most once per day; users can override.

Four factors, deterministic per data snapshot:
1. Overall player quality, this season plus last, heavier current-season weighting. No roster-fit score. SportsDataverse BPM; weight by minutes with current-season minutes doubled.
2. External future potential. CraftedNBA Projected Peak in a two-player manually researched snapshot; complete coverage/reuse unresolved.
3. Pick value from external research, with full protections, rollover and conveyance conditions. Formula/probabilities TBD.
4. Outgoing guaranteed commitment minus incoming guaranteed commitment: include the full current season and future guaranteed amounts. Count only the guaranteed portion of partial guarantees. Include exercised team options and labeled player-option exposure; exclude unexercised team options and unearned incentives. Unknown amounts block the total; never infer guarantees from cap hits.

Historical completed trades from 2024–25 to present preloaded into database. Closest comparable supports explanation only; it does not influence scores or yes/no calls. Do not use post-trade outcomes as information available at the trade date when calculating comparable features.

Output: overall verdict, each team's short yes/no explanation, expandable four factors with sources and snapshot timestamps, historical comparison, per-team Agree/Disagree and optional Why feedback.

Open work: source access/reuse; normalization and weights; rookie/missing-season handling; veteran potential coverage; protections; stale screenshot/date policy; shared feedback; daily refresh infrastructure. No invented zeroes for unknown values.
