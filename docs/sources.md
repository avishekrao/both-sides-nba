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
