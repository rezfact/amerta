/**
 * Strategy profiles — Phase 1 baseline (Evil Panda profiles deferred).
 * User-config keys override the profile. Identity keys (telegram, agentId, RPC, keys)
 * always come from user-config when set.
 */

export const IDENTITY_KEYS = new Set([
  "telegramChatId",
  "agentId",
  "rpcUrl",
  "walletKey",
  "llmBaseUrl",
  "llmApiKey",
  "llmModel",
  "publicApiKey",
  "agentMeridianApiUrl",
  "hiveMindUrl",
  "hiveMindApiKey",
  "gmgnApiKey",
  "dryRun",
]);

/** Phase 1+B — proven VPS baseline. */
export const PHASE1_PROFILE = {
  preset: "degen-phase-b-lite",
  strategyProfile: "phase1",
  maxPositions: 2,
  deployAmountSol: 0.55,
  maxDeployAmount: 0.85,
  positionSizePct: 0.55,
  gasReserve: 0.15,
  minSolToOpen: 0.55,
  strategy: "spot",
  deployDownsidePct: 35,
  deployUpsidePct: 25,
  minFeeActiveTvlRatio: 0.20,
  minOrganic: 60,
  maxVolatility: 4,
  coreSatelliteEnabled: true,
  coreMinFeeTvlRatio: 0.20,
  maxFeeTvlRatio: 0.75,
  coreMaxVolatility: 2.5,
  coreMinOrganic: 70,
  satelliteAmountSol: 0.28,
  satelliteMinFeeTvlRatio: 0.35,
  satelliteMaxVolatility: 4,
  satelliteMinOrganic: 60,
  minFeePerTvl24h: 5,
  minAgeBeforeYieldCheck: 45,
  trailingTriggerPct: 1.5,
  trailingDropPct: 1,
  opportunityMinScore: 90,
  opportunityDedupCooldownMin: 45,
  max1hPriceChangePct: 50,
  maxTop10Pct: 60,
  maxBotHoldersPct: 40,
  minTokenFeesSol: 30,
  chartIndicators: {
    enabled: false,
    entryPreset: "supertrend_break",
    exitPreset: "supertrend_break",
    rsiLength: 2,
    intervals: ["5_MINUTE"],
    candles: 298,
    rsiOversold: 30,
    rsiOverbought: 80,
    requireAllIntervals: false,
    failClosedOnApiError: false,
  },
  strategyProfileAutoRevert: false,
};

export const STRATEGY_PROFILES = {
  phase1: PHASE1_PROFILE,
};

export function getActiveProfileName(raw = {}) {
  const name = String(raw.strategyProfile || "phase1").trim().toLowerCase();
  return STRATEGY_PROFILES[name] ? name : "phase1";
}

/**
 * Merge profile onto raw user-config. Profile wins for strategy keys;
 * identity keys always from raw user file. Raw overrides profile for any
 * key present in user-config (so VPS tunes stick).
 */
export function resolveStrategyConfig(raw = {}) {
  const profileName = getActiveProfileName(raw);
  const profile = STRATEGY_PROFILES[profileName];
  const merged = { ...profile, ...raw, strategyProfile: profileName };

  for (const key of IDENTITY_KEYS) {
    if (raw[key] !== undefined && raw[key] !== null && raw[key] !== "") {
      merged[key] = raw[key];
    }
  }

  if (profile.chartIndicators && raw.chartIndicators) {
    merged.chartIndicators = { ...profile.chartIndicators, ...raw.chartIndicators };
  } else if (profile.chartIndicators) {
    merged.chartIndicators = { ...profile.chartIndicators };
  }

  return merged;
}

export function getProfileSummary(name) {
  const p = STRATEGY_PROFILES[name];
  if (!p) return null;
  return {
    name,
    preset: p.preset,
    maxPositions: p.maxPositions,
    deployAmountSol: p.deployAmountSol,
    deployDownsidePct: p.deployDownsidePct,
    deployUpsidePct: p.deployUpsidePct,
  };
}
