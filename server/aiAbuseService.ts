/**
 * Server-Side AI Abuse Protection & Platform Safety Service
 * Phase 9D-3: Request Rate Limiting, Burst Protection, Repeated Message Abuse,
 * Temporary Restrictions, Global Safety Cap, and Provider Storm Protection.
 *
 * Guarantees:
 * - 100% deterministic (ZERO AI/LLM calls for abuse detection)
 * - Zero provider calls when blocked
 * - Zero quota consumption when blocked
 * - Safe tenant and visitor/session isolation
 * - Preserves human chat and open conversation status
 */

import { db } from './db';
import { getAIAbuseConfig, AIAbuseConfig } from './aiAbuseConfig';

export interface AbuseCheckResult {
  allowed: boolean;
  code?: 'GLOBAL_SAFETY_CAP_EXCEEDED' | 'WORKSPACE_RESTRICTED' | 'VISITOR_RESTRICTED' | 'WORKSPACE_RATE_LIMIT' | 'CONVERSATION_RATE_LIMIT' | 'VISITOR_BURST_EXCEEDED' | 'REPEATED_MESSAGE_ABUSE' | 'PROVIDER_COOLDOWN';
  reason?: string;
  fallbackMessage?: string;
}

export interface SafetyTelemetry {
  config: AIAbuseConfig;
  globalSafetyCap: {
    limit: number;
    usedToday: number;
    remaining: number;
    exceeded: boolean;
  };
  providerCircuitBreaker: {
    inCooldown: boolean;
    consecutiveFailures: number;
    cooldownUntil: number;
    remainingCooldownMs: number;
  };
  activeRestrictions: {
    workspaces: Array<{ workspaceId: string; cooldownUntil: number; reason: string }>;
    visitors: Array<{ visitorId: string; cooldownUntil: number; reason: string }>;
  };
  stats: {
    workspaceRateLimitBlocks: number;
    conversationRateLimitBlocks: number;
    visitorBurstBlocks: number;
    repeatedMessageBlocks: number;
    temporaryRestrictionBlocks: number;
    providerCooldownBlocks: number;
    globalSafetyCapBlocks: number;
  };
}

export class AIAbuseService {
  private static instance: AIAbuseService;

  // Transient sliding-window tracking (kept in memory for fast performance)
  private workspaceMinuteRequests = new Map<string, number[]>();
  private conversationMinuteRequests = new Map<string, number[]>();
  private visitorBurstRequests = new Map<string, number[]>();

  // Repeated message tracking per visitor: textNorm + timestamp
  private visitorRecentMessages = new Map<string, Array<{ textNorm: string; timestamp: number }>>();

  // Temporary restrictions (cooldowns)
  private restrictedWorkspaces = new Map<string, { cooldownUntil: number; reason: string }>();
  private restrictedVisitors = new Map<string, { cooldownUntil: number; reason: string }>();

  // Provider circuit breaker / storm protection
  private consecutiveProviderFailures = 0;
  private providerCooldownUntil = 0;

  // Telemetry counters
  private stats = {
    workspaceRateLimitBlocks: 0,
    conversationRateLimitBlocks: 0,
    visitorBurstBlocks: 0,
    repeatedMessageBlocks: 0,
    temporaryRestrictionBlocks: 0,
    providerCooldownBlocks: 0,
    globalSafetyCapBlocks: 0,
  };

  private constructor() {}

  public static getInstance(): AIAbuseService {
    if (!AIAbuseService.instance) {
      AIAbuseService.instance = new AIAbuseService();
    }
    return AIAbuseService.instance;
  }

  /**
   * Deterministically normalizes message text for comparison without LLM calls
   */
  public normalizeMessage(text: string): string {
    return text.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  // --------------------------------------------------------------------------
  // 1. Temporary Restrictions
  // --------------------------------------------------------------------------
  public restrictWorkspace(workspaceId: string, arg2: string | number, arg3?: number | string): void {
    const config = getAIAbuseConfig();
    let reason = 'Restricted by safety policy';
    let durationMs = config.abuseCooldownMs;
    if (typeof arg2 === 'number') {
      durationMs = arg2 >= 1000 ? arg2 : arg2 * 1000;
      if (typeof arg3 === 'string') reason = arg3;
    } else {
      reason = arg2;
      if (typeof arg3 === 'number') durationMs = arg3 >= 1000 ? arg3 : arg3 * 1000;
    }
    this.restrictedWorkspaces.set(workspaceId, {
      cooldownUntil: Date.now() + durationMs,
      reason,
    });
  }

  public restrictVisitor(visitorId: string, arg2: string | number, arg3?: number | string): void {
    const config = getAIAbuseConfig();
    let reason = 'Restricted by safety policy';
    let durationMs = config.abuseCooldownMs;
    if (typeof arg2 === 'number') {
      durationMs = arg2 >= 1000 ? arg2 : arg2 * 1000;
      if (typeof arg3 === 'string') reason = arg3;
    } else {
      reason = arg2;
      if (typeof arg3 === 'number') durationMs = arg3 >= 1000 ? arg3 : arg3 * 1000;
    }
    this.restrictedVisitors.set(visitorId, {
      cooldownUntil: Date.now() + durationMs,
      reason,
    });
  }

  public isWorkspaceRestricted(workspaceId: string): { restricted: boolean; reason?: string; remainingMs?: number } {
    const entry = this.restrictedWorkspaces.get(workspaceId);
    if (!entry) return { restricted: false };
    const now = Date.now();
    if (now >= entry.cooldownUntil) {
      this.restrictedWorkspaces.delete(workspaceId);
      return { restricted: false };
    }
    return {
      restricted: true,
      reason: entry.reason,
      remainingMs: entry.cooldownUntil - now,
    };
  }

  public isVisitorRestricted(visitorId: string): { restricted: boolean; reason?: string; remainingMs?: number } {
    const entry = this.restrictedVisitors.get(visitorId);
    if (!entry) return { restricted: false };
    const now = Date.now();
    if (now >= entry.cooldownUntil) {
      this.restrictedVisitors.delete(visitorId);
      return { restricted: false };
    }
    return {
      restricted: true,
      reason: entry.reason,
      remainingMs: entry.cooldownUntil - now,
    };
  }

  public clearRestrictions(): void {
    this.restrictedWorkspaces.clear();
    this.restrictedVisitors.clear();
  }

  // --------------------------------------------------------------------------
  // 2. Global Safety Cap
  // --------------------------------------------------------------------------
  public checkGlobalSafetyCap(): { allowed: boolean; usedToday: number; cap: number; code?: string; reason?: string } {
    const config = getAIAbuseConfig();
    const safetyState = db.getAiSafetyState();
    const effectiveCap = safetyState.customGlobalCap ?? config.globalSafetyCapDaily;
    if (safetyState.globalQueriesToday >= effectiveCap) {
      return {
        allowed: false,
        code: 'global_safety_cap_exceeded',
        usedToday: safetyState.globalQueriesToday,
        cap: effectiveCap,
        reason: `Global platform AI safety cap reached (${safetyState.globalQueriesToday}/${effectiveCap} requests today). AI paused for platform protection.`,
      };
    }
    return {
      allowed: true,
      usedToday: safetyState.globalQueriesToday,
      cap: effectiveCap,
    };
  }

  // --------------------------------------------------------------------------
  // 3. Provider Storm Protection / Circuit Breaker
  // --------------------------------------------------------------------------
  public recordProviderFailure(errorInfo?: string): void {
    const config = getAIAbuseConfig();
    this.consecutiveProviderFailures++;
    if (this.consecutiveProviderFailures >= config.providerFailureThreshold) {
      this.providerCooldownUntil = Date.now() + config.providerCooldownMs;
      console.warn(`[AIAbuseService] Upstream provider failure threshold reached (${this.consecutiveProviderFailures} failures). Circuit breaker activated for ${config.providerCooldownMs / 1000}s.`);
    }
  }

  public recordProviderSuccess(): void {
    this.consecutiveProviderFailures = 0;
  }

  public isProviderInCooldown(): { inCooldown: boolean; remainingMs: number; cooldownSecondsRemaining: number } {
    const now = Date.now();
    if (now < this.providerCooldownUntil) {
      const remainingMs = this.providerCooldownUntil - now;
      return {
        inCooldown: true,
        remainingMs,
        cooldownSecondsRemaining: Math.ceil(remainingMs / 1000),
      };
    }
    return { inCooldown: false, remainingMs: 0, cooldownSecondsRemaining: 0 };
  }

  public resetProviderCircuitBreaker(): void {
    this.consecutiveProviderFailures = 0;
    this.providerCooldownUntil = 0;
  }


  // --------------------------------------------------------------------------
  // 4. Main Pre-Flight Abuse & Safety Evaluation
  // Evaluates: Global cap -> Temporary restrictions -> Rate limits -> Bursts -> Repeated messages -> Provider cooldown
  // ZERO AI / Provider calls made here.
  // --------------------------------------------------------------------------
  public checkSafetyAndAbuse(params: {
    workspaceId: string;
    visitorId: string;
    conversationId: string;
    text: string;
  }): AbuseCheckResult {
    const { workspaceId, visitorId, conversationId, text } = params;
    const config = getAIAbuseConfig();
    const now = Date.now();

    // A. Global Platform Safety Cap
    const globalCap = this.checkGlobalSafetyCap();
    if (!globalCap.allowed) {
      this.stats.globalSafetyCapBlocks++;
      return {
        allowed: false,
        code: 'GLOBAL_SAFETY_CAP_EXCEEDED',
        reason: globalCap.reason,
        fallbackMessage: 'AI assistance is temporarily paused platform-wide for safety. Connecting you with our human support team.',
      };
    }

    // B. Workspace Temporary Restriction
    const wsRestricted = this.isWorkspaceRestricted(workspaceId);
    if (wsRestricted.restricted) {
      this.stats.temporaryRestrictionBlocks++;
      return {
        allowed: false,
        code: 'WORKSPACE_RESTRICTED',
        reason: `Workspace AI temporarily restricted due to activity: ${wsRestricted.reason} (${Math.ceil((wsRestricted.remainingMs || 0) / 1000)}s cooldown remaining)`,
        fallbackMessage: 'AI support is temporarily paused for this workspace due to unusually high activity. A human agent has been notified.',
      };
    }

    // C. Visitor Temporary Restriction
    const visRestricted = this.isVisitorRestricted(visitorId);
    if (visRestricted.restricted) {
      this.stats.temporaryRestrictionBlocks++;
      return {
        allowed: false,
        code: 'VISITOR_RESTRICTED',
        reason: `Visitor session temporarily restricted: ${visRestricted.reason} (${Math.ceil((visRestricted.remainingMs || 0) / 1000)}s cooldown remaining)`,
        fallbackMessage: 'AI assistance has been temporarily paused for your session. Connecting you with a human support agent.',
      };
    }

    // D. Provider Circuit Breaker (Storm Protection)
    const providerCb = this.isProviderInCooldown();
    if (providerCb.inCooldown) {
      this.stats.providerCooldownBlocks++;
      return {
        allowed: false,
        code: 'PROVIDER_COOLDOWN',
        reason: `Upstream AI provider experiencing intermittent issues. Cooldown active for ${Math.ceil(providerCb.remainingMs / 1000)}s to prevent retry storms.`,
        fallbackMessage: 'Our AI service is experiencing temporary upstream delays. A human support agent will assist you shortly.',
      };
    }

    // E. Visitor Burst Protection (e.g. max 3 requests within 10s)
    const burstCutoff = now - config.visitorBurstWindowMs;
    const burstList = (this.visitorBurstRequests.get(visitorId) || []).filter((t) => t > burstCutoff);
    if (burstList.length >= config.visitorBurstMax) {
      this.stats.visitorBurstBlocks++;
      // Activate temporary visitor restriction to prevent automated flooding
      this.restrictVisitor(visitorId, 'Automated burst flooding detected');
      return {
        allowed: false,
        code: 'VISITOR_BURST_EXCEEDED',
        reason: `Visitor burst limit exceeded (max ${config.visitorBurstMax} AI requests per ${config.visitorBurstWindowMs / 1000}s). Session temporarily restricted.`,
        fallbackMessage: 'AI assistance has been temporarily paused due to rapid message bursts. Connecting you with a human agent.',
      };
    }

    // F. Repeated Message Abuse Detection
    const normText = this.normalizeMessage(text);
    if (normText.length > 0) {
      const repCutoff = now - config.repeatedMessageWindowMs;
      const history = (this.visitorRecentMessages.get(visitorId) || []).filter((item) => item.timestamp > repCutoff);
      const identicalCount = history.filter((item) => item.textNorm === normText).length;
      if (identicalCount >= config.repeatedMessageThreshold) {
        this.stats.repeatedMessageBlocks++;
        this.restrictVisitor(visitorId, 'Excessive repeated message flooding');
        return {
          allowed: false,
          code: 'REPEATED_MESSAGE_ABUSE',
          reason: `Repeated identical message threshold exceeded (${identicalCount} identical messages). Session temporarily restricted.`,
          fallbackMessage: 'AI assistance paused due to repeated message spam. Connecting you with a human agent.',
        };
      }
      history.push({ textNorm: normText, timestamp: now });
      this.visitorRecentMessages.set(visitorId, history);
    }

    // G. Conversation Rate Limit (per minute)
    const oneMinAgo = now - 60000;
    const convList = (this.conversationMinuteRequests.get(conversationId) || []).filter((t) => t > oneMinAgo);
    if (convList.length >= config.conversationMaxPerMinute) {
      this.stats.conversationRateLimitBlocks++;
      return {
        allowed: false,
        code: 'CONVERSATION_RATE_LIMIT',
        reason: `Conversation rate limit reached (${config.conversationMaxPerMinute} AI queries/min). Please slow down.`,
        fallbackMessage: 'Please wait a moment before sending more messages to the AI assistant.',
      };
    }

    // H. Workspace Rate Limit (per minute)
    const wsList = (this.workspaceMinuteRequests.get(workspaceId) || []).filter((t) => t > oneMinAgo);
    if (wsList.length >= config.workspaceMaxPerMinute) {
      this.stats.workspaceRateLimitBlocks++;
      return {
        allowed: false,
        code: 'WORKSPACE_RATE_LIMIT',
        reason: `Workspace rate limit reached (${config.workspaceMaxPerMinute} AI queries/min across all visitors). Please wait a moment.`,
        fallbackMessage: 'High support volume in this workspace. Connecting you with a human agent.',
      };
    }

    // Record allowed timestamps into sliding windows
    burstList.push(now);
    this.visitorBurstRequests.set(visitorId, burstList);

    convList.push(now);
    this.conversationMinuteRequests.set(conversationId, convList);

    wsList.push(now);
    this.workspaceMinuteRequests.set(workspaceId, wsList);

    return { allowed: true };
  }

  // --------------------------------------------------------------------------
  // 5. Telemetry & Administration
  // --------------------------------------------------------------------------
  public getSafetyTelemetry(): SafetyTelemetry {
    const config = getAIAbuseConfig();
    const safetyState = db.getAiSafetyState();
    const effectiveCap = safetyState.customGlobalCap ?? config.globalSafetyCapDaily;
    const providerCb = this.isProviderInCooldown();
    const now = Date.now();

    const activeWorkspaces = Array.from(this.restrictedWorkspaces.entries())
      .filter(([_, data]) => data.cooldownUntil > now)
      .map(([wsId, data]) => ({
        workspaceId: wsId,
        cooldownUntil: data.cooldownUntil,
        reason: data.reason,
      }));

    const activeVisitors = Array.from(this.restrictedVisitors.entries())
      .filter(([_, data]) => data.cooldownUntil > now)
      .map(([visId, data]) => ({
        visitorId: visId,
        cooldownUntil: data.cooldownUntil,
        reason: data.reason,
      }));

    return {
      config,
      globalSafetyCap: {
        limit: effectiveCap,
        usedToday: safetyState.globalQueriesToday,
        remaining: Math.max(0, effectiveCap - safetyState.globalQueriesToday),
        exceeded: safetyState.globalQueriesToday >= effectiveCap,
      },
      providerCircuitBreaker: {
        inCooldown: providerCb.inCooldown,
        consecutiveFailures: this.consecutiveProviderFailures,
        cooldownUntil: this.providerCooldownUntil,
        remainingCooldownMs: providerCb.remainingMs,
      },
      activeRestrictions: {
        workspaces: activeWorkspaces,
        visitors: activeVisitors,
      },
      stats: { ...this.stats },
    };
  }

  public resetAllTracking(): void {
    this.workspaceMinuteRequests.clear();
    this.conversationMinuteRequests.clear();
    this.visitorBurstRequests.clear();
    this.visitorRecentMessages.clear();
    this.restrictedWorkspaces.clear();
    this.restrictedVisitors.clear();
    this.consecutiveProviderFailures = 0;
    this.providerCooldownUntil = 0;
  }

  public resetAll(): void {
    this.resetAllTracking();
  }
}

export const aiAbuseService = AIAbuseService.getInstance();
