import { config } from "./config.js";
import { log } from "./logger.js";

export const SCREENING_ONLY_HELP = [
  "LLM is screening-only (cron auto-deploy). Use commands:",
  "/status /positions /close <n> /closeall",
  "/screen /candidates /deploy <n>",
  "/settings /pause /resume /help",
  "",
  "Free-form chat is disabled. /set notes are saved but not auto-evaluated.",
].join("\n");

export function getLlmBaseUrl() {
  return (process.env.LLM_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/$/, "");
}

export function isOpenRouterBaseUrl() {
  return getLlmBaseUrl().includes("openrouter.ai");
}

export function isDeepSeekDirect() {
  const base = getLlmBaseUrl();
  return base.includes("deepseek.com") && !base.includes("openrouter");
}

export function isLlmScreeningOnly() {
  return config.llm?.llmScreeningOnly === true;
}

export function isLlmRoleEnabled(agentType) {
  if (!isLlmScreeningOnly()) return true;
  return agentType === "SCREENER";
}

/** Strip OpenRouter-style slug prefix when calling DeepSeek direct API. */
export function normalizeModelForProvider(model) {
  const m = String(model || process.env.LLM_MODEL || "").trim();
  if (!m) return m;
  if (isDeepSeekDirect() && m.startsWith("deepseek/")) {
    return m.slice("deepseek/".length);
  }
  return m;
}

/**
 * Provider-specific request extras.
 * DeepSeek: disable thinking mode so tool_choice works and tokens stay cheap.
 */
export function getLlmRequestExtras(_role, _model) {
  if (isDeepSeekDirect()) {
    return { extra_body: { thinking: { type: "disabled" } } };
  }
  return {};
}

export function logPromptCacheUsage(usage, agentType, step) {
  if (!config.llm?.usePromptCache) return;
  if (!usage) return;
  const hit = usage.prompt_cache_hit_tokens
    ?? usage.prompt_tokens_details?.cached_tokens
    ?? usage.cache_read_input_tokens
    ?? null;
  const miss = usage.prompt_cache_miss_tokens ?? null;
  if (hit == null && miss == null) return;
  const hitN = hit ?? 0;
  const missN = miss ?? 0;
  const total = hitN + missN;
  const pct = total > 0 ? Math.round((hitN / total) * 100) : 0;
  log("agent", `LLM cache [${agentType} step ${step + 1}]: hit=${hitN} miss=${missN} rate=${pct}%`);
}
