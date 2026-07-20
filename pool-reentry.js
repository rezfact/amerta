/**
 * Dynamic pool reentry — time + 1h price change after last close.
 * Fee-farming adaptation of momentum reentry (lower thresholds than trend-riding bots).
 */

export function parsePriceChangePct(raw) {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

/**
 * @returns {{ allowed: boolean, reason: string|null }}
 */
export function evaluateDynamicReentry(closedAt, priceChange1h, mgmt = {}, opts = {}) {
  const requirePriceInWindow = opts.requirePriceInWindow !== false;
  if (!closedAt) return { allowed: true, reason: null };

  if (mgmt.dynamicReentryEnabled === false) {
    return { allowed: true, reason: null };
  }

  const closedMs = new Date(closedAt).getTime();
  if (!Number.isFinite(closedMs)) return { allowed: true, reason: null };

  const minutesSince = (Date.now() - closedMs) / 60_000;
  const minMin = mgmt.dynamicReentryMinMinutes ?? 60;
  const tier1Max = mgmt.dynamicReentryTier1MaxMinutes ?? 360;
  const tier1MinPct = mgmt.dynamicReentryTier1MinPriceChangePct ?? 30;
  const tier2Max = mgmt.dynamicReentryTier2MaxMinutes ?? 720;
  const tier2MinPct = mgmt.dynamicReentryTier2MinPriceChangePct ?? 15;

  if (minutesSince < minMin) {
    return {
      allowed: false,
      reason: `reentry: ${Math.round(minutesSince)}m since close (< ${minMin}m minimum)`,
    };
  }

  const chg = parsePriceChangePct(priceChange1h);
  const hasPrice = chg != null;

  if (minutesSince < tier1Max) {
    if (!hasPrice) {
      if (requirePriceInWindow) {
        return {
          allowed: false,
          reason: `reentry: closed ${Math.round(minutesSince)}m ago — need 1h price change (1–6h window)`,
        };
      }
      return { allowed: true, reason: null };
    }
    if (chg > tier1MinPct) {
      return {
        allowed: true,
        reason: `reentry allowed: 1h +${chg.toFixed(1)}% > ${tier1MinPct}% (${Math.round(minutesSince)}m since close)`,
      };
    }
    return {
      allowed: false,
      reason: `reentry: 1h +${chg.toFixed(1)}% <= ${tier1MinPct}% (${Math.round(minutesSince)}m since close, 1–6h window)`,
    };
  }

  if (minutesSince < tier2Max) {
    if (!hasPrice) {
      if (requirePriceInWindow) {
        return {
          allowed: false,
          reason: `reentry: closed ${Math.round(minutesSince)}m ago — need 1h price change (6–12h window)`,
        };
      }
      return { allowed: true, reason: null };
    }
    if (chg > tier2MinPct) {
      return {
        allowed: true,
        reason: `reentry allowed: 1h +${chg.toFixed(1)}% > ${tier2MinPct}% (${Math.round(minutesSince)}m since close)`,
      };
    }
    return {
      allowed: false,
      reason: `reentry: 1h +${chg.toFixed(1)}% <= ${tier2MinPct}% (${Math.round(minutesSince)}m since close, 6–12h window)`,
    };
  }

  return { allowed: true, reason: null };
}
