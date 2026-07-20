# Strategy improvement plan (do NOT implement yet)
#
# From post-phase1 audit — tune after we have VPS logs under /opt/meridian.

## 1. Persist resolved profile keys on boot
When `strategyProfile: "phase1"` is set, write materialised keys
(`deployDownsidePct`, trail, opp score, …) into `user-config.json` once so
evolve/reload never desync from the profile.

## 2. Timeframe-aware fee floors
Stock phase1 `minFeeActiveTvlRatio: 0.35` with `timeframe: "5m"` is very strict
vs the 5m scale (~0.02). Either pin timeframe for phase1 or scale the floor
with `TIMEFRAME_SCREENING_SCALES` so fresh installs don’t silently starve.

## 3. Opportunity score vs cron screening
Keep VPS example at `opportunityMinScore: 45`. Revisit after a week of logs —
if opportunity spam is high, raise toward 60–70 (not back to 90).

## 4. Unify lone-candidate gate
`screening-guards.getLoneCandidateSkipReason` (smart-wallet) vs local degen
gate in `index.js` — pick one and delete the other to avoid doc/code drift.

## 5. `update_config strategyProfile`
Changing the name today does not re-merge profile keys. Either re-resolve on
change or require restart + document it.

## 6. Ops snapshot
Add `deployDownsidePct` / `deployUpsidePct` / profile name to Telegram
`/config` / `formatConfigSnapshot`.

## 7. Compose ergonomics
Single `meridian-data:/app/data` mount + entrypoint that seeds missing JSON
templates (avoids Docker directory-mount footgun).

## 8. Executor pct pre-check
When config has % ranges, skip/relax bins_below pre-checks so a mistaken LLM
`bins_below` can’t block a deploy that would auto-apply pct anyway.

## 9. Persist post-loss screening cooldown
In-memory only today — survive container restarts via `state.json`.

## 10. Evil Panda (later)
Only after phase1 baseline is stable on `/opt/meridian` logs — then port as a
separate profile with known lower deploy rate.
