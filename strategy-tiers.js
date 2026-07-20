/**
 * Deterministic Core/Satellite candidate classification.
 *
 * Core gets the normal computed deploy amount. Satellite keeps deployment
 * opportunities that pass the existing safety envelope but uses less capital.
 */

function finiteNumber(value) {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function getCandidateTierMetrics(candidate = {}) {
  return {
    feeTvlRatio: finiteNumber(
      candidate.fee_active_tvl_ratio
      ?? candidate.fee_tvl_ratio
      ?? candidate.feeActiveTvlRatio,
    ),
    volatility: finiteNumber(candidate.volatility),
    organicScore: finiteNumber(
      candidate.organic_score ?? candidate.organicScore,
    ),
  };
}

/**
 * @returns {{ eligible: true, tier: "core"|"satellite", amountSol: number, metrics: object }
 * | { eligible: false, reason: string, metrics: object }}
 */
export function classifyCandidateTier(candidate, coreAmountSol, settings) {
  const metrics = getCandidateTierMetrics(candidate);
  if (!settings?.enabled) {
    return {
      eligible: true,
      tier: "core",
      amountSol: Number(coreAmountSol),
      metrics,
    };
  }

  const { feeTvlRatio, volatility, organicScore } = metrics;
  if (feeTvlRatio == null || volatility == null || organicScore == null) {
    const missing = [
      feeTvlRatio == null ? "fee/TVL" : null,
      volatility == null ? "volatility" : null,
      organicScore == null ? "organic score" : null,
    ].filter(Boolean);
    return {
      eligible: false,
      reason: `missing tier metrics: ${missing.join(", ")}`,
      metrics,
    };
  }

  const core =
    feeTvlRatio >= settings.coreMinFeeTvlRatio
    && feeTvlRatio <= settings.maxFeeTvlRatio
    && volatility <= settings.coreMaxVolatility
    && organicScore >= settings.coreMinOrganic;
  if (core) {
    return {
      eligible: true,
      tier: "core",
      amountSol: Number(coreAmountSol),
      metrics,
    };
  }

  const satellite =
    feeTvlRatio >= settings.satelliteMinFeeTvlRatio
    && feeTvlRatio <= settings.maxFeeTvlRatio
    && volatility <= settings.satelliteMaxVolatility
    && organicScore >= settings.satelliteMinOrganic;
  if (satellite) {
    return {
      eligible: true,
      tier: "satellite",
      amountSol: Number(settings.satelliteAmountSol),
      metrics,
    };
  }

  const reasons = [];
  if (feeTvlRatio > settings.maxFeeTvlRatio) {
    reasons.push(`fee/TVL ${feeTvlRatio}% > ${settings.maxFeeTvlRatio}%`);
  } else if (feeTvlRatio < settings.coreMinFeeTvlRatio) {
    reasons.push(`fee/TVL ${feeTvlRatio}% < ${settings.coreMinFeeTvlRatio}%`);
  } else if (feeTvlRatio < settings.satelliteMinFeeTvlRatio) {
    reasons.push(
      `fee/TVL ${feeTvlRatio}% is below Satellite minimum ${settings.satelliteMinFeeTvlRatio}% and Core quality was not met`,
    );
  }
  if (volatility > settings.satelliteMaxVolatility) {
    reasons.push(
      `volatility ${volatility} > ${settings.satelliteMaxVolatility}`,
    );
  }
  if (organicScore < settings.satelliteMinOrganic) {
    reasons.push(
      `organic ${organicScore} < ${settings.satelliteMinOrganic}`,
    );
  }
  if (!reasons.length) {
    reasons.push("candidate does not meet Core or Satellite quality");
  }
  return { eligible: false, reason: reasons.join("; "), metrics };
}
