/**
 * In-memory pause on screening after a stop-loss close (revenge-deploy guard).
 */

let blockedUntilMs = 0;

export function setPostLossScreeningCooldown(pnlPct, reason, cfg = {}) {
  const minutes = Number(cfg.postLossScreeningCooldownMin ?? 0);
  const pctThreshold = Number(cfg.postLossScreeningCooldownPct ?? -15);
  if (!Number.isFinite(minutes) || minutes <= 0) return;
  if (!Number.isFinite(pnlPct) || pnlPct > pctThreshold) return;
  if (!reason || !/stop\s*loss/i.test(String(reason))) return;

  blockedUntilMs = Date.now() + minutes * 60_000;
}

export function getScreeningCooldownRemainingMs() {
  return Math.max(0, blockedUntilMs - Date.now());
}

export function isScreeningCooldownActive() {
  return getScreeningCooldownRemainingMs() > 0;
}

export function clearScreeningCooldown() {
  blockedUntilMs = 0;
}

/** @internal test helper */
export function _setScreeningBlockedUntilMs(ms) {
  blockedUntilMs = ms;
}
