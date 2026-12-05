# Matching Algorithm

The RoomWe matching engine is a robust hybrid system prioritizing deterministic heuristic constraints (rule-based) with a baseline Machine Learning reranker.

## Status Flags
- **Implemented**: Rule-Based Matching Engine, Hard Filters
- **Baseline**: ML-based Scorer (Fallback handled safely)

## Phase 1: Hard Filters
Before any scoring occurs, candidates are explicitly removed if they fail critical dealbreakers.
- **Gender Preference**: RoomType matching (e.g., Male-only PGs, Female-only PGs)
- **Extreme Budget Mismatches**: If budget ranges have absolutely zero overlap.
- **Incomplete Profiles**: Users without a valid `StudentProfile` or `StudentPreference`.

## Phase 2: Rule-Based Scoring (100% Scale)
Candidates passing the hard filters are scored deterministically based on the following weighted criteria:

| Category | Weight | Description |
|---|---|---|
| Room Preference | 20% | Single vs Double vs Triple sharing |
| Sleep Schedule | 15% | Early bird vs Night owl |
| Food Preference | 10% | Veg, Non-Veg, Vegan, Eggetarian |
| Location | 10% | Exact city/area matches |
| Budget | 10% | Extent of budget overlap |
| Lifestyle | 10% | Smoking, Drinking, Partying habits |
| Cleanliness | 10% | Neat freak vs messy |
| Interests/Hobbies | 5% | Overlapping `studentInterests` |
| Career Goals | 5% | Matching textual goal extraction |
| Floor Preference | 5% | High floor vs low floor |
| **Total** | **100%** | |

### Explainability
The engine returns two explicit arrays: `matchedReasons` and `mismatchReasons` to clearly explain to the user *why* they were matched with someone (e.g., "Matching location preferences", "Budgets overlap perfectly").

## Phase 3: ML Reranking (Baseline)
If the Python ML Service is reachable, the deterministic score is overridden by the Machine Learning probability score (scaled 0-100).
- **EXCEPTION**: A deterministic score of exactly `100` is **never** overridden. A perfect match remains perfect.
- **TIMEOUT**: The ML call has a strict `500ms` timeout. If it exceeds this or the server is down, the system gracefully falls back to Phase 2 scoring without alerting the user.
