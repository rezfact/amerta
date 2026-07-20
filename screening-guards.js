/**
 * Post-recon screening guards — momentum, volatility, lone-candidate rules.
 */

export function parse1hPriceChangePct(ti) {
  const raw = ti?.stats_1h?.price_change;
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function getCandidateVolatility(pool, volatilityOverride) {
  const v = volatilityOverride ?? pool?.volatility;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Returns human-readable reject reasons (empty = pass).
 */
export function getMomentumVolatilityRejectReasons({ pool, ti, volatility }, screening = {}) {
  const reasons = [];
  const maxChg = screening.max1hPriceChangePct;
  if (maxChg != null) {
    const chg = parse1hPriceChangePct(ti);
    if (chg != null && chg > maxChg) {
      reasons.push(`1h price +${chg.toFixed(1)}% > max ${maxChg}%`);
    }
  }
  const maxVol = screening.maxVolatility;
  if (maxVol != null) {
    const vol = getCandidateVolatility(pool, volatility);
    if (vol != null && vol > maxVol) {
      reasons.push(`volatility ${vol} > max ${maxVol}`);
    }
  }
  return reasons;
}

/**
 * Volume trend guard — block decelerating volume.
 * minVolumeChangePct: reject when volume_change_pct <= this (default 0 = decelerating).
 */
export function getVolumeTrendRejectReasons(pool, screening = {}) {
  const minChange = screening.minVolumeChangePct;
  if (minChange == null) return [];
  const change = Number(pool?.volume_change_pct);
  if (!Number.isFinite(change)) return [];
  if (change <= minChange) {
    return [`volume trend decelerating (${change}% <= min ${minChange}%)`];
  }
  return [];
}

/**
 * Lone-candidate deploy gate (after hard filters).
 * Requires smart wallets OR (narrative + fundamentals + momentum cap).
 */
export function getLoneCandidateSkipReason({ pool, sw, n, ti, social, volatility } = {}, screening = {}) {
  if (!pool) return "missing candidate data";

  const smartWalletCount = Math.max(sw?.in_pool?.length ?? 0, Number(pool.gmgn_smart_wallets ?? 0) || 0);
  const tokenInfo = ti || {};
  const hasNarrative = !!n?.narrative;
  const globalFeesSol = Number(tokenInfo.global_fees_sol ?? pool.gmgn_total_fee_sol);
  const top10Pct = Number(tokenInfo.audit?.top_holders_pct ?? pool.gmgn_token_info_top10_pct ?? pool.gmgn_top10_holder_pct);
  const botPct = Number(tokenInfo.audit?.bot_holders_pct ?? pool.gmgn_bot_degen_pct);

  if (pool.is_pvp && smartWalletCount === 0) {
    return "PVP symbol conflict and no smart-wallet confirmation";
  }
  if (Number.isFinite(globalFeesSol) && globalFeesSol < (screening.minTokenFeesSol ?? 30)) {
    return `token fees ${globalFeesSol} SOL below minimum ${screening.minTokenFeesSol} SOL`;
  }
  if (Number.isFinite(top10Pct) && top10Pct > (screening.maxTop10Pct ?? 60)) {
    return `top10 concentration ${top10Pct}% above maximum ${screening.maxTop10Pct}%`;
  }
  if (Number.isFinite(botPct) && botPct > (screening.maxBotHoldersPct ?? 30)) {
    return `bot holders ${botPct}% above maximum ${screening.maxBotHoldersPct}%`;
  }

  if (smartWalletCount > 0) return null;

  for (const reason of getMomentumVolatilityRejectReasons({ pool, ti, volatility }, screening)) {
    return reason;
  }

  const requireTwitter = screening.requireDexTwitter === true;
  if (requireTwitter && !social?.has_twitter) {
    return "lone candidate: no Twitter/X on DexScreener and no smart-wallet confirmation";
  }

  if (!hasNarrative) {
    return "only candidate has no narrative and no smart-wallet confirmation";
  }

  const minOrganic = screening.loneCandidateMinOrganic ?? 75;
  const minHolders = screening.loneCandidateMinHolders ?? 2000;
  const organic = Number(pool.organic_score ?? tokenInfo.organic_score);
  const holders = Number(tokenInfo.holders ?? pool.holders);

  if (Number.isFinite(organic) && organic < minOrganic) {
    return `lone candidate organic ${organic} < min ${minOrganic} without smart-wallet confirmation`;
  }
  if (Number.isFinite(holders) && holders < minHolders) {
    return `lone candidate holders ${holders} < min ${minHolders} without smart-wallet confirmation`;
  }

  const maxChg = screening.max1hPriceChangePct;
  const priceChange = parse1hPriceChangePct(ti);
  if (maxChg != null && priceChange != null && priceChange > maxChg) {
    return `lone candidate: 1h momentum +${priceChange.toFixed(1)}% > max ${maxChg}% without smart-wallet confirmation`;
  }

  return null;
}
