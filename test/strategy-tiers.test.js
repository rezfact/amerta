import assert from "node:assert/strict";
import test from "node:test";

import { classifyCandidateTier } from "../strategy-tiers.js";
import {
  beginScreeningDeployGuard,
  clearScreeningDeployGuard,
  getScreeningDeployApproval,
  isScreeningDeployAllowed,
  setScreeningDeployAllowlist,
} from "../screening-allowlist.js";

const settings = {
  enabled: true,
  coreMinFeeTvlRatio: 0.20,
  maxFeeTvlRatio: 0.75,
  coreMaxVolatility: 2.5,
  coreMinOrganic: 70,
  satelliteAmountSol: 0.28,
  satelliteMinFeeTvlRatio: 0.35,
  satelliteMaxVolatility: 4,
  satelliteMinOrganic: 60,
};

test("classifies Core boundaries at full size", () => {
  for (const candidate of [
    { fee_active_tvl_ratio: 0.20, volatility: 2.5, organic_score: 70 },
    { fee_active_tvl_ratio: 0.75, volatility: 1, organic_score: 90 },
  ]) {
    assert.deepEqual(
      classifyCandidateTier(candidate, 0.55, settings),
      {
        eligible: true,
        tier: "core",
        amountSol: 0.55,
        metrics: {
          feeTvlRatio: candidate.fee_active_tvl_ratio,
          volatility: candidate.volatility,
          organicScore: candidate.organic_score,
        },
      },
    );
  }
});

test("classifies moderate candidates as reduced Satellite", () => {
  const result = classifyCandidateTier(
    { fee_active_tvl_ratio: 0.6055, volatility: 3.0553, organic_score: 86 },
    0.55,
    settings,
  );
  assert.equal(result.eligible, true);
  assert.equal(result.tier, "satellite");
  assert.equal(result.amountSol, 0.28);
});

test("fails closed outside both quality tiers", () => {
  for (const candidate of [
    { fee_active_tvl_ratio: 0.76, volatility: 2, organic_score: 90 },
    { fee_active_tvl_ratio: 0.30, volatility: 3, organic_score: 80 },
    { fee_active_tvl_ratio: 0.50, volatility: 4.1, organic_score: 80 },
    { fee_active_tvl_ratio: 0.50, volatility: 2, organic_score: 59 },
    { fee_active_tvl_ratio: null, volatility: 2, organic_score: 80 },
  ]) {
    assert.equal(
      classifyCandidateTier(candidate, 0.55, settings).eligible,
      false,
    );
  }
});

test("screening allowlist carries the enforced tier and amount", () => {
  beginScreeningDeployGuard();
  setScreeningDeployAllowlist([
    {
      poolAddress: "pool-a",
      tier: "satellite",
      amountSol: 0.28,
      organicScore: 86,
    },
  ]);

  assert.equal(isScreeningDeployAllowed("pool-a"), true);
  assert.equal(isScreeningDeployAllowed("pool-b"), false);
  assert.deepEqual(getScreeningDeployApproval("pool-a"), {
    poolAddress: "pool-a",
    tier: "satellite",
    amountSol: 0.28,
    organicScore: 86,
  });
  clearScreeningDeployGuard();
  assert.equal(isScreeningDeployAllowed("pool-b"), true);
});
