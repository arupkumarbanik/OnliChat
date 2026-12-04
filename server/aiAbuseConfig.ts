/**
 * Centralized Server-Side AI Abuse & Platform Safety Configuration
 * Phase 9D-3: Abuse Protection, Burst Prevention, Provider Storm Protection & Global Safety Caps
 */

export interface AIAbuseConfig {
  /** Maximum AI requests allowed per minute for a single workspace */
  workspaceMaxPerMinute: number;

  /** Maximum AI requests allowed per minute within a single conversation */
  conversationMaxPerMinute: number;

  /** Maximum AI requests allowed for a visitor within the burst window */
  visitorBurstMax: number;

  /** Sliding burst window duration in milliseconds (e.g. 10 seconds) */
  visitorBurstWindowMs: number;

  /** Number of identical normalized messages from the same visitor that triggers repeated-message abuse */
  repeatedMessageThreshold: number;

  /** Time window for detecting repeated message flooding in milliseconds (e.g. 60 seconds) */
  repeatedMessageWindowMs: number;

  /** Temporary restriction cooldown duration for abusive entities in milliseconds (e.g. 5 minutes) */
  abuseCooldownMs: number;

  /** Number of consecutive upstream provider failures (429, 5xx, timeout) before circuit breaker triggers */
  providerFailureThreshold: number;

  /** Cooldown duration in milliseconds to pause provider calls during an outage storm (e.g. 60 seconds) */
  providerCooldownMs: number;

  /** Platform-wide aggregate daily AI safety cap across all workspaces combined */
  globalSafetyCapDaily: number;
}

export const DEFAULT_AI_ABUSE_CONFIG: AIAbuseConfig = {
  workspaceMaxPerMinute: 60,
  conversationMaxPerMinute: 15,
  visitorBurstMax: 3,
  visitorBurstWindowMs: 10000,
  repeatedMessageThreshold: 3,
  repeatedMessageWindowMs: 60000,
  abuseCooldownMs: 5 * 60 * 1000, // 5 minutes
  providerFailureThreshold: 3,
  providerCooldownMs: 60000, // 1 minute
  globalSafetyCapDaily: 50000,
};

let activeConfig: AIAbuseConfig = { ...DEFAULT_AI_ABUSE_CONFIG };

export function getAIAbuseConfig(): AIAbuseConfig {
  return { ...activeConfig };
}

export function updateAIAbuseConfig(updates: Partial<AIAbuseConfig>): AIAbuseConfig {
  activeConfig = {
    ...activeConfig,
    ...updates,
  };
  return { ...activeConfig };
}

export function resetAIAbuseConfigToDefaults(): AIAbuseConfig {
  activeConfig = { ...DEFAULT_AI_ABUSE_CONFIG };
  return { ...activeConfig };
}

// Aliases for convenience
export const getAiAbuseConfig = getAIAbuseConfig;
export const updateAiAbuseConfig = updateAIAbuseConfig;
export const resetAiAbuseConfig = resetAIAbuseConfigToDefaults;
export const aiAbuseConfig = {
  get current() {
    return getAIAbuseConfig();
  },
};

