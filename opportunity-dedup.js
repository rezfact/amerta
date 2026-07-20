/**
 * In-memory dedup for opportunity poller — same pool/mint cannot re-trigger
 * a full screening cycle within dedupCooldownMin.
 */

/** @type {Map<string, number>} */
const _lastTriggeredAt = new Map();

function dedupKey(candidate) {
  return candidate?.base?.mint || candidate?.pool || "";
}

export function shouldSkipOpportunityTrigger(candidate, cooldownMin = 30) {
  const key = dedupKey(candidate);
  if (!key) return false;
  const minMs = Math.max(0, Number(cooldownMin) || 0) * 60_000;
  if (minMs <= 0) return false;
  const last = _lastTriggeredAt.get(key);
  return last != null && Date.now() - last < minMs;
}

export function recordOpportunityTrigger(candidate) {
  const key = dedupKey(candidate);
  if (!key) return;
  _lastTriggeredAt.set(key, Date.now());
}

export function opportunityDedupRemainingMs(candidate, cooldownMin = 30) {
  const key = dedupKey(candidate);
  if (!key) return 0;
  const minMs = Math.max(0, Number(cooldownMin) || 0) * 60_000;
  const last = _lastTriggeredAt.get(key);
  if (last == null) return 0;
  return Math.max(0, minMs - (Date.now() - last));
}
