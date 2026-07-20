/**
 * Per-screening-cycle deploy allowlist — blocks deploy_position for pools
 * the LLM discovers via tools when they were not in the passing candidate set.
 */

/** @type {Map<string, object>|null} null = unrestricted (GENERAL/CLI) */
let _approvedPools = null;

export function beginScreeningDeployGuard() {
  _approvedPools = new Map();
}

export function setScreeningDeployAllowlist(entries) {
  _approvedPools = new Map();
  for (const entry of entries || []) {
    const approval = typeof entry === "string"
      ? { poolAddress: entry }
      : {
          poolAddress: entry?.poolAddress ?? entry?.pool_address,
          tier: entry?.tier ?? null,
          amountSol: Number(entry?.amountSol ?? entry?.amount_sol),
          organicScore: Number(entry?.organicScore ?? entry?.organic_score),
        };
    const address = String(approval.poolAddress || "").trim();
    if (!address) continue;
    _approvedPools.set(address, approval);
  }
}

export function clearScreeningDeployGuard() {
  _approvedPools = null;
}

export function isScreeningDeployAllowed(poolAddress) {
  if (_approvedPools === null) return true;
  return _approvedPools.has(String(poolAddress || "").trim());
}

export function getScreeningDeployApproval(poolAddress) {
  if (_approvedPools === null) return null;
  return _approvedPools.get(String(poolAddress || "").trim()) ?? null;
}
