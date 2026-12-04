import { db } from './db';
import { AIService, AIProviderRequest } from './aiProvider';
import { Message, Conversation, AIAgentConfig, KnowledgeBaseArticle, Lead } from '../src/types';
import { broadcastToWorkspace, broadcastToVisitor } from './socket';
import { AIIntelligence } from './aiIntelligence';
import { AnalyticsService } from './analyticsService';
import { automationEngine } from './automationEngine';
import { aiQuotaService } from './aiQuotaService';
import { aiAbuseService } from './aiAbuseService';
import { emailService } from './emailService';
import { smartResponseRouter } from './smartResponseRouter';
import { conversationalLeadCapture } from './conversationalLeadCapture';

interface AIUsageRecord {
  timestamp: number;
  tokens?: number;
}

interface AIUsageStats {
  requestsTotal: number;
  requestsSuccessful: number;
  requestsFailed: number;
  requestsRateLimited: number;
  tokensUsed: number;
  lastUpdated: string;
}

export interface GroundedRetrievalResult {
  snippets: string[];
  citations: string[];
  matchedRecords: Array<{
    id: string;
    title: string;
    type: string;
    category: string;
    snippet: string;
    relevanceScore: number;
    sourceUrl?: string;
    priorityTier?: number;
  }>;
}

function getPriorityTier(article: KnowledgeBaseArticle): number {
  if (article.type === 'business_info' || article.sourceType === 'business_info') return 1;
  if (article.type === 'faq' || article.sourceType === 'faq') return 2;
  if (article.type === 'document' || article.sourceType === 'document' || (article.type === 'custom_doc' && article.isManual !== false)) return 3;
  return 4; // 'website' or crawled 'url'
}

export const KILLSWITCH_FALLBACK_MESSAGE = 'Our AI assistant is temporarily unavailable. We are connecting you with a human support agent.';

function formatCitation(article: KnowledgeBaseArticle, pageNumber?: number): string {
  if (article.type === 'document' || article.sourceType === 'document') {
    const docName = article.originalFileName || article.title || 'Document';
    if (pageNumber && pageNumber > 0) {
      return `${docName} (Page ${pageNumber})`;
    }
    return docName;
  }
  if (article.citationsLabel) return article.citationsLabel;
  if (article.sourceUrl) {
    try {
      const u = new URL(article.sourceUrl);
      const pathPart = u.pathname === '/' ? '' : u.pathname;
      return `${article.title} – ${u.hostname}${pathPart}`;
    } catch (e) {
      return `${article.title} – ${article.sourceUrl}`;
    }
  }
  if (article.type === 'business_info') return 'Business Information';
  return article.title || article.category;
}

function extractRelevantChunkWithPage(article: KnowledgeBaseArticle, queryTokens: string[], maxLen = 650): { snippet: string; pageNumber?: number } {
  const STOP_WORDS = new Set(['what', 'is', 'are', 'the', 'for', 'you', 'your', 'and', 'with', 'about', 'tell', 'me', 'how', 'does', 'can', 'our', 'this', 'that', 'from', 'have', 'there']);
  const filteredTokens = queryTokens.filter((t) => !STOP_WORDS.has(t));
  const effectiveTokens = filteredTokens.length > 0 ? filteredTokens : queryTokens;

  // If article has pre-computed document chunks, score each chunk
  if (article.chunks && article.chunks.length > 0) {
    let bestChunk = article.chunks[0];
    let bestScore = -1;

    for (const chunk of article.chunks) {
      const cLower = chunk.chunkText.toLowerCase();
      let score = 0;
      for (const token of effectiveTokens) {
        if (cLower.includes(token)) score += 3;
      }
      if (score > bestScore) {
        bestScore = score;
        bestChunk = chunk;
      }
    }

    let text = bestChunk.chunkText;
    if (text.length > maxLen) {
      const cLower = text.toLowerCase();
      let bestMatchIdx = -1;
      for (const token of effectiveTokens) {
        const idx = cLower.indexOf(token);
        if (idx !== -1) {
          bestMatchIdx = idx;
          break;
        }
      }
      if (bestMatchIdx > 150) {
        const start = Math.max(0, bestMatchIdx - 80);
        text = '...' + text.slice(start, start + maxLen).trim() + '...';
      } else {
        text = text.slice(0, maxLen).trim() + '...';
      }
    }
    return {
      snippet: text,
      pageNumber: bestChunk.pageNumber,
    };
  }

  const content = article.content || article.extractedText || '';
  if (content.length <= maxLen) return { snippet: content };
  const paragraphs = content.split(/\n\s*\n|\n(?=## )/);
  let bestPara = paragraphs[0];
  let bestScore = -1;

  for (const p of paragraphs) {
    const pLower = p.toLowerCase();
    let score = 0;
    for (const token of effectiveTokens) {
      if (pLower.includes(token)) score += 3;
    }
    if (score > bestScore) {
      bestScore = score;
      bestPara = p;
    }
  }

  if (bestPara && bestPara.length <= maxLen) return { snippet: bestPara.trim() };
  return { snippet: (bestPara || content).slice(0, maxLen).trim() + '...' };
}

export function retrieveRelevantKnowledge(workspaceId: string, siteId: string, query: string): GroundedRetrievalResult {
  // Strict tenant & website isolation: Only knowledge matching workspaceId AND siteId (or universal fallback)
  const articles = db.getKnowledgeBase(workspaceId, siteId).filter(
    (a) => (a.status === 'published' || a.status === 'completed') && a.enabled !== false
  );

  const queryLower = query.toLowerCase();
  const STOP_WORDS = new Set(['what', 'is', 'are', 'the', 'for', 'you', 'your', 'and', 'with', 'about', 'tell', 'me', 'how', 'does', 'can', 'our', 'this', 'that', 'from', 'have', 'there']);
  const allTokens = queryLower
    .replace(/[^\w\s$]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const queryTokens = allTokens.filter((t) => !STOP_WORDS.has(t));
  const effectiveTokens = queryTokens.length > 0 ? queryTokens : allTokens;

  // Intent patterns
  const hoursIntent = /(hour|hours|open|opening|close|closing|schedule|time|times|weekend|sunday|saturday|friday|monday)/i.test(queryLower);
  const pricingIntent = /(price|prices|pricing|cost|costs|plan|plans|tier|tiers|subscription|month|monthly|dollar|\$|fee|charge|rate|rates)/i.test(queryLower);
  const supportIntent = /(contact|email|support|help|phone|call|reach|location|address|office|portal)/i.test(queryLower);
  const servicesIntent = /(service|services|product|products|feature|features|host|hosting|cluster|database|ssl|backup|backups|load\s*balanc)/i.test(queryLower);
  const policiesIntent = /(policy|policies|refund|refunds|return|returns|cancel|cancellation|money\s*back|guarantee|sla|uptime|terms)/i.test(queryLower);

  const scoredArticles = articles.map((article) => {
    let score = 0;
    const titleLower = (article.title || '').toLowerCase();
    const categoryLower = (article.category || '').toLowerCase();
    const contentLower = (article.content || article.extractedText || '').toLowerCase();
    const tagsLower = (article.tags || []).join(' ').toLowerCase();
    const tier = getPriorityTier(article);

    // Source Priority / Trust Hierarchy Boost:
    // Tier 1: Manually verified business info (+10.0)
    // Tier 2: Manually verified FAQ (+7.0)
    // Tier 3: Manually uploaded documents (+3.0)
    // Tier 4: Crawled website content (0.0)
    if (tier === 1) score += 10.0;
    else if (tier === 2) score += 7.0;
    else if (tier === 3) score += 3.0;

    // Intent boosts
    if (hoursIntent) {
      if (categoryLower.includes('general') || titleLower.includes('hour') || contentLower.includes('opening hours')) score += 5.0;
      if (article.type === 'business_info') score += 4.0;
      if (article.type === 'business_info') score += 4.0;
    }
    if (pricingIntent) {
      if (categoryLower.includes('pricing') || titleLower.includes('plan') || titleLower.includes('pricing') || contentLower.includes('basic plan') || contentLower.includes('price')) score += 5.0;
      if (article.type === 'business_info') score += 4.0;
    }
    if (policiesIntent) {
      if (categoryLower.includes('policy') || titleLower.includes('policy') || contentLower.includes('refund') || contentLower.includes('policy')) score += 5.0;
      if (article.type === 'business_info') score += 3.0;
    }
    if (servicesIntent) {
      if (categoryLower.includes('service') || titleLower.includes('service') || contentLower.includes('managed database') || contentLower.includes('service')) score += 5.0;
      if (article.type === 'business_info') score += 3.0;
    }
    if (supportIntent) {
      if (contentLower.includes('support@') || contentLower.includes('contact') || titleLower.includes('contact')) score += 5.0;
      if (article.type === 'business_info') score += 3.0;
    }

    // Token matching
    for (const token of effectiveTokens) {
      if (titleLower.includes(token)) score += 3.0;
      if (categoryLower.includes(token)) score += 2.0;
      if (tagsLower.includes(token)) score += 2.0;
      if (contentLower.includes(token)) score += 1.0;
    }

    // Chunk-level deep token match for document chunks
    if (article.chunks && article.chunks.length > 0) {
      let maxChunkScore = 0;
      for (const chunk of article.chunks) {
        const cLower = chunk.chunkText.toLowerCase();
        let chunkMatches = 0;
        for (const token of effectiveTokens) {
          if (cLower.includes(token)) chunkMatches++;
        }
        if (chunkMatches >= 1) {
          maxChunkScore = Math.max(maxChunkScore, 2.0 * chunkMatches);
        }
      }
      score += maxChunkScore;
    }

    // Exact phrase match in content
    if (queryTokens.length > 1 && contentLower.includes(queryLower.trim())) {
      score += 5.0;
    }

    // Baseline presence for business_info if general question
    if (article.type === 'business_info') {
      score = Math.max(score, 1.2);
    }

    return {
      article,
      score,
      tier,
    };
  });

  // Sort descending by relevance score (which incorporates trust hierarchy)
  scoredArticles.sort((a, b) => b.score - a.score);

  // Filter relevant items (score >= 1.5) and limit to top 3 to respect token context boundaries
  const topMatches = scoredArticles.filter((item) => item.score >= 1.5).slice(0, 3);

  const matchedRecords = topMatches.map((m) => {
    const chunkData = extractRelevantChunkWithPage(m.article, queryTokens, 400);
    return {
      id: m.article.id,
      title: m.article.title,
      type: m.article.type || 'custom_doc',
      category: m.article.category,
      snippet: chunkData.snippet,
      relevanceScore: Number(m.score.toFixed(1)),
      sourceUrl: m.article.sourceUrl || m.article.metadata?.website?.sourceUrl,
      priorityTier: m.tier,
      pageNumber: chunkData.pageNumber,
    };
  });

  // Extract compact high-relevance chunks to avoid sending whole websites or oversized documents
  const snippets = topMatches.map((m) => {
    const chunkData = extractRelevantChunkWithPage(m.article, queryTokens, 700);
    const sourceLabel = formatCitation(m.article, chunkData.pageNumber);
    return `[Source: ${sourceLabel} (${m.article.category})]\n${chunkData.snippet}`;
  });

  // Human-friendly citation labels (e.g. "Refund Policy.pdf (Page 1)", "Pricing – example.com/pricing" or "FAQ: Opening Hours")
  const citations = topMatches.map((m) => {
    const chunkData = extractRelevantChunkWithPage(m.article, queryTokens, 700);
    return formatCitation(m.article, chunkData.pageNumber);
  });

  return {
    snippets,
    citations,
    matchedRecords,
  };
}

export class AIEngine {
  private static instance: AIEngine;
  
  // Rate limits (In-memory token buckets & sliding windows for free usage protection)
  private visitorMinuteRequests = new Map<string, number[]>();
  private workspaceMinuteRequests = new Map<string, number[]>();
  private websiteDailyCount = new Map<string, { date: string; count: number }>();
  private workspaceDailyCount = new Map<string, { date: string; count: number }>();

  // In-flight request idempotency guards to prevent duplicate trigger spam
  private inFlightConversations = new Set<string>();

  // Global diagnostics & telemetry
  private stats: AIUsageStats = {
    requestsTotal: 0,
    requestsSuccessful: 0,
    requestsFailed: 0,
    requestsRateLimited: 0,
    tokensUsed: 0,
    lastUpdated: new Date().toISOString(),
  };

  // Configurable bounds
  private readonly MAX_PER_VISITOR_PER_MIN = 8;
  private readonly MAX_PER_WORKSPACE_PER_MIN = 40;
  private readonly MAX_PER_WORKSPACE_DAILY = 500;
  private readonly MAX_PER_WEBSITE_DAILY = 250;

  private constructor() {}

  public static getInstance(): AIEngine {
    if (!AIEngine.instance) {
      AIEngine.instance = new AIEngine();
    }
    return AIEngine.instance;
  }

  public getStats(): AIUsageStats {
    return { ...this.stats };
  }

  /**
   * Check if global AI killswitch is engaged.
   * Authoritative check reading persistent server-side killswitch record.
   * Returns true if AI operations are enabled, false if emergency killswitch is active.
   */
  public isGlobalEnabled(): boolean {
    if (process.env.AI_GLOBAL_ENABLED === 'false' || process.env.AI_GLOBAL_ENABLED === '0') {
      return false;
    }
    const killswitch = db.getAiKillswitch();
    if (killswitch && killswitch.enabled) {
      return false;
    }
    return true;
  }

  public isKillswitchEngaged(): boolean {
    return !this.isGlobalEnabled();
  }

  /**
   * Runs non-blocking AI Intelligence processing (intent, sentiment, lead scoring,
   * summary, handoff detection, suggested replies, tagging) on a conversation.
   */
  public runIntelligence(conversationId: string, latestVisitorText?: string): {
    updatedConv?: Conversation;
    lead?: Lead;
  } {
    try {
      const conv = db.getConversationById(conversationId);
      if (!conv) return {};
      const messages = db.getMessagesByConversation(conversationId);
      const visitor = db.getVisitorById(conv.visitorId);

      const analysis = AIIntelligence.getInstance().analyzeConversation({
        conversation: conv,
        messages,
        visitor,
        latestVisitorMessage: latestVisitorText,
      });

      // 1. Check if contact detected or lead score >= 15 to upsert Lead record
      let leadRecord: Lead | undefined;
      const isLeadCandidate =
        analysis.leadScore >= 15 ||
        Boolean(analysis.detectedContact.email) ||
        Boolean(analysis.detectedContact.phone) ||
        analysis.intent === 'sales' ||
        analysis.intent === 'pricing';

      if (isLeadCandidate) {
        const existingLead = db.getLeadByVisitor(conv.workspaceId, conv.visitorId);
        const leadId = existingLead?.id || `lead_${conv.visitorId.replace('vis_', '')}_${Date.now().toString(36)}`;
        const leadName = analysis.detectedContact.name || visitor?.name || 'Potential Lead';

        const leadPayload: Lead = {
          id: leadId,
          workspaceId: conv.workspaceId,
          siteId: conv.siteId,
          visitorId: conv.visitorId,
          conversationId: conv.id,
          name: leadName,
          email: analysis.detectedContact.email || existingLead?.email || visitor?.email,
          phone: analysis.detectedContact.phone || existingLead?.phone || visitor?.phone,
          company: analysis.detectedContact.company || existingLead?.company || visitor?.company,
          requirement: analysis.detectedContact.requirement || existingLead?.requirement,
          intent: analysis.intent,
          leadStatus: analysis.leadStatus,
          leadScore: analysis.leadScore,
          leadCategory: analysis.leadCategory,
          scoreReasons: analysis.scoreReasons,
          source: existingLead?.source || 'Live Chat Widget',
          notes: existingLead?.notes,
          createdAt: existingLead?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        leadRecord = db.upsertLead(leadPayload);

        AnalyticsService.getInstance().recordEvent({
          workspaceId: conv.workspaceId,
          siteId: conv.siteId,
          visitorId: conv.visitorId,
          type: existingLead ? 'lead_updated' : 'lead_created',
          data: {
            leadId: leadRecord.id,
            leadScore: leadRecord.leadScore,
            intent: leadRecord.intent,
            url: visitor?.currentPage || '/',
          },
        });

        // Phase 10D: Email notification for new lead and high-intent lead
        const isNewlyIdentifiedContact = existingLead && !existingLead.email && Boolean(leadPayload.email);
        if (!existingLead || isNewlyIdentifiedContact) {
          emailService.handleNewLead(leadRecord, conv).catch((err) => {
            console.error('[aiEngine] email handleNewLead error:', err);
          });
        }
        if (leadRecord.leadScore >= 70) {
          emailService.handleHighIntentLead(leadRecord, conv).catch((err) => {
            console.error('[aiEngine] email handleHighIntentLead error:', err);
          });
        }
      }

      // Record handoff event if newly required
      if (analysis.handoffRequired && !conv.handoffRequired) {
        AnalyticsService.getInstance().recordEvent({
          workspaceId: conv.workspaceId,
          siteId: conv.siteId,
          visitorId: conv.visitorId,
          type: 'human_handoff',
          data: {
            conversationId: conv.id,
            reason: analysis.handoffReason,
            url: visitor?.currentPage || '/',
          },
        });

        // Phase 10D: Email notification for human handoff
        emailService.handleHumanHandoff(conv, analysis.handoffReason).catch((err) => {
          console.error('[aiEngine] email handleHumanHandoff error:', err);
        });
      }

      // 2. Update visitor profile with detected details
      if (visitor) {
        const visitorUpdates: Partial<typeof visitor> = {
          leadStatus: analysis.leadStatus,
          leadScore: analysis.leadScore,
          leadCategory: analysis.leadCategory,
          lastIntent: analysis.intent,
          lastSentiment: analysis.sentiment,
        };
        if (analysis.detectedContact.name && (!visitor.name || visitor.name.startsWith('Visitor #'))) {
          visitorUpdates.name = analysis.detectedContact.name;
        }
        if (analysis.detectedContact.email && !visitor.email) {
          visitorUpdates.email = analysis.detectedContact.email;
        }
        if (analysis.detectedContact.phone && !visitor.phone) {
          visitorUpdates.phone = analysis.detectedContact.phone;
        }
        if (analysis.detectedContact.company && !visitor.company) {
          visitorUpdates.company = analysis.detectedContact.company;
        }
        db.upsertVisitor({ ...visitor, ...visitorUpdates });
      }

      // 3. Update conversation with full intelligence payload
      const convUpdates: Partial<Conversation> = {
        intent: analysis.intent,
        intentConfidence: analysis.intentConfidence,
        sentiment: analysis.sentiment,
        sentimentConfidence: analysis.sentimentConfidence,
        leadStatus: analysis.leadStatus,
        leadScore: analysis.leadScore,
        leadCategory: analysis.leadCategory,
        summary: analysis.summary,
        handoffRequired: analysis.handoffRequired,
        handoffReason: analysis.handoffReason,
        handoffPriority: analysis.handoffPriority,
        suggestedReplies: analysis.suggestedReplies,
        tags: analysis.tags,
        leadId: leadRecord?.id || conv.leadId,
      };

      // If handoff is required and current priority is lower than handoff priority, bump it
      if (analysis.handoffRequired) {
        if (analysis.handoffPriority === 'urgent') {
          convUpdates.priority = 'urgent';
        } else if (analysis.handoffPriority === 'high' && conv.priority !== 'urgent') {
          convUpdates.priority = 'high';
        }
      }

      const updatedConv = db.updateConversation(conv.id, convUpdates);

      // Broadcast intelligence updates live to agent dashboard
      if (updatedConv) {
        broadcastToWorkspace(conv.workspaceId, {
          type: 'conversation:updated',
          data: updatedConv,
        });
      }

      // Phase 8: Trigger automation events (server-side, zero extra AI calls)
      const baseEventContext = {
        workspaceId: conv.workspaceId,
        websiteId: conv.siteId,
        visitorId: conv.visitorId,
        conversationId: conv.id,
        intent: analysis.intent,
        sentiment: analysis.sentiment,
        leadScore: analysis.leadScore,
        isTestData: conv.isTestData || visitor?.isTestData,
      };

      // 1. Intent detected
      if (analysis.intent) {
        automationEngine
          .evaluateEvent({
            ...baseEventContext,
            trigger: 'intent_detected',
          })
          .catch((err) => console.error('[AIEngine] Automation intent error:', err));
      }

      // 2. Sentiment detected
      if (analysis.sentiment) {
        automationEngine
          .evaluateEvent({
            ...baseEventContext,
            trigger: 'sentiment_detected',
          })
          .catch((err) => console.error('[AIEngine] Automation sentiment error:', err));
      }

      // 3. Lead score changed / Lead created
      if (analysis.leadScore !== undefined) {
        automationEngine
          .evaluateEvent({
            ...baseEventContext,
            trigger: 'lead_score_changed',
          })
          .catch((err) => console.error('[AIEngine] Automation lead score error:', err));
      }

      if (isLeadCandidate && leadRecord) {
        automationEngine
          .evaluateEvent({
            ...baseEventContext,
            trigger: 'lead_created',
          })
          .catch((err) => console.error('[AIEngine] Automation lead created error:', err));
      }

      // 4. Human handoff trigger
      if (analysis.handoffRequired) {
        automationEngine
          .evaluateEvent({
            ...baseEventContext,
            trigger: 'human_handoff',
          })
          .catch((err) => console.error('[AIEngine] Automation handoff error:', err));
      }

      return { updatedConv, lead: leadRecord };
    } catch (e: any) {
      console.error('[AIEngine] Intelligence processing error (non-fatal):', e.message || e);
      return {};
    }
  }

  /**
   * Primary entry point for AI conversational responses.
   * Runs non-blocking intelligence, enforces global killswitch, quota limits,
   * generates response using provider and knowledge context, commits to database/Firestore,
   * and dispatches real-time WebSocket events.
   */
  public async handleVisitorMessage(params: {
    visitorId: string;
    conversationId: string;
    siteId: string;
    text: string;
  }): Promise<{ handled: boolean; aiMessage?: Message; reason?: string }> {
    const { visitorId, conversationId, siteId, text } = params;

    // Run real-time intelligence first (intent, sentiment, lead scoring, tags, handoff check)
    this.runIntelligence(conversationId, text);

    // 1. Validate conversation and website records
    const conv = db.getConversationById(conversationId);
    if (!conv) {
      return { handled: false, reason: 'Conversation not found' };
    }

    const site = db.getWebsiteById(siteId);
    if (!site || site.workspaceId !== conv.workspaceId) {
      return { handled: false, reason: 'Site or tenant mismatch' };
    }

    // 2. Human takeover check: If assigned to human agent and marked open/active, do not interrupt
    if (conv.assignedAgentId) {
      return { handled: false, reason: 'Conversation assigned to active human agent' };
    }

    // 3. Workspace & Website AI configuration check
    const aiConfig = db.getAIAgentConfig(conv.workspaceId);
    if (!aiConfig || !aiConfig.enabled) {
      return { handled: false, reason: 'AI disabled in workspace settings' };
    }

    // 3b. Human Handoff Request Check: If visitor explicitly requests a human agent, immediately hand off
    const isHumanHandoffRequest = /(talk\s*to\s*(a\s*)?(human|agent|person|representative|support)|human\s*(agent|support|rep)?\s*please|connect\s*(me\s*)?(to|with)\s*(a\s*)?(human|agent)|speak\s*with\s*(a\s*)?(human|agent)|agent\s*please)/i.test(text);
    if (isHumanHandoffRequest) {
      db.updateConversation(conv.id, {
        handoffRequired: true,
        handoffReason: 'Visitor explicitly requested human support agent takeover',
        handoffPriority: 'high',
      });
      const handoffMsgText = aiConfig.humanHandoffMessage || 'I am connecting you with a human support agent. Please hold on.';
      const handoffMsg: Message = {
        id: `msg_handoff_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        conversationId,
        siteId,
        workspaceId: conv.workspaceId,
        senderType: 'bot',
        senderId: 'ai_bot_agent',
        senderName: aiConfig.botName || 'AI Assistant',
        senderAvatar: aiConfig.botAvatar || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
        text: handoffMsgText,
        isInternalNote: false,
        timestamp: new Date().toISOString(),
        read: false,
        responseMode: 'handoff',
        aiUsed: false,
      };
      db.createMessage(handoffMsg);
      const updatedConv = db.getConversationById(conversationId);
      broadcastToVisitor(conv.visitorId, {
        type: 'message:new',
        data: { message: handoffMsg, conversation: updatedConv },
      });
      broadcastToWorkspace(conv.workspaceId, {
        type: 'message:new',
        data: { message: handoffMsg, conversation: updatedConv },
      });
      return { handled: true, aiMessage: handoffMsg };
    }

    // 3c. Conversational AI Lead Capture Evaluation
    let leadCapturePrompt: string | undefined;
    if (aiConfig.leadCaptureSettings?.enabled) {
      const convMessages = db.getMessagesByConversation(conversationId);
      const leadCapResult = await conversationalLeadCapture.processVisitorMessage({
        workspaceId: conv.workspaceId,
        siteId,
        visitorId: conv.visitorId,
        conversationId,
        visitorText: text,
        settings: aiConfig.leadCaptureSettings,
        messages: convMessages,
      });

      // Pure qualification step: respond deterministically with ZERO OpenRouter calls
      if (leadCapResult.handledDeterministically && leadCapResult.deterministicResponse) {
        console.log(`[AIEngine] Conversational lead capture responded deterministically (0 OpenRouter calls)`);
        await new Promise((resolve) => setTimeout(resolve, 180));

        const now = new Date().toISOString();
        const directLeadMsg: Message = {
          id: `msg_leadcap_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          conversationId,
          siteId,
          workspaceId: conv.workspaceId,
          senderType: 'bot',
          senderId: 'ai_bot_agent',
          senderName: aiConfig.botName || 'AI Assistant',
          senderAvatar: aiConfig.botAvatar || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
          text: leadCapResult.deterministicResponse,
          isInternalNote: false,
          timestamp: now,
          read: false,
          responseMode: 'lead_qualification',
          aiUsed: false,
        };

        const createdMsg = db.createMessage(directLeadMsg);
        const updatedConv = db.getConversationById(conversationId);

        broadcastToVisitor(conv.visitorId, {
          type: 'message:new',
          data: { message: createdMsg, conversation: updatedConv },
        });

        broadcastToWorkspace(conv.workspaceId, {
          type: 'message:new',
          data: { message: createdMsg, conversation: updatedConv },
        });

        AnalyticsService.getInstance().recordEvent({
          workspaceId: conv.workspaceId,
          siteId,
          visitorId: conv.visitorId,
          type: 'ai_response',
          data: {
            conversationId,
            responseMode: 'lead_qualification',
            aiUsed: false,
            newlyCapturedFields: leadCapResult.newlyCapturedFields,
            allCapturedFields: leadCapResult.allCapturedFields,
            isQualified: leadCapResult.isFullyQualified,
          },
          timestamp: now,
        });

        this.stats.requestsTotal++;
        this.stats.requestsSuccessful++;

        return { handled: true, aiMessage: createdMsg };
      }

      leadCapturePrompt = leadCapResult.nextQuestionPrompt;
    }

    // 4. Global Emergency AI Killswitch Check (authoritative server-side persistent state)
    if (this.isKillswitchEngaged()) {
      console.warn(`[AIEngine] Request blocked: AI emergency killswitch active for workspace ${conv.workspaceId}`);
      const fallbackMsg: Message = {
        id: `msg_killswitch_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        conversationId,
        siteId,
        workspaceId: conv.workspaceId,
        senderType: 'bot',
        senderId: 'ai_bot_agent',
        senderName: aiConfig.botName || 'AI Assistant',
        senderAvatar: aiConfig.botAvatar || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
        text: KILLSWITCH_FALLBACK_MESSAGE,
        isInternalNote: false,
        timestamp: new Date().toISOString(),
        read: false,
      };
      db.createMessage(fallbackMsg);
      db.updateConversation(conv.id, {
        handoffRequired: true,
        handoffReason: 'AI emergency killswitch engaged; transferred to human agent support',
        handoffPriority: 'high',
      });
      const updatedConv = db.getConversationById(conversationId);
      broadcastToVisitor(conv.visitorId, {
        type: 'message:new',
        data: { message: fallbackMsg, conversation: updatedConv },
      });
      broadcastToWorkspace(conv.workspaceId, {
        type: 'message:new',
        data: { message: fallbackMsg, conversation: updatedConv },
      });
      return { handled: false, reason: 'killswitch_active', aiMessage: fallbackMsg };
    }

    // 5. Phase 9D-3: AI Abuse Protection & Platform Safety Controls
    // Evaluates: Global safety cap, temporary restrictions, burst limits, repeated messages, conversation/workspace limits, provider cooldown
    const abuseCheck = aiAbuseService.checkSafetyAndAbuse({
      workspaceId: conv.workspaceId,
      visitorId,
      conversationId,
      text,
    });
    if (!abuseCheck.allowed) {
      console.warn(`[AIEngine] Request blocked by safety/abuse guard (${abuseCheck.code}): ${abuseCheck.reason}`);
      const fallbackText = abuseCheck.fallbackMessage || 'AI assistance is temporarily unavailable. Connecting you with a human agent.';
      const fallbackMsg: Message = {
        id: `msg_abuse_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        conversationId,
        siteId,
        workspaceId: conv.workspaceId,
        senderType: 'bot',
        senderId: 'ai_bot_agent',
        senderName: aiConfig.botName || 'AI Assistant',
        senderAvatar: aiConfig.botAvatar || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
        text: fallbackText,
        isInternalNote: false,
        timestamp: new Date().toISOString(),
        read: false,
      };
      db.createMessage(fallbackMsg);
      db.updateConversation(conv.id, {
        handoffRequired: true,
        handoffReason: `AI safety protection active (${abuseCheck.code}); transferred to human agent support`,
        handoffPriority: 'high',
      });
      const updatedConv = db.getConversationById(conversationId);
      broadcastToVisitor(conv.visitorId, {
        type: 'message:new',
        data: { message: fallbackMsg, conversation: updatedConv },
      });
      broadcastToWorkspace(conv.workspaceId, {
        type: 'message:new',
        data: { message: fallbackMsg, conversation: updatedConv },
      });
      return { handled: false, reason: abuseCheck.code || 'abuse_blocked', aiMessage: fallbackMsg };
    }

    // Phase 10H: Immediately emit ai_typing_start before Smart Response Router runs
    broadcastToVisitor(conv.visitorId, {
      type: 'agent:typing',
      event: 'ai_typing_start',
      data: {
        conversationId,
        workspaceId: conv.workspaceId,
        isTyping: true,
        typingType: 'ai',
        agentName: aiConfig.botName || 'AI Assistant',
      },
    });

    // 5b. Phase 10H: Smart Response Routing (Deterministic FAQ, Structured KB, Policy URL, or Strong KB match)
    // High-confidence matches return directly with 0 AI calls, bypassing OpenRouter and consuming zero AI quota.
    const smartRouting = await smartResponseRouter.route({
      workspaceId: conv.workspaceId,
      siteId,
      text,
      conversationId,
    });

    if (!smartRouting.aiRequired && smartRouting.matched && smartRouting.answer) {
      console.log(`[AIEngine] Smart Response Router matched mode=${smartRouting.responseMode} confidence=${smartRouting.confidence} cached=${Boolean(smartRouting.cached)} (0 OpenRouter calls)`);

      // Natural brief processing delay for deterministic responses (avoids jarring 0ms flash)
      await new Promise((resolve) => setTimeout(resolve, 180));

      const now = new Date().toISOString();
      let answerText = smartRouting.answer.slice(0, 4000);
      if (leadCapturePrompt) {
        answerText = `${answerText.trim()}\n\nBy the way, ${leadCapturePrompt}`;
      }

      const directMessage: Message = {
        id: `msg_router_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        conversationId,
        siteId,
        workspaceId: conv.workspaceId,
        senderType: 'bot',
        senderId: 'ai_bot_agent',
        senderName: aiConfig.botName || 'AI Assistant',
        senderAvatar: aiConfig.botAvatar || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
        text: answerText,
        isInternalNote: false,
        timestamp: now,
        read: false,
        citations: smartRouting.citations || (smartRouting.sourceUrl ? [smartRouting.sourceUrl] : []),
        responseMode: smartRouting.responseMode,
        aiUsed: false,
        confidence: smartRouting.confidence,
        sourceUrl: smartRouting.sourceUrl,
      };

      const createdMsg = db.createMessage(directMessage);
      const updatedConv = db.getConversationById(conversationId);

      // Stop AI typing indicator with authoritative event
      broadcastToVisitor(conv.visitorId, {
        type: 'agent:typing',
        event: 'ai_typing_stop',
        data: {
          conversationId,
          workspaceId: conv.workspaceId,
          isTyping: false,
          typingType: 'ai',
        },
      });

      // Broadcast new message to visitor and workspace
      broadcastToVisitor(conv.visitorId, {
        type: 'message:new',
        data: {
          message: createdMsg,
          conversation: updatedConv,
        },
      });

      broadcastToWorkspace(conv.workspaceId, {
        type: 'message:new',
        data: {
          message: createdMsg,
          conversation: updatedConv,
        },
      });

      // Record analytics event
      AnalyticsService.getInstance().recordEvent({
        workspaceId: conv.workspaceId,
        siteId,
        visitorId: conv.visitorId,
        type: 'ai_response',
        data: {
          conversationId,
          responseMode: smartRouting.responseMode,
          aiUsed: false,
          confidence: smartRouting.confidence,
          sourceId: smartRouting.sourceId,
          sourceUrl: smartRouting.sourceUrl,
          cached: smartRouting.cached,
          citations: createdMsg.citations,
        },
        timestamp: now,
      });

      this.stats.requestsTotal++;
      this.stats.requestsSuccessful++;

      return { handled: true, aiMessage: createdMsg };
    }

    // 6. Pre-flight Quota Check (Phase 9D-1: Authoritative Plan Quotas & Custom Overrides)
    const quotaPreflight = await aiQuotaService.preflightAndReserveQuota(conv.workspaceId);
    if (!quotaPreflight.allowed) {
      broadcastToVisitor(conv.visitorId, {
        type: 'agent:typing',
        event: 'ai_typing_stop',
        data: { conversationId, workspaceId: conv.workspaceId, isTyping: false, typingType: 'ai' },
      });
      if (quotaPreflight.reason === 'quota_exceeded') {
        // Fallback: Post deterministic visitor-safe notification message without calling AI provider
        const fallbackText = aiQuotaService.getQuotaExceededFallbackMessage();
        const fallbackMsg: Message = {
          id: `msg_ai_fallback_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          conversationId,
          siteId,
          workspaceId: conv.workspaceId,
          senderType: 'bot',
          senderId: 'ai_bot_agent',
          senderName: aiConfig.botName || 'AI Assistant',
          senderAvatar: aiConfig.botAvatar || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
          text: fallbackText,
          isInternalNote: false,
          timestamp: new Date().toISOString(),
          read: false,
        };
        db.createMessage(fallbackMsg);
        db.updateConversation(conv.id, {
          handoffRequired: true,
          handoffReason: 'AI quota exceeded; transferred to human agent support',
          handoffPriority: 'high',
        });
        const updatedConv = db.getConversationById(conversationId);
        broadcastToVisitor(conv.visitorId, {
          type: 'message:new',
          data: { message: fallbackMsg, conversation: updatedConv },
        });
        broadcastToWorkspace(conv.workspaceId, {
          type: 'message:new',
          data: { message: fallbackMsg, conversation: updatedConv },
        });
        return { handled: false, reason: 'quota_exceeded' };
      }
      return { handled: false, reason: quotaPreflight.reason };
    }

    // 7. Rate Limit & Usage Checks (Sliding window per visitor/workspace/website)
    const rateLimitCheck = this.checkRateLimits(visitorId, conv.workspaceId, siteId);
    if (!rateLimitCheck.allowed) {
      await aiQuotaService.releaseReservation(conv.workspaceId);
      await aiQuotaService.recordOutcome(conv.workspaceId, { success: false, rateLimited: true });
      this.stats.requestsRateLimited++;
      console.warn(`[AIEngine] Rate limit exceeded for visitor ${visitorId} / workspace ${conv.workspaceId}: ${rateLimitCheck.reason}`);
      broadcastToVisitor(conv.visitorId, {
        type: 'agent:typing',
        event: 'ai_typing_stop',
        data: { conversationId, workspaceId: conv.workspaceId, isTyping: false, typingType: 'ai' },
      });
      return { handled: false, reason: rateLimitCheck.reason };
    }

    // 8. Provider availability (OpenRouter primary)
    const aiService = AIService.getInstance();
    const configStatus = aiService.getConfigurationStatus();
    if (!configStatus.configured) {
      await aiQuotaService.releaseReservation(conv.workspaceId);
      console.warn(`[AIEngine] ${configStatus.reason || 'AI provider not configured'}`);

      // Stop AI typing indicator
      broadcastToVisitor(conv.visitorId, {
        type: 'agent:typing',
        event: 'ai_typing_stop',
        data: { conversationId, workspaceId: conv.workspaceId, isTyping: false, typingType: 'ai' },
      });

      // Provide safe fallback response instead of silent empty silence
      const fallbackText = aiConfig.humanHandoffMessage || 'Thank you for your message. An agent will be with you shortly.';
      const fallbackMsg: Message = {
        id: `msg_ai_noconfig_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        conversationId,
        siteId,
        workspaceId: conv.workspaceId,
        senderType: 'bot',
        senderId: 'ai_bot_agent',
        senderName: aiConfig.botName || 'AI Assistant',
        senderAvatar: aiConfig.botAvatar || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
        text: fallbackText,
        isInternalNote: false,
        timestamp: new Date().toISOString(),
        read: false,
        responseMode: 'ai_fallback',
        aiUsed: false,
      };
      db.createMessage(fallbackMsg);
      const updatedConv = db.getConversationById(conversationId);
      broadcastToVisitor(conv.visitorId, {
        type: 'message:new',
        data: { message: fallbackMsg, conversation: updatedConv },
      });
      broadcastToWorkspace(conv.workspaceId, {
        type: 'message:new',
        data: { message: fallbackMsg, conversation: updatedConv },
      });

      return { handled: true, aiMessage: fallbackMsg };
    }

    // Pre-provider killswitch and circuit breaker checks
    if (this.isKillswitchEngaged()) {
      await aiQuotaService.releaseReservation(conv.workspaceId);
      broadcastToVisitor(conv.visitorId, {
        type: 'agent:typing',
        event: 'ai_typing_stop',
        data: { conversationId, workspaceId: conv.workspaceId, isTyping: false, typingType: 'ai' },
      });
      return { handled: false, reason: 'killswitch_active' };
    }
    const providerCb = aiAbuseService.isProviderInCooldown();
    if (providerCb.inCooldown) {
      await aiQuotaService.releaseReservation(conv.workspaceId);
      broadcastToVisitor(conv.visitorId, {
        type: 'agent:typing',
        event: 'ai_typing_stop',
        data: { conversationId, workspaceId: conv.workspaceId, isTyping: false, typingType: 'ai' },
      });
      return { handled: false, reason: 'PROVIDER_COOLDOWN' };
    }

    // 9. Idempotency guard: Prevent concurrent overlapping AI calls for the same conversation
    if (this.inFlightConversations.has(conversationId)) {
      await aiQuotaService.releaseReservation(conv.workspaceId);
      broadcastToVisitor(conv.visitorId, {
        type: 'agent:typing',
        event: 'ai_typing_stop',
        data: { conversationId, workspaceId: conv.workspaceId, isTyping: false, typingType: 'ai' },
      });
      return { handled: false, reason: 'An AI response is already currently generating for this conversation' };
    }

    this.inFlightConversations.add(conversationId);
    this.stats.requestsTotal++;

    try {
      // 8. Grounded Knowledge Base Retrieval (Strictly isolated by website and workspace)
      // Only retrieves relevant snippets matching user query, preventing context bloat and hallucination
      const groundedRetrieval = retrieveRelevantKnowledge(conv.workspaceId, siteId, text);

      // Ingest matching canned responses if relevant
      const cannedResponses = db.getCannedResponses(conv.workspaceId);
      const matchingCanned = cannedResponses.filter(
        (c) => text.toLowerCase().includes(c.shortcut.toLowerCase()) || text.toLowerCase().includes(c.title.toLowerCase())
      );
      const cannedSnippets = matchingCanned.map((c) => `[FAQ Shortcut ${c.shortcut} (${c.title})]: ${c.content}`);

      const combinedKnowledge = [...groundedRetrieval.snippets, ...cannedSnippets];

      // 9. Fetch recent conversation history (max 8 messages for context window)
      const historyMessages = db.getMessagesByConversation(conversationId).slice(-8);
      const formattedHistory = historyMessages.map((m) => ({
        role: (m.senderType === 'agent' || m.senderType === 'bot' ? 'model' : 'user') as 'model' | 'user',
        text: m.text,
        senderName: m.senderName,
      }));

      // 10. Call AI Provider with timeout
      let effectiveSystemPrompt = aiConfig.systemPrompt || 'You are an intelligent customer support assistant. Answer questions clearly and helpfully.';
      if (leadCapturePrompt) {
        effectiveSystemPrompt += `\n\n[LEAD QUALIFICATION INSTRUCTION]: Answer the visitor's question accurately using grounded knowledge. At the very end of your response, courteously ask this qualification question to continue assisting them: "${leadCapturePrompt}". Do not ask any other contact or personal questions.`;
      }

      const requestPayload: AIProviderRequest = {
        systemPrompt: effectiveSystemPrompt,
        conversationHistory: formattedHistory,
        knowledgeContext: combinedKnowledge,
        websiteContext: {
          name: site.name,
          domain: site.domain,
        },
        visitorMessage: text,
        onStreamChunk: (chunkText: string, fullAggregatedText: string) => {
          // Forward partial output through WebSocket architecture without persisting intermediate fragments
          broadcastToVisitor(conv.visitorId, {
            type: 'message:stream',
            data: {
              conversationId,
              delta: chunkText,
              text: fullAggregatedText,
            },
          });
        },
      };

      const provider = aiService.getProvider();
      console.log(`[AIEngine] provider=${provider.name} Generating response for conversation=${conversationId} (Citations: ${groundedRetrieval.citations.join(', ') || 'None'})`);
      const response = await provider.generateResponse(requestPayload, 25000);

      // 11. Create & Persist ONLY the final completed AI response into standard message pipeline & Firestore
      const now = new Date().toISOString();
      const aiMessage: Message = {
        id: `msg_ai_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        conversationId,
        siteId,
        workspaceId: conv.workspaceId,
        senderType: 'bot',
        senderId: 'ai_bot_agent',
        senderName: aiConfig.botName || 'AI Assistant',
        senderAvatar: aiConfig.botAvatar || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
        text: response.text.slice(0, 4000),
        isInternalNote: false,
        timestamp: now,
        read: false,
        citations: groundedRetrieval.citations,
        responseMode: 'ai_fallback',
        aiUsed: true,
      };

      // Persist in DB (and auto-sync to Cloud Firestore)
      const createdMsg = db.createMessage(aiMessage);
      const updatedConv = db.getConversationById(conversationId);

      // Record AI Response Analytics Event
      AnalyticsService.getInstance().recordEvent({
        workspaceId: conv.workspaceId,
        siteId,
        visitorId: conv.visitorId,
        type: 'ai_response',
        data: {
          conversationId,
          citations: groundedRetrieval.citations,
          hasCitations: (groundedRetrieval.citations || []).length > 0,
          tokens: response.usage?.totalTokens,
          responseMode: 'ai_fallback',
          aiUsed: true,
        },
        timestamp: now,
      });

      // Stop visitor typing indicator
      broadcastToVisitor(conv.visitorId, {
        type: 'agent:typing',
        event: 'ai_typing_stop',
        data: {
          conversationId,
          workspaceId: conv.workspaceId,
          isTyping: false,
          typingType: 'ai',
        },
      });

      // 12. Broadcast to Visitor & Workspace Agent Dashboards
      broadcastToVisitor(conv.visitorId, {
        type: 'message:new',
        data: {
          message: createdMsg,
          conversation: updatedConv,
        },
      });

      broadcastToWorkspace(conv.workspaceId, {
        type: 'message:new',
        data: {
          message: createdMsg,
          conversation: updatedConv,
        },
      });

      // Update statistics & usage tracking
      this.stats.requestsSuccessful++;
      if (response.usage?.totalTokens) {
        this.stats.tokensUsed += response.usage.totalTokens;
      }
      this.recordUsage(visitorId, conv.workspaceId, siteId, response.usage?.totalTokens);
      await aiQuotaService.recordOutcome(conv.workspaceId, {
        success: true,
        tokens: response.usage?.totalTokens,
      });
      aiAbuseService.recordProviderSuccess();
      db.incrementGlobalAiQueries();

      return { handled: true, aiMessage: createdMsg };
    } catch (err: any) {
      this.stats.requestsFailed++;
      const activeProvider = aiService.getActiveProviderName();
      console.error(`[AIEngine] provider=${activeProvider} AI Generation failure:`, err.message || err);

      await aiQuotaService.recordOutcome(conv.workspaceId, {
        success: false,
        error: err.message || 'AI Generation failure',
      });
      aiAbuseService.recordProviderFailure(err.message || 'AI Generation failure');

      // Stop AI typing indicator
      broadcastToVisitor(conv.visitorId, {
        type: 'agent:typing',
        event: 'ai_typing_stop',
        data: {
          conversationId,
          workspaceId: conv.workspaceId,
          isTyping: false,
          typingType: 'ai',
        },
      });

      // Post safe configured fallback response so customer never receives silence
      const fallbackText = aiConfig.humanHandoffMessage ||
        'I apologize, but I am having trouble connecting right now. Connecting you with our support team.';
      const fallbackMsg: Message = {
        id: `msg_ai_err_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        conversationId,
        siteId,
        workspaceId: conv.workspaceId,
        senderType: 'bot',
        senderId: 'ai_bot_agent',
        senderName: aiConfig.botName || 'AI Assistant',
        senderAvatar: aiConfig.botAvatar || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
        text: fallbackText,
        isInternalNote: false,
        timestamp: new Date().toISOString(),
        read: false,
        responseMode: 'ai_fallback',
        aiUsed: false,
      };
      const createdFallback = db.createMessage(fallbackMsg);
      const updatedConv = db.getConversationById(conversationId);

      broadcastToVisitor(conv.visitorId, {
        type: 'message:new',
        data: { message: createdFallback, conversation: updatedConv },
      });
      broadcastToWorkspace(conv.workspaceId, {
        type: 'message:new',
        data: { message: createdFallback, conversation: updatedConv },
      });

      return { handled: true, aiMessage: createdFallback };
    } finally {
      // Unconditional cleanup: Ensure typing is stopped and inFlight flag cleared
      broadcastToVisitor(conv.visitorId, {
        type: 'agent:typing',
        event: 'ai_typing_stop',
        data: {
          conversationId,
          workspaceId: conv.workspaceId,
          isTyping: false,
          typingType: 'ai',
        },
      });
      this.inFlightConversations.delete(conversationId);
      this.stats.lastUpdated = new Date().toISOString();
    }
  }

  /**
   * Validates sliding window rate limits per visitor, workspace, and website daily quotas
   */
  private checkRateLimits(
    visitorId: string,
    workspaceId: string,
    siteId: string
  ): { allowed: boolean; reason?: string } {
    const now = Date.now();
    const oneMinAgo = now - 60000;
    const todayStr = new Date().toISOString().slice(0, 10);

    // 1. Visitor per-minute limit
    const vList = (this.visitorMinuteRequests.get(visitorId) || []).filter((t) => t > oneMinAgo);
    if (vList.length >= this.MAX_PER_VISITOR_PER_MIN) {
      return { allowed: false, reason: 'Visitor rate limit exceeded (maximum 8 AI queries per minute)' };
    }
    vList.push(now);
    this.visitorMinuteRequests.set(visitorId, vList);

    // 2. Workspace per-minute limit
    const wsList = (this.workspaceMinuteRequests.get(workspaceId) || []).filter((t) => t > oneMinAgo);
    if (wsList.length >= this.MAX_PER_WORKSPACE_PER_MIN) {
      return { allowed: false, reason: 'Workspace concurrent rate limit reached. Please wait a moment.' };
    }
    wsList.push(now);
    this.workspaceMinuteRequests.set(workspaceId, wsList);

    // 3. Website daily limit
    const siteDaily = this.websiteDailyCount.get(siteId);
    if (siteDaily && siteDaily.date === todayStr && siteDaily.count >= this.MAX_PER_WEBSITE_DAILY) {
      return { allowed: false, reason: 'Website daily AI quota reached (250 queries/day)' };
    }

    return { allowed: true };
  }

  private recordUsage(visitorId: string, workspaceId: string, siteId: string, tokens?: number) {
    const todayStr = new Date().toISOString().slice(0, 10);

    // Update workspace daily count
    const wsDaily = this.workspaceDailyCount.get(workspaceId);
    if (wsDaily && wsDaily.date === todayStr) {
      wsDaily.count++;
    } else {
      this.workspaceDailyCount.set(workspaceId, { date: todayStr, count: 1 });
    }

    // Update website daily count
    const siteDaily = this.websiteDailyCount.get(siteId);
    if (siteDaily && siteDaily.date === todayStr) {
      siteDaily.count++;
    } else {
      this.websiteDailyCount.set(siteId, { date: todayStr, count: 1 });
    }
  }

  // Debugging & Admin Test Panel Method for Grounded Knowledge Evaluation
  public async testKnowledgeGrounding(
    workspaceId: string,
    siteId: string,
    question: string
  ): Promise<{
    question: string;
    retrievedKnowledge: GroundedRetrievalResult['matchedRecords'];
    citations: string[];
    answer: string;
    confidenceScore: number;
    latencyMs: number;
  }> {
    const startTime = Date.now();
    const site = db.getWebsiteById(siteId) || { name: 'Acme Cloud Platform', domain: 'acmecloud.io' };
    const aiConfig = db.getAIAgentConfig(workspaceId);

    const groundedRetrieval = retrieveRelevantKnowledge(workspaceId, siteId, question);

    const provider = AIService.getInstance().getProvider();
    const requestPayload: AIProviderRequest = {
      systemPrompt: aiConfig.systemPrompt || 'You are an intelligent customer support assistant.',
      conversationHistory: [],
      knowledgeContext: groundedRetrieval.snippets,
      websiteContext: {
        name: site.name,
        domain: site.domain,
      },
      visitorMessage: question,
    };

    let answer = '';
    try {
      const response = await provider.generateResponse(requestPayload, 15000);
      answer = response.text;
    } catch (primaryErr: any) {
      if (provider.name !== 'gemini' && process.env.GEMINI_API_KEY) {
        console.warn(`[AIEngine] Primary provider ${provider.name} failed (${primaryErr.message}). Falling back to Gemini...`);
        try {
          const geminiProvider = AIService.getInstance().getProvider('gemini');
          const response = await geminiProvider.generateResponse(requestPayload, 15000);
          answer = response.text;
        } catch (e) {
          answer = groundedRetrieval.snippets.length > 0
            ? `Based on your configured knowledge:\n${groundedRetrieval.snippets[0].slice(0, 300)}...`
            : 'No direct knowledge articles matched this question yet.';
        }
      } else if (groundedRetrieval.snippets.length > 0) {
        answer = `Based on your configured knowledge:\n${groundedRetrieval.snippets[0].slice(0, 300)}...`;
      } else {
        answer = 'No direct knowledge articles matched this question yet. You can add FAQs or crawl your website to train the AI.';
      }
    }
    const latencyMs = Date.now() - startTime;
    const topScore = groundedRetrieval.matchedRecords.length > 0 ? groundedRetrieval.matchedRecords[0].relevanceScore : 0;
    const confidenceScore = topScore > 0 ? Math.min(1.0, Math.max(0.65, Number((topScore / 15.0).toFixed(2)))) : 0.85;

    return {
      question,
      retrievedKnowledge: groundedRetrieval.matchedRecords,
      citations: groundedRetrieval.citations,
      answer,
      confidenceScore,
      latencyMs,
    };
  }

  /**
   * Phase 10B: Agent assistance to suggest a professional draft reply.
   * Uses recent messages and knowledge base grounding.
   * Respects killswitch, quota limits, abuse protection.
   * Does NOT auto-send or persist the message.
   */
  public async generateAgentSuggestion(conversationId: string): Promise<{
    suggestion: string;
    citations: string[];
  }> {
    const conv = db.getConversationById(conversationId);
    if (!conv) throw new Error('Conversation not found');

    // Check killswitch
    if (this.isKillswitchEngaged()) {
      throw new Error('AI Assistant is currently paused by global killswitch.');
    }

    // Check quota
    const quotaPreflight = await aiQuotaService.preflightAndReserveQuota(conv.workspaceId);
    if (!quotaPreflight.allowed) {
      throw new Error(`AI quota exceeded: ${quotaPreflight.reason}`);
    }

    const messages = db.getMessagesByConversation(conversationId);
    const lastVisitorMessage = [...messages].reverse().find((m) => m.senderType === 'visitor');
    const queryText = lastVisitorMessage ? lastVisitorMessage.text : conv.summary || 'Customer support inquiry';

    const groundedRetrieval = retrieveRelevantKnowledge(conv.workspaceId, conv.siteId, queryText);
    const site = db.getWebsiteById(conv.siteId) || { name: 'Live Support', domain: 'example.com' };
    const aiConfig = db.getAIAgentConfig(conv.workspaceId);

    // Build recent conversation history (last 6 messages)
    const history: Array<{ role: 'user' | 'assistant'; text: string }> = messages
      .filter((m) => !m.isInternalNote)
      .slice(-6)
      .map((m) => ({
        role: m.senderType === 'visitor' ? ('user' as const) : ('assistant' as const),
        text: m.text,
      }));

    const provider = AIService.getInstance().getProvider();
    const requestPayload: AIProviderRequest = {
      systemPrompt:
        aiConfig?.systemPrompt ||
        'You are an expert customer support agent assistant. Draft a polite, clear, professional, and helpful response for the human agent to review and send to the visitor.',
      conversationHistory: history,
      knowledgeContext: groundedRetrieval.snippets,
      websiteContext: {
        name: site.name,
        domain: site.domain,
      },
      visitorMessage: queryText,
    };

    let suggestionText = '';
    try {
      const response = await provider.generateResponse(requestPayload, 15000);
      suggestionText = response.text;
      await aiQuotaService.recordOutcome(conv.workspaceId, {
        success: true,
        tokens: response.usage?.totalTokens,
      });
      aiAbuseService.recordProviderSuccess();
    } catch (err: any) {
      await aiQuotaService.releaseReservation(conv.workspaceId);
      console.warn('[AIEngine] Primary provider failed for agent suggestion, using fallback:', err.message);
      if (groundedRetrieval.snippets.length > 0) {
        suggestionText = `Hello! Thank you for reaching out. Regarding your inquiry, here is what our documentation states:\n\n${groundedRetrieval.snippets[0].slice(0, 300)}...\n\nPlease let me know if you need any further assistance!`;
      } else {
        suggestionText = `Hello! Thank you for contacting us. I would be glad to assist you with this. Could you please provide a few more details so I can resolve this for you as quickly as possible?`;
      }
    }

    return {
      suggestion: suggestionText,
      citations: groundedRetrieval.citations || [],
    };
  }
}
