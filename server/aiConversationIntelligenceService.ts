/**
 * Phase 10E: Advanced AI Agent & Conversation Intelligence Service
 * OmniChat — AI Support Employee & Human Copilot Architecture
 *
 * Distinguishes between:
 * 1. AI CUSTOMER RESPONSE (public chat widget, handled in aiEngine)
 * 2. AI AGENT ASSISTANCE (inbox copilot suggestions, draft replies, knowledge search)
 * 3. AI CONVERSATION INTELLIGENCE (summary, intent, sentiment, next action, quality, handoff brief)
 * 4. DETERMINISTIC BUSINESS LOGIC (zero OpenRouter calls for non-AI workflows)
 */

import { db } from './db';
import { AIService, AIProviderRequest } from './aiProvider';
import { AIEngine, retrieveRelevantKnowledge } from './aiEngine';
import { AIIntelligence } from './aiIntelligence';
import { aiQuotaService } from './aiQuotaService';
import { aiAbuseService } from './aiAbuseService';
import type {
  Conversation,
  Message,
  Visitor,
  AIRequestType,
  ConversationAIAnalysis,
  KnowledgeGap,
  ConversationSummaryResult,
  SuggestedReplyResult,
  IntentIntelligenceResult,
  SentimentIntelligenceResult,
  CustomerTone,
  NextActionResult,
  HandoffBriefResult,
  ResolutionDetectionResult,
  ResolutionDetectionStatus,
  ConversationQualityResult,
  MissingInfoResult,
  GroundedSourceItem,
} from '../src/types';

export interface IntelligenceOptions {
  forceRefresh?: boolean;
  requestingUserId?: string;
}

export class AIConversationIntelligenceService {
  private static instance: AIConversationIntelligenceService;

  private constructor() {}

  public static getInstance(): AIConversationIntelligenceService {
    if (!AIConversationIntelligenceService.instance) {
      AIConversationIntelligenceService.instance = new AIConversationIntelligenceService();
    }
    return AIConversationIntelligenceService.instance;
  }

  // ─────────────────────────────────────────────────────────────
  // 1. CONVERSATION SUMMARY
  // ─────────────────────────────────────────────────────────────
  public async generateSummary(
    workspaceId: string,
    conversationId: string,
    options: IntelligenceOptions = {}
  ): Promise<{ summary: ConversationSummaryResult; fromCache: boolean; model: string }> {
    const conv = this.validateAndGetConversation(workspaceId, conversationId);
    const version = db.getConversationMessageVersion(conversationId);

    // 1. Cache Check
    if (!options.forceRefresh) {
      const cached = db.getConversationAiAnalysis(workspaceId, conversationId, 'conversation_summary');
      if (cached && cached.sourceMessageVersion === version && cached.result) {
        return { summary: cached.result, fromCache: true, model: cached.model };
      }
    }

    const messages = db.getMessagesByConversation(conversationId).filter((m) => !m.isInternalNote);
    const visitor = db.getVisitorById(conv.visitorId);

    // Deterministic fallback structure from Phase 8 AIIntelligence
    const phase8 = AIIntelligence.getInstance().analyzeConversation({
      conversation: conv,
      messages,
      visitor: visitor || undefined,
    });

    let summaryResult: ConversationSummaryResult = {
      mainIssue: messages[0]?.text || 'General customer inquiry',
      context: `Customer on ${visitor?.currentPage || 'website'}. Lead score: ${conv.leadScore || 0}`,
      customerAlreadyTried: 'Customer initiated support chat.',
      questionsAsked: messages.filter((m) => m.senderType === 'visitor').map((m) => m.text).slice(0, 5),
      agentAnswered: messages.filter((m) => m.senderType !== 'visitor').map((m) => m.text).slice(0, 5),
      unresolvedIssues: messages[messages.length - 1]?.senderType === 'visitor' ? [messages[messages.length - 1].text] : [],
      intent: conv.intent || phase8.intent || 'General Question',
      recommendedNextAction: phase8.handoffRequired ? 'Connect with human agent' : 'Provide requested information',
      rawText: phase8.summary,
    };

    let modelUsed = 'deterministic-phase8';
    let tokenUsage: { promptTokens?: number; completionTokens?: number; totalTokens?: number } | undefined;

    // Check if OpenRouter is configured & killswitch/quota allows
    const canCallAI = this.canPerformAICall(workspaceId);
    if (canCallAI.allowed) {
      const quota = await aiQuotaService.preflightAndReserveQuota(workspaceId);
      if (quota.allowed) {
        try {
          const provider = AIService.getInstance().getProvider();
          const prompt = `You are a conversation intelligence analyst for customer support. Analyze this conversation and return a valid JSON object ONLY with the following keys:
{
  "mainIssue": "Short description of the customer's core problem",
  "context": "Key customer context (page, intent, account)",
  "customerAlreadyTried": "What steps the customer attempted",
  "questionsAsked": ["list of key questions asked by visitor"],
  "agentAnswered": ["key points addressed so far"],
  "unresolvedIssues": ["current outstanding issues"],
  "intent": "Customer's primary intent",
  "recommendedNextAction": "Recommended next action for the agent"
}`;

          const history = messages.slice(-10).map((m) => ({
            role: m.senderType === 'visitor' ? ('user' as const) : ('assistant' as const),
            text: m.text,
          }));

          const response = await provider.generateResponse(
            {
              systemPrompt: prompt,
              conversationHistory: history,
              visitorMessage: 'Please provide the structured summary in JSON.',
            },
            15000
          );

          modelUsed = response.model || 'openrouter';
          tokenUsage = response.usage;

          try {
            const parsed = JSON.parse(response.text.replace(/```json|```/g, '').trim());
            summaryResult = {
              mainIssue: parsed.mainIssue || summaryResult.mainIssue,
              context: parsed.context || summaryResult.context,
              customerAlreadyTried: parsed.customerAlreadyTried || summaryResult.customerAlreadyTried,
              questionsAsked: Array.isArray(parsed.questionsAsked) ? parsed.questionsAsked : summaryResult.questionsAsked,
              agentAnswered: Array.isArray(parsed.agentAnswered) ? parsed.agentAnswered : summaryResult.agentAnswered,
              unresolvedIssues: Array.isArray(parsed.unresolvedIssues) ? parsed.unresolvedIssues : summaryResult.unresolvedIssues,
              intent: parsed.intent || summaryResult.intent,
              recommendedNextAction: parsed.recommendedNextAction || summaryResult.recommendedNextAction,
              rawText: response.text,
            };
          } catch {
            summaryResult.rawText = response.text;
          }

          await aiQuotaService.recordOutcome(workspaceId, {
            success: true,
            tokens: response.usage?.totalTokens,
          });
          aiAbuseService.recordProviderSuccess();
        } catch (err: any) {
          await aiQuotaService.releaseReservation(workspaceId);
          console.warn('[AIConversationIntelligence] Provider summary call failed, falling back to deterministic:', err.message);
        }
      }
    }

    // Persist in Analysis Cache
    db.saveConversationAiAnalysis({
      workspaceId,
      conversationId,
      type: 'conversation_summary',
      result: summaryResult,
      model: modelUsed,
      sourceMessageVersion: version,
      tokenUsage,
      status: 'completed',
    });

    // Also update conversation summary field in DB
    db.updateConversation(conversationId, { summary: summaryResult.mainIssue || summaryResult.rawText });

    return { summary: summaryResult, fromCache: false, model: modelUsed };
  }

  // ─────────────────────────────────────────────────────────────
  // 2. SUGGESTED REPLY (KNOWLEDGE-GROUNDED)
  // ─────────────────────────────────────────────────────────────
  public async suggestReply(
    workspaceId: string,
    conversationId: string,
    options: IntelligenceOptions = {}
  ): Promise<{ suggestion: SuggestedReplyResult; fromCache: boolean; model: string }> {
    const conv = this.validateAndGetConversation(workspaceId, conversationId);
    const version = db.getConversationMessageVersion(conversationId);

    // 1. Cache Check
    if (!options.forceRefresh) {
      const cached = db.getConversationAiAnalysis(workspaceId, conversationId, 'suggested_reply');
      if (cached && cached.sourceMessageVersion === version && cached.result) {
        return { suggestion: cached.result, fromCache: true, model: cached.model };
      }
    }

    const messages = db.getMessagesByConversation(conversationId).filter((m) => !m.isInternalNote);
    const lastVisitorMsg = [...messages].reverse().find((m) => m.senderType === 'visitor');
    const queryText = lastVisitorMsg ? lastVisitorMsg.text : conv.summary || 'Customer inquiry';

    // Phase 3 & 10A Grounded Retrieval (REUSE EXISTING ENGINE)
    const grounded = retrieveRelevantKnowledge(workspaceId, conv.siteId, queryText);
    const site = db.getWebsiteById(conv.siteId) || { name: 'Live Support', domain: 'example.com' };

    const sources: GroundedSourceItem[] = (grounded.matchedRecords || []).slice(0, 3).map((r) => ({
      id: r.id,
      title: r.title,
      snippet: r.snippet,
      sourceUrl: r.sourceUrl,
      category: r.category,
    }));

    // If no knowledge exists, detect knowledge gap!
    const hasKnowledge = grounded.snippets && grounded.snippets.length > 0;
    let insufficientInfo = !hasKnowledge;
    let knowledgeGapDetected = !hasKnowledge;

    if (knowledgeGapDetected && lastVisitorMsg) {
      db.createKnowledgeGap({
        workspaceId,
        conversationId,
        question: lastVisitorMsg.text,
        relatedIntent: conv.intent,
        source: 'suggested_reply',
        status: 'New',
      });
    }

    let suggestedText = '';
    let confidence: 'high' | 'medium' | 'low' = 'medium';
    let modelUsed = 'deterministic-grounded';
    let tokenUsage: { promptTokens?: number; completionTokens?: number; totalTokens?: number } | undefined;

    if (!hasKnowledge) {
      suggestedText =
        'Insufficient business information. I do not have verified knowledge in our documentation to answer this question accurately. Would you like me to connect you with a support specialist?';
      confidence = 'low';
    } else {
      suggestedText = `Based on our documentation:\n\n${grounded.snippets[0].slice(0, 300)}...\n\nPlease let me know if you need additional details!`;
      confidence = 'high';
    }

    // Call OpenRouter if available & allowed
    const canCallAI = this.canPerformAICall(workspaceId);
    if (canCallAI.allowed && hasKnowledge) {
      const quota = await aiQuotaService.preflightAndReserveQuota(workspaceId);
      if (quota.allowed) {
        try {
          const provider = AIService.getInstance().getProvider();
          const systemPrompt = `You are an expert customer support agent copilot. Draft a concise, helpful, and professional reply for the human agent to review.
STRICT RULE: Only use facts from the verified knowledge below. If the knowledge does not have the answer, state "Insufficient business information" and do NOT hallucinate policies, prices, or answers.`;

          const history = messages.slice(-6).map((m) => ({
            role: m.senderType === 'visitor' ? ('user' as const) : ('assistant' as const),
            text: m.text,
          }));

          const res = await provider.generateResponse(
            {
              systemPrompt,
              conversationHistory: history,
              knowledgeContext: grounded.snippets,
              websiteContext: { name: site.name, domain: site.domain },
              visitorMessage: queryText,
            },
            15000
          );

          suggestedText = res.text;
          modelUsed = res.model || 'openrouter';
          tokenUsage = res.usage;

          if (suggestedText.toLowerCase().includes('insufficient business information') || suggestedText.toLowerCase().includes('do not have')) {
            confidence = 'low';
            insufficientInfo = true;
          } else {
            confidence = 'high';
          }

          await aiQuotaService.recordOutcome(workspaceId, {
            success: true,
            tokens: res.usage?.totalTokens,
          });
          aiAbuseService.recordProviderSuccess();
        } catch (err: any) {
          await aiQuotaService.releaseReservation(workspaceId);
          console.warn('[AIConversationIntelligence] Provider suggested_reply failed, using grounded fallback:', err.message);
        }
      }
    }

    const result: SuggestedReplyResult = {
      suggestedResponse: suggestedText,
      confidence,
      sources,
      insufficientInfo,
      knowledgeGapDetected,
    };

    db.saveConversationAiAnalysis({
      workspaceId,
      conversationId,
      type: 'suggested_reply',
      result,
      model: modelUsed,
      sourceMessageVersion: version,
      tokenUsage,
      status: 'completed',
    });

    return { suggestion: result, fromCache: false, model: modelUsed };
  }

  // ─────────────────────────────────────────────────────────────
  // 3. CUSTOMER INTENT INTELLIGENCE
  // ─────────────────────────────────────────────────────────────
  public async analyzeIntent(
    workspaceId: string,
    conversationId: string,
    options: IntelligenceOptions = {}
  ): Promise<{ result: IntentIntelligenceResult; fromCache: boolean }> {
    const conv = this.validateAndGetConversation(workspaceId, conversationId);
    const version = db.getConversationMessageVersion(conversationId);

    if (!options.forceRefresh) {
      const cached = db.getConversationAiAnalysis(workspaceId, conversationId, 'intent_analysis');
      if (cached && cached.sourceMessageVersion === version && cached.result) {
        return { result: cached.result, fromCache: true };
      }
    }

    const messages = db.getMessagesByConversation(conversationId).filter((m) => !m.isInternalNote);

    // Use Phase 8 Intent System (deterministic & fast)
    const phase8 = AIIntelligence.getInstance().analyzeConversation({
      conversation: conv,
      messages,
    });

    let detectedIntent: string = phase8.intent || 'General Question';
    let confidence: number = phase8.intentConfidence || 0.8;
    let source: 'rule' | 'phase8' | 'ai' | 'copilot' = 'phase8';
    let explanation = `Detected based on conversational terms and visitor inquiries: ${phase8.scoreReasons?.join(', ') || 'Keywords identified'}`;

    // Map Phase 8 intent to extensible taxonomy
    const intentMap: Record<string, string> = {
      pricing: 'Pricing Inquiry',
      purchase: 'Purchase Intent',
      support: 'Support Request',
      technical: 'Technical Issue',
      complaint: 'Complaint',
      refund: 'Refund Request',
      sales: 'Sales Inquiry',
      lead: 'Lead Inquiry',
      handoff: 'Human Support Request',
      general: 'General Question',
    };

    if (intentMap[detectedIntent.toLowerCase()]) {
      detectedIntent = intentMap[detectedIntent.toLowerCase()];
    }

    const result: IntentIntelligenceResult = {
      intent: detectedIntent,
      confidence,
      source,
      detectedAt: new Date().toISOString(),
      explanation,
    };

    db.saveConversationAiAnalysis({
      workspaceId,
      conversationId,
      type: 'intent_analysis',
      result,
      model: 'deterministic-phase8',
      sourceMessageVersion: version,
      status: 'completed',
    });

    db.updateConversation(conversationId, { intent: result.intent as any });

    return { result, fromCache: false };
  }

  // ─────────────────────────────────────────────────────────────
  // 4. SENTIMENT / CUSTOMER TONE
  // ─────────────────────────────────────────────────────────────
  public async analyzeSentiment(
    workspaceId: string,
    conversationId: string,
    options: IntelligenceOptions = {}
  ): Promise<{ result: SentimentIntelligenceResult; fromCache: boolean }> {
    const conv = this.validateAndGetConversation(workspaceId, conversationId);
    const version = db.getConversationMessageVersion(conversationId);

    if (!options.forceRefresh) {
      const cached = db.getConversationAiAnalysis(workspaceId, conversationId, 'sentiment_analysis');
      if (cached && cached.sourceMessageVersion === version && cached.result) {
        return { result: cached.result, fromCache: true };
      }
    }

    const messages = db.getMessagesByConversation(conversationId).filter((m) => !m.isInternalNote);
    const phase8 = AIIntelligence.getInstance().analyzeConversation({
      conversation: conv,
      messages,
    });

    const toneMap: Record<string, CustomerTone> = {
      positive: 'Positive',
      neutral: 'Neutral',
      frustrated: 'Frustrated',
      angry: 'Angry',
      urgent: 'Urgent',
      mixed: 'Mixed',
    };

    const detectedTone: CustomerTone = toneMap[phase8.sentiment] || 'Neutral';
    const result: SentimentIntelligenceResult = {
      sentiment: detectedTone,
      confidence: phase8.sentimentConfidence || 0.85,
      detectedAt: new Date().toISOString(),
      explanation: `Customer tone evaluated as ${detectedTone} based on sentiment indicators in chat messages.`,
    };

    db.saveConversationAiAnalysis({
      workspaceId,
      conversationId,
      type: 'sentiment_analysis',
      result,
      model: 'deterministic-phase8',
      sourceMessageVersion: version,
      status: 'completed',
    });

    db.updateConversation(conversationId, { sentiment: detectedTone.toLowerCase() as any });

    return { result, fromCache: false };
  }

  // ─────────────────────────────────────────────────────────────
  // 5. NEXT BEST ACTION RECOMMENDATION
  // ─────────────────────────────────────────────────────────────
  public async recommendNextAction(
    workspaceId: string,
    conversationId: string,
    options: IntelligenceOptions = {}
  ): Promise<{ result: NextActionResult; fromCache: boolean }> {
    const conv = this.validateAndGetConversation(workspaceId, conversationId);
    const version = db.getConversationMessageVersion(conversationId);

    if (!options.forceRefresh) {
      const cached = db.getConversationAiAnalysis(workspaceId, conversationId, 'next_action');
      if (cached && cached.sourceMessageVersion === version && cached.result) {
        return { result: cached.result, fromCache: true };
      }
    }

    const messages = db.getMessagesByConversation(conversationId).filter((m) => !m.isInternalNote);
    const visitor = db.getVisitorById(conv.visitorId);
    const lastMsg = messages[messages.length - 1];

    let action = 'Answer customer question';
    let reason = 'Visitor has asked an open question.';
    let priority: 'low' | 'normal' | 'high' | 'urgent' = 'normal';
    let actionButton: { label: string; actionType: string; payload?: any } | undefined = {
      label: 'Suggest Reply',
      actionType: 'suggest_reply',
    };

    if (conv.handoffRequired || (conv.status === 'open' && !conv.assignedAgentId && conv.priority === 'urgent')) {
      action = 'Assign to available agent';
      reason = 'Conversation has an active human handoff request or urgent priority.';
      priority = 'urgent';
      actionButton = { label: 'Take Over Chat', actionType: 'takeover' };
    } else if (!visitor?.email && (conv.leadScore || 0) >= 40) {
      action = 'Request contact information (Create Lead)';
      reason = 'High engagement detected, but customer email is not yet captured.';
      priority = 'high';
      actionButton = { label: 'Ask for Email', actionType: 'insert_prompt', payload: 'May I have your email address so we can follow up with you?' };
    } else if (conv.status === 'open' && lastMsg?.senderType !== 'visitor') {
      action = 'Wait for customer response or resolve conversation';
      reason = 'Agent has provided the latest answer. Awaiting feedback from visitor.';
      priority = 'low';
      actionButton = { label: 'Mark Resolved', actionType: 'resolve' };
    } else if (conv.intent?.toLowerCase().includes('pricing')) {
      action = 'Share pricing & plan information';
      reason = 'Visitor intent indicates active pricing inquiry.';
      priority = 'high';
    }

    const result: NextActionResult = {
      recommendedAction: action,
      reason,
      priority,
      actionButton,
    };

    db.saveConversationAiAnalysis({
      workspaceId,
      conversationId,
      type: 'next_action',
      result,
      model: 'deterministic-rules',
      sourceMessageVersion: version,
      status: 'completed',
    });

    return { result, fromCache: false };
  }

  // ─────────────────────────────────────────────────────────────
  // 6. HUMAN HANDOFF CONTEXT BRIEF
  // ─────────────────────────────────────────────────────────────
  public async draftHandoffBrief(
    workspaceId: string,
    conversationId: string,
    options: IntelligenceOptions = {}
  ): Promise<{ result: HandoffBriefResult; fromCache: boolean }> {
    const conv = this.validateAndGetConversation(workspaceId, conversationId);
    const version = db.getConversationMessageVersion(conversationId);

    if (!options.forceRefresh) {
      const cached = db.getConversationAiAnalysis(workspaceId, conversationId, 'handoff_summary');
      if (cached && cached.sourceMessageVersion === version && cached.result) {
        return { result: cached.result, fromCache: true };
      }
    }

    // STRICT PRIVACY: Filter out internal notes completely
    const messages = db.getMessagesByConversation(conversationId).filter((m) => !m.isInternalNote);
    const visitor = db.getVisitorById(conv.visitorId);
    const visitorMsgs = messages.filter((m) => m.senderType === 'visitor');
    const aiMsgs = messages.filter((m) => m.senderType !== 'visitor');

    const customerInfo: Record<string, string> = {
      name: visitor?.name || 'Visitor',
      email: visitor?.email || 'Not provided',
      currentPage: visitor?.currentPage || 'Unknown',
      device: visitor?.device || 'Desktop',
      leadScore: String(conv.leadScore || 0),
    };

    const brief: HandoffBriefResult = {
      customerIssue: visitorMsgs[0]?.text || 'Customer requested human support assistance.',
      conversationSummary: conv.summary || (visitorMsgs.map((m) => m.text).join('; ') || 'Live support inquiry'),
      intent: conv.intent || 'Human Support Request',
      customerInformation: customerInfo,
      attemptedSolutions: aiMsgs.map((m) => m.text.slice(0, 120) + '...').slice(0, 3),
      unresolvedQuestion: visitorMsgs[visitorMsgs.length - 1]?.text || 'Awaiting agent consultation',
      recommendedNextStep: 'Greet customer, acknowledge context, and provide direct specialized assistance.',
    };

    db.saveConversationAiAnalysis({
      workspaceId,
      conversationId,
      type: 'handoff_summary',
      result: brief,
      model: 'deterministic-brief',
      sourceMessageVersion: version,
      status: 'completed',
    });

    return { result: brief, fromCache: false };
  }

  // ─────────────────────────────────────────────────────────────
  // 7. AI RESOLUTION DETECTION
  // ─────────────────────────────────────────────────────────────
  public async detectResolution(
    workspaceId: string,
    conversationId: string,
    options: IntelligenceOptions = {}
  ): Promise<{ result: ResolutionDetectionResult; fromCache: boolean }> {
    const conv = this.validateAndGetConversation(workspaceId, conversationId);
    const version = db.getConversationMessageVersion(conversationId);

    if (!options.forceRefresh) {
      const cached = db.getConversationAiAnalysis(workspaceId, conversationId, 'resolution_analysis');
      if (cached && cached.sourceMessageVersion === version && cached.result) {
        return { result: cached.result, fromCache: true };
      }
    }

    const messages = db.getMessagesByConversation(conversationId).filter((m) => !m.isInternalNote);
    const lastMsg = messages[messages.length - 1];

    let status: ResolutionDetectionStatus = 'Unresolved';
    let confidence = 0.8;
    let reasoning = 'Conversation has open customer queries.';

    if (conv.status === 'closed') {
      status = 'Resolved';
      confidence = 1.0;
      reasoning = 'Conversation was formally closed by staff or visitor.';
    } else if (conv.handoffRequired) {
      status = 'Needs Human';
      confidence = 0.95;
      reasoning = 'Handoff flag is active and awaiting human agent assignment.';
    } else if (lastMsg && lastMsg.senderType === 'visitor') {
      const t = lastMsg.text.toLowerCase();
      if (t.includes('thank') || t.includes('perfect') || t.includes('got it') || t.includes('all set') || t.includes('bye')) {
        status = 'Probably Resolved';
        confidence = 0.85;
        reasoning = 'Visitor sent closing acknowledgement or gratitude.';
      } else {
        status = 'Unresolved';
        confidence = 0.9;
        reasoning = 'Last message was sent by visitor awaiting answers.';
      }
    } else if (lastMsg && lastMsg.senderType !== 'visitor') {
      status = 'Probably Resolved';
      confidence = 0.7;
      reasoning = 'Last message was sent by support agent answering the visitor.';
    }

    const result: ResolutionDetectionResult = {
      status,
      confidence,
      reasoning,
    };

    db.saveConversationAiAnalysis({
      workspaceId,
      conversationId,
      type: 'resolution_analysis',
      result,
      model: 'deterministic-resolution',
      sourceMessageVersion: version,
      status: 'completed',
    });

    return { result, fromCache: false };
  }

  // ─────────────────────────────────────────────────────────────
  // 8. CONVERSATION QUALITY ANALYSIS
  // ─────────────────────────────────────────────────────────────
  public async analyzeQuality(
    workspaceId: string,
    conversationId: string,
    options: IntelligenceOptions = {}
  ): Promise<{ result: ConversationQualityResult; fromCache: boolean }> {
    const conv = this.validateAndGetConversation(workspaceId, conversationId);
    const version = db.getConversationMessageVersion(conversationId);

    if (!options.forceRefresh) {
      const cached = db.getConversationAiAnalysis(workspaceId, conversationId, 'conversation_quality');
      if (cached && cached.sourceMessageVersion === version && cached.result) {
        return { result: cached.result, fromCache: true };
      }
    }

    const messages = db.getMessagesByConversation(conversationId).filter((m) => !m.isInternalNote);
    const visitorMsgs = messages.filter((m) => m.senderType === 'visitor');
    const agentMsgs = messages.filter((m) => m.senderType !== 'visitor');

    const questionAnswered = agentMsgs.length >= visitorMsgs.length;
    const conversationResolved = conv.status === 'closed';
    const humanInterventionRequired = Boolean(conv.assignedAgentId || conv.handoffRequired);
    const knowledgeMissing = Boolean(conv.tags?.includes('knowledge_gap') || messages.some((m) => m.text.toLowerCase().includes('insufficient business information')));
    const customerSentiment = conv.sentiment || 'neutral';

    let score = 85;
    if (conv.status === 'closed') score += 10;
    if (customerSentiment === 'positive') score += 5;
    if (customerSentiment === 'frustrated' || customerSentiment === 'angry') score -= 25;
    if (knowledgeMissing) score -= 15;
    score = Math.max(10, Math.min(100, score));

    const result: ConversationQualityResult = {
      questionAnswered,
      conversationResolved,
      humanInterventionRequired,
      knowledgeMissing,
      customerSentiment,
      responseQualityScore: score,
      escalationReason: humanInterventionRequired ? (conv.handoffRequired ? 'Customer requested human agent' : 'Assigned to specialist') : undefined,
      feedback: `AI-generated analysis: ${questionAnswered ? 'Questions were addressed.' : 'Follow-up may be required.'} Overall quality scored at ${score}/100.`,
    };

    db.saveConversationAiAnalysis({
      workspaceId,
      conversationId,
      type: 'conversation_quality',
      result,
      model: 'deterministic-quality',
      sourceMessageVersion: version,
      status: 'completed',
    });

    return { result, fromCache: false };
  }

  // ─────────────────────────────────────────────────────────────
  // 9. KNOWLEDGE SEARCH ASSIST
  // ─────────────────────────────────────────────────────────────
  public searchKnowledge(workspaceId: string, siteId: string, query: string): { sources: GroundedSourceItem[] } {
    const grounded = retrieveRelevantKnowledge(workspaceId, siteId, query);
    const sources: GroundedSourceItem[] = (grounded.matchedRecords || []).map((r) => ({
      id: r.id,
      title: r.title,
      snippet: r.snippet,
      sourceUrl: r.sourceUrl,
      category: r.category,
    }));
    return { sources };
  }

  // ─────────────────────────────────────────────────────────────
  // 10. IDENTIFY MISSING INFORMATION
  // ─────────────────────────────────────────────────────────────
  public identifyMissingInfo(workspaceId: string, conversationId: string): MissingInfoResult {
    const conv = this.validateAndGetConversation(workspaceId, conversationId);
    const visitor = db.getVisitorById(conv.visitorId);
    const missing: string[] = [];
    const questions: string[] = [];

    if (!visitor?.email) {
      missing.push('Email Address');
      questions.push('What is the best email address to send follow-up details to?');
    }
    if (!visitor?.name || visitor.name.startsWith('Visitor')) {
      missing.push('Customer Name');
      questions.push('Could you please share your name?');
    }

    const messages = db.getMessagesByConversation(conversationId);
    const allText = messages.map((m) => m.text).join(' ').toLowerCase();

    if (allText.includes('order') || allText.includes('receipt') || allText.includes('purchase')) {
      if (!allText.match(/#[0-9a-z]{4,}/i) && !allText.match(/ord-[0-9]+/i)) {
        missing.push('Order ID / Invoice Number');
        questions.push('Do you have your Order ID or receipt number handy?');
      }
    }

    if (allText.includes('error') || allText.includes('bug') || allText.includes('not working')) {
      if (!allText.includes('browser') && !allText.includes('screenshot')) {
        missing.push('Error Screenshot / Steps to Reproduce');
        questions.push('Could you describe the exact steps to reproduce the issue, or provide a screenshot?');
      }
    }

    return {
      missingFields: missing,
      questionsToAsk: questions,
      reason: missing.length > 0 ? 'Customer inquiry lacks complete details for resolution.' : 'All necessary information has been captured.',
    };
  }

  // ─────────────────────────────────────────────────────────────
  // HELPERS & GUARDS
  // ─────────────────────────────────────────────────────────────
  private validateAndGetConversation(workspaceId: string, conversationId: string): Conversation {
    const conv = db.getConversationById(conversationId);
    if (!conv) {
      const err = new Error('Conversation not found');
      (err as any).statusCode = 404;
      throw err;
    }
    if (conv.workspaceId !== workspaceId) {
      const err = new Error('Cross-tenant access forbidden');
      (err as any).statusCode = 403;
      throw err;
    }
    return conv;
  }

  public canPerformAICall(workspaceId: string): { allowed: boolean; reason?: string } {
    if (AIEngine.getInstance().isKillswitchEngaged()) {
      return { allowed: false, reason: 'AI assistance is currently unavailable.' };
    }
    const provider = AIService.getInstance().getProvider();
    if (!provider.isConfigured()) {
      return { allowed: false, reason: 'Provider not configured' };
    }
    return { allowed: true };
  }
}

export const aiConversationIntelligenceService = AIConversationIntelligenceService.getInstance();
