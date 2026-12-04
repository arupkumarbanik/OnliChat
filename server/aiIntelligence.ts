import { Conversation, Message, Visitor, Lead, ConversationIntent, CustomerSentiment, LeadStatus, LeadCategory } from '../src/types';
import { db } from './db';

export interface IntelligenceAnalysisResult {
  intent: ConversationIntent;
  intentConfidence: number;
  sentiment: CustomerSentiment;
  sentimentConfidence: number;
  leadScore: number;
  leadCategory: LeadCategory;
  scoreReasons: string[];
  leadStatus: LeadStatus;
  detectedContact: {
    name?: string;
    email?: string;
    phone?: string;
    company?: string;
    requirement?: string;
  };
  tags: string[];
  handoffRequired: boolean;
  handoffReason?: string;
  handoffPriority: 'low' | 'normal' | 'high' | 'urgent';
  summary: string;
  suggestedReplies: string[];
  shouldPromptLeadCapture: boolean;
  leadCapturePrompt?: string;
}

export class AIIntelligence {
  private static instance: AIIntelligence;

  private constructor() {}

  public static getInstance(): AIIntelligence {
    if (!AIIntelligence.instance) {
      AIIntelligence.instance = new AIIntelligence();
    }
    return AIIntelligence.instance;
  }

  /**
   * Performs comprehensive multi-attribute intelligence processing on a conversation
   * Guaranteed to be non-blocking, deterministic, error-resilient, and safe.
   */
  public analyzeConversation(params: {
    conversation: Conversation;
    messages: Message[];
    visitor?: Visitor;
    latestVisitorMessage?: string;
  }): IntelligenceAnalysisResult {
    const { conversation, messages, visitor, latestVisitorMessage } = params;
    const allVisitorTexts = messages
      .filter((m) => m.senderType === 'visitor')
      .map((m) => m.text)
      .join(' ');
    
    const lastText = latestVisitorMessage || messages.filter((m) => m.senderType === 'visitor').pop()?.text || '';
    const combinedText = (allVisitorTexts + ' ' + lastText).toLowerCase();

    // 1. Detect Intent
    const { intent, confidence: intentConfidence } = this.detectIntent(combinedText, lastText.toLowerCase());

    // 2. Detect Sentiment
    const { sentiment, confidence: sentimentConfidence } = this.detectSentiment(combinedText, lastText);

    // 3. Extract Contact & Company Information
    const detectedContact = this.extractContactInfo(messages, visitor);

    // 4. Score Lead & Detect Lead Signals (0 - 100)
    const { leadScore, leadCategory, scoreReasons, leadStatus } = this.computeLeadScore({
      combinedText,
      intent,
      detectedContact,
      existingVisitor: visitor,
    });

    // 5. Evaluate Human Handoff Triggers
    const { handoffRequired, handoffReason, handoffPriority } = this.evaluateHandoff({
      combinedText,
      lastText: lastText.toLowerCase(),
      sentiment,
      intent,
      leadScore,
      messages,
    });

    // 6. Compute Automatic Tags (preserving manual tags)
    const tags = this.computeTags({
      existingTags: conversation.tags || [],
      intent,
      sentiment,
      leadScore,
      handoffRequired,
      detectedContact,
    });

    // 7. Generate Summary
    const summary = this.generateSummary({
      conversation,
      messages,
      intent,
      sentiment,
      leadStatus,
      leadScore,
      handoffRequired,
      handoffReason,
      detectedContact,
    });

    // 8. Generate Suggested Replies for Human Agents
    const suggestedReplies = this.generateSuggestedReplies({
      intent,
      sentiment,
      lastText,
      detectedContact,
      handoffRequired,
    });

    // 9. Evaluate Smart Lead Capture Prompt
    const { shouldPromptLeadCapture, leadCapturePrompt } = this.evaluateSmartLeadCapture({
      intent,
      leadScore,
      detectedContact,
      messages,
    });

    return {
      intent,
      intentConfidence,
      sentiment,
      sentimentConfidence,
      leadScore,
      leadCategory,
      scoreReasons,
      leadStatus,
      detectedContact,
      tags,
      handoffRequired,
      handoffReason,
      handoffPriority,
      summary,
      suggestedReplies,
      shouldPromptLeadCapture,
      leadCapturePrompt,
    };
  }

  /**
   * Deterministic Intent Detection with confidence
   */
  private detectIntent(
    combinedText: string,
    lastText: string
  ): { intent: ConversationIntent; confidence: number } {
    // Refund / Cancellation
    if (/(refund|money\s*back|cancel\s*(my\s*)?(subscription|account|plan)|overcharged|dispute\s*charge)/i.test(combinedText)) {
      return { intent: 'refund', confidence: 0.95 };
    }

    // Complaint
    if (/(complaint|unacceptable|awful|terrible|broken|scam|fraud|sue|hate\s*this|ripoff|worst|horrible|angry)/i.test(combinedText)) {
      return { intent: 'complaint', confidence: 0.92 };
    }

    // Billing / Invoice
    if (/(invoice|receipt|billing|credit\s*card|payment\s*method|charge|charged|billing\s*statement|vat|tax\s*id)/i.test(combinedText)) {
      return { intent: 'billing', confidence: 0.90 };
    }

    // Sales / Purchase / Demo / Enterprise
    if (/(buy|purchase|order|sales\s*rep|talk\s*to\s*sales|demo|book\s*a\s*demo|schedule\s*demo|quotation|quote|enterprise\s*plan|volume\s*discount|commercial\s*license)/i.test(combinedText)) {
      return { intent: 'sales', confidence: 0.94 };
    }

    // Pricing
    if (/(price|pricing|cost|how\s*much|plan|plans|tier|tiers|subscription|rate|monthly\s*fee|annual\s*discount)/i.test(combinedText)) {
      return { intent: 'pricing', confidence: 0.91 };
    }

    // Appointment / Scheduling
    // Note: 'schedule' alone is too broad (e.g. 'airdrop schedule') — require appointment-context phrase
    if (/(schedule\s*(a|an|the|call|meeting|appointment|demo|consultation|visit|time)|appointment|book\s*a\s*call|calendar|meeting\s*slot|consultation|call\s*me)/i.test(combinedText)) {
      return { intent: 'appointment', confidence: 0.88 };
    }

    // Partnership
    if (/(partner|partnership|affiliate|reseller|sponsor|collaboration|press|investor)/i.test(combinedText)) {
      return { intent: 'partnership', confidence: 0.85 };
    }

    // Feedback
    if (/(feature\s*request|suggestion|feedback|it\s*would\s*be\s*great\s*if|you\s*should\s*add|improve)/i.test(combinedText)) {
      return { intent: 'feedback', confidence: 0.82 };
    }

    // Technical Support
    if (/(api|sdk|error|500|404|exception|crash|stack\s*trace|bug|not\s*connecting|webhook|integration|database\s*error|timeout)/i.test(combinedText)) {
      return { intent: 'technical_support', confidence: 0.89 };
    }

    // Support / How-to
    if (/(how\s*to|how\s*do\s*i|help\s*with|guide|tutorial|cannot\s*find|reset\s*password|change\s*email|setup|install)/i.test(combinedText)) {
      return { intent: 'support', confidence: 0.84 };
    }

    // Product Info
    if (/(features|specifications|capability|compatible|comparison|difference\s*between|what\s*does\s*it\s*do|limits|capacity)/i.test(combinedText)) {
      return { intent: 'product_information', confidence: 0.80 };
    }

    // General Info (Hours, address, location)
    if (/(opening\s*hours|location|address|office|who\s*are\s*you|where\s*are\s*you|phone\s*number|about\s*us)/i.test(combinedText)) {
      return { intent: 'general_information', confidence: 0.78 };
    }

    return { intent: 'general_information', confidence: 0.60 };
  }

  /**
   * Deterministic Customer Sentiment Detection
   */
  private detectSentiment(
    combinedText: string,
    lastText: string
  ): { sentiment: CustomerSentiment; confidence: number } {
    const isAllUpper = lastText.length > 8 && lastText === lastText.toUpperCase() && /[A-Z]/.test(lastText);

    // Urgent
    if (/(asap|urgent|urgently|emergency|immediately|critical|system\s*is\s*down|production\s*down|right\s*now|blocking)/i.test(combinedText)) {
      return { sentiment: 'urgent', confidence: 0.92 };
    }

    // Angry
    if (
      /(furious|angry|ridiculous|unacceptable|pissed|garbage|scam|fraud|lawyer|sue|threat|waste\s*of\s*time|liars|horrible|terrible)/i.test(combinedText) ||
      (isAllUpper && /(broken|not\s*working|fail|refund|cancel)/i.test(lastText))
    ) {
      return { sentiment: 'angry', confidence: 0.94 };
    }

    // Negative
    if (/(disappointed|bad|issue|problem|broken|slow|confusing|frustrated|doesn't\s*work|failed|fail|error|wrong)/i.test(combinedText)) {
      return { sentiment: 'negative', confidence: 0.82 };
    }

    // Positive
    if (/(thank|thanks|great|awesome|love|helpful|amazing|wonderful|perfect|excellent|appreciate|good\s*job)/i.test(combinedText)) {
      return { sentiment: 'positive', confidence: 0.88 };
    }

    return { sentiment: 'neutral', confidence: 0.75 };
  }

  /**
   * Safe extraction of contact details from conversation history
   */
  private extractContactInfo(
    messages: Message[],
    visitor?: Visitor
  ): { name?: string; email?: string; phone?: string; company?: string; requirement?: string } {
    let email = visitor?.email;
    let name = visitor?.name && !visitor.name.startsWith('Visitor #') ? visitor.name : undefined;
    let phone = visitor?.phone;
    let company = visitor?.company;
    let requirement: string | undefined;

    const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
    const phoneRegex = /(?:(?:\+?1\s*(?:[.-]\s*)?)?(?:\(\s*([2-9]1[02-9]|[2-9][02-8]1|[2-9][02-8][02-9])\s*\)|([2-9]1[02-9]|[2-9][02-8]1|[2-9][02-8][02-9]))\s*(?:[.-]\s*)?)?([2-9]1[02-9]|[2-9][02-9]1|[2-9][02-9]{2})\s*(?:[.-]\s*)?([0-9]{4})(?:\s*(?:#|x\.?|ext\.?|extension)\s*(\d+))?/gi;
    const simplePhoneRegex = /(\+?\d{1,4}?[-.\s]?\(?\d{1,4}?\)?[-.\s]?\d{1,4}[-.\s]?\d{1,9})/g;

    for (const msg of messages) {
      if (msg.senderType !== 'visitor') continue;
      const text = msg.text;

      // Email match
      if (!email) {
        const matches = text.match(emailRegex);
        if (matches && matches.length > 0) {
          email = matches[0].toLowerCase();
        }
      }

      // Phone match
      if (!phone) {
        const pMatches = text.match(simplePhoneRegex);
        if (pMatches) {
          const validPhone = pMatches.find((p) => p.replace(/\D/g, '').length >= 7 && p.replace(/\D/g, '').length <= 15);
          if (validPhone) phone = validPhone.trim();
        }
      }

      // Name extraction patterns: "My name is John Doe", "I am Jane", "Name: Alex Smith"
      if (!name) {
        // Try multiple name patterns in order of reliability
        const namePatterns = [
          /(?:my name is)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/i,
          /(?:i'm|i am)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/i,
          /(?:^|[.!?\n]\s*)name[:\s]+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/im,
        ];
        for (const pat of namePatterns) {
          const nameMatch = text.match(pat);
          if (nameMatch && nameMatch[1]) {
            const candidate = nameMatch[1].trim();
            if (!['interested', 'looking', 'wondering', 'trying', 'here', 'not', 'sure', 'the'].includes(candidate.toLowerCase())) {
              name = candidate;
              break;
            }
          }
        }
      }

      // Company extraction patterns: "from Acme Inc", "at Google", "company is X"
      if (!company) {
        const compMatch = text.match(/(?:at|from|with|company is|working for)\s+([A-Z0-9][A-Za-z0-9\s&.-]{2,30}?)(?:\.|\s|,|$)/);
        if (compMatch && compMatch[1]) {
          const candidate = compMatch[1].trim();
          if (!['the', 'my', 'a', 'this', 'our', 'support', 'home'].includes(candidate.toLowerCase())) {
            company = candidate;
          }
        }
      }

      // Extract specific requirement from sales/pricing queries
      if (!requirement && /(looking for|need|interested in|want to build|evaluating)\s+([^.!?\n]{10,120})/i.test(text)) {
        const reqMatch = text.match(/(looking for|need|interested in|want to build|evaluating)\s+([^.!?\n]{10,120})/i);
        if (reqMatch && reqMatch[2]) {
          requirement = reqMatch[2].trim();
        }
      }
    }

    return { name, email, phone, company, requirement };
  }

  /**
   * Deterministic Lead Scoring Algorithm (0 - 100)
   * Grounded in user requirements:
   * +20 pricing inquiry
   * +20 explicit purchase intent
   * +15 demo/quotation request
   * +15 product/service fit
   * +10 provided email
   * +10 provided phone
   * +10 requested sales contact
   */
  public computeLeadScore(params: {
    combinedText: string;
    intent: ConversationIntent;
    detectedContact: { email?: string; phone?: string; company?: string };
    existingVisitor?: Visitor;
  }): {
    leadScore: number;
    leadCategory: LeadCategory;
    scoreReasons: string[];
    leadStatus: LeadStatus;
  } {
    const { combinedText, intent, detectedContact, existingVisitor } = params;
    let score = 0;
    const reasons: string[] = [];

    // +20 Pricing inquiry
    if (/(pricing|price|cost|how\s*much|plan|plans|tier|rates|subscription|quote|fee)/i.test(combinedText) || intent === 'pricing') {
      score += 20;
      reasons.push('+20 Pricing inquiry');
    }

    // +20 Explicit purchase intent
    if (/(buy|purchase|order|subscribe|sign\s*up\s*for\s*pro|ready\s*to\s*buy|upgrade\s*now|checkout)/i.test(combinedText)) {
      score += 20;
      reasons.push('+20 Explicit purchase intent');
    }

    // +15 Demo / Quotation request
    if (/(demo|schedule\s*demo|book\s*demo|quotation|formal\s*quote|custom\s*quote|presentation)/i.test(combinedText)) {
      score += 15;
      reasons.push('+15 Demo / Quotation request');
    }

    // +15 Product / Service fit inquiry
    if (/(fit|requirement|compliance|enterprise|scale|security|soc2|hipaa|capacity|sla|dedicated)/i.test(combinedText) || intent === 'product_information') {
      score += 15;
      reasons.push('+15 Product / Enterprise fit');
    }

    // +10 Provided Email
    if (detectedContact.email || existingVisitor?.email) {
      score += 10;
      reasons.push('+10 Provided Email address');
    }

    // +10 Provided Phone
    if (detectedContact.phone || existingVisitor?.phone) {
      score += 10;
      reasons.push('+10 Provided Phone number');
    }

    // +10 Requested Sales Contact
    if (/(talk\s*to\s*sales|sales\s*rep|sales\s*team|account\s*exec|speak\s*with\s*sales)/i.test(combinedText)) {
      score += 10;
      reasons.push('+10 Requested Sales contact');
    }

    // Cap score at 100
    score = Math.min(100, Math.max(0, score));

    // Category mapping
    let leadCategory: LeadCategory = 'low';
    if (score >= 80) leadCategory = 'very_high';
    else if (score >= 60) leadCategory = 'high';
    else if (score >= 30) leadCategory = 'medium';

    // Status mapping
    let leadStatus: LeadStatus = 'none';
    if (score >= 60) {
      leadStatus = 'high_intent';
    } else if (score >= 30) {
      leadStatus = 'qualified';
    } else if (score >= 15 || intent === 'sales' || intent === 'pricing') {
      leadStatus = 'potential';
    }

    return {
      leadScore: score,
      leadCategory,
      scoreReasons: reasons,
      leadStatus,
    };
  }

  /**
   * Human Handoff Evaluator
   */
  public evaluateHandoff(params: {
    combinedText: string;
    lastText: string;
    sentiment: CustomerSentiment;
    intent: ConversationIntent;
    leadScore: number;
    messages: Message[];
  }): {
    handoffRequired: boolean;
    handoffReason?: string;
    handoffPriority: 'low' | 'normal' | 'high' | 'urgent';
  } {
    const { combinedText, lastText, sentiment, intent, leadScore, messages } = params;

    // 1. Explicit request for human
    if (/(human|agent|real\s*person|representative|support\s*agent|talk\s*to\s*someone|speak\s*with\s*(a\s*)?human|transfer\s*me)/i.test(lastText)) {
      return {
        handoffRequired: true,
        handoffReason: 'Visitor explicitly requested to speak with a human support agent.',
        handoffPriority: 'high',
      };
    }

    // 2. Sales Representative request
    if (/(sales\s*rep|sales\s*person|talk\s*to\s*sales|sales\s*team|account\s*manager)/i.test(lastText)) {
      return {
        handoffRequired: true,
        handoffReason: 'Visitor requested direct contact with a sales representative.',
        handoffPriority: 'high',
      };
    }

    // 3. Angry customer
    if (sentiment === 'angry') {
      return {
        handoffRequired: true,
        handoffReason: 'Customer sentiment is angry; immediate human intervention required.',
        handoffPriority: 'urgent',
      };
    }

    // 4. Refund dispute / Cancellation complaint
    if (intent === 'refund' || intent === 'complaint') {
      return {
        handoffRequired: true,
        handoffReason: intent === 'refund' ? 'Refund / billing dispute detected.' : 'Unresolved customer complaint detected.',
        handoffPriority: 'urgent',
      };
    }

    // 5. Urgent sentiment with technical breakdown
    if (sentiment === 'urgent') {
      return {
        handoffRequired: true,
        handoffReason: 'Urgent customer issue flagged for team attention.',
        handoffPriority: 'urgent',
      };
    }

    // 6. High-intent / high-value lead
    if (leadScore >= 70) {
      return {
        handoffRequired: true,
        handoffReason: `High-value lead score (${leadScore}/100) identified for sales engagement.`,
        handoffPriority: 'high',
      };
    }

    // 7. Repeated questions / AI unable to assist (e.g. recent bot message offered human agent)
    const recentBotMsg = messages.filter((m) => m.senderType === 'bot').pop();
    if (recentBotMsg && /(human\s*support\s*agent|connect\s*you\s*with|not\s*available\s*in\s*our\s*knowledge)/i.test(recentBotMsg.text)) {
      return {
        handoffRequired: true,
        handoffReason: 'Knowledge base information unavailable; agent assistance recommended.',
        handoffPriority: 'normal',
      };
    }

    return {
      handoffRequired: false,
      handoffPriority: 'normal',
    };
  }

  /**
   * Automatic conversation tag synchronization
   */
  private computeTags(params: {
    existingTags: string[];
    intent: ConversationIntent;
    sentiment: CustomerSentiment;
    leadScore: number;
    handoffRequired: boolean;
    detectedContact: { email?: string; phone?: string };
  }): string[] {
    const { existingTags, intent, sentiment, leadScore, handoffRequired, detectedContact } = params;
    const tagSet = new Set<string>(existingTags || []);

    // Intent tags
    if (intent === 'sales') tagSet.add('sales');
    if (intent === 'pricing') tagSet.add('pricing');
    if (intent === 'refund') tagSet.add('refund');
    if (intent === 'billing') tagSet.add('billing');
    if (intent === 'complaint') tagSet.add('complaint');
    if (intent === 'technical_support') tagSet.add('technical');
    if (intent === 'support') tagSet.add('support');

    // Sentiment tags
    if (sentiment === 'angry') tagSet.add('angry');
    if (sentiment === 'urgent') tagSet.add('urgent');

    // Lead & Handoff tags
    if (leadScore >= 60) tagSet.add('high-intent');
    if (leadScore >= 30 || detectedContact.email) tagSet.add('lead');
    if (handoffRequired) tagSet.add('human-handoff');

    return Array.from(tagSet);
  }

  /**
   * Concise Milestone Summary Generator
   */
  private generateSummary(params: {
    conversation: Conversation;
    messages: Message[];
    intent: ConversationIntent;
    sentiment: CustomerSentiment;
    leadStatus: LeadStatus;
    leadScore: number;
    handoffRequired: boolean;
    handoffReason?: string;
    detectedContact: { name?: string; email?: string; phone?: string; company?: string; requirement?: string };
  }): string {
    const { messages, intent, sentiment, leadStatus, leadScore, handoffRequired, handoffReason, detectedContact } = params;
    const visitorMessages = messages.filter((m) => m.senderType === 'visitor');
    if (visitorMessages.length === 0) return 'New conversation initiated.';

    const firstMsg = visitorMessages[0].text;
    const lastMsg = visitorMessages[visitorMessages.length - 1].text;

    let summaryParts: string[] = [];

    // 1. Goal & Intent
    const intentLabels: Record<ConversationIntent, string> = {
      sales: 'inquiring about purchasing or booking a demo',
      pricing: 'asking for pricing and plan details',
      product_information: 'asking about product features and specifications',
      support: 'seeking general support',
      technical_support: 'reporting a technical issue or integration bug',
      human_agent_request: 'requesting to speak with a human support agent',
      refund: 'requesting a refund or subscription cancellation',
      complaint: 'raising a service complaint',
      billing: 'inquiring about invoices or payment details',
      appointment: 'requesting to schedule an appointment',
      partnership: 'proposing a partnership or collaboration',
      feedback: 'providing product feedback',
      general_information: 'asking general business questions',
      other: 'general inquiry',
    };

    const visitorName = detectedContact.name || 'Visitor';
    summaryParts.push(`${visitorName} is ${intentLabels[intent] || 'reaching out'}.`);

    // 2. Extracted Requirements / Contact
    if (detectedContact.requirement) {
      summaryParts.push(`Key requirement: "${detectedContact.requirement}".`);
    }

    if (detectedContact.email || detectedContact.phone || detectedContact.company) {
      const contactBits: string[] = [];
      if (detectedContact.email) contactBits.push(detectedContact.email);
      if (detectedContact.phone) contactBits.push(detectedContact.phone);
      if (detectedContact.company) contactBits.push(`Company: ${detectedContact.company}`);
      summaryParts.push(`Contact captured: ${contactBits.join(', ')}.`);
    }

    // 3. Lead & Handoff status
    if (leadStatus === 'high_intent' || leadStatus === 'qualified') {
      summaryParts.push(`Lead Score: ${leadScore}/100 (${leadStatus.replace('_', ' ')}).`);
    }

    if (handoffRequired && handoffReason) {
      summaryParts.push(`Handoff Note: ${handoffReason}`);
    } else if (sentiment === 'angry' || sentiment === 'urgent') {
      summaryParts.push(`Sentiment flagged as ${sentiment}.`);
    }

    return summaryParts.join(' ');
  }

  /**
   * AI Suggested Replies Generator for Human Agents
   */
  public generateSuggestedReplies(params: {
    intent: ConversationIntent;
    sentiment: CustomerSentiment;
    lastText: string;
    detectedContact: { name?: string; email?: string };
    handoffRequired: boolean;
  }): string[] {
    const { intent, sentiment, lastText, detectedContact, handoffRequired } = params;
    const nameGreeting = detectedContact.name ? `Hi ${detectedContact.name}, ` : 'Hi there! ';

    const suggestions: string[] = [];

    if (sentiment === 'angry' || intent === 'complaint') {
      suggestions.push(`${nameGreeting}I truly apologize for this frustration. I'm taking over this conversation to resolve this for you immediately.`);
      suggestions.push(`Thank you for bringing this to my attention. Let me look into your account right now and get this sorted out.`);
    } else if (intent === 'refund') {
      suggestions.push(`${nameGreeting}I can certainly assist you with your refund request. Could you please confirm the billing email or order reference?`);
      suggestions.push(`I understand you'd like a refund. Let me review your transaction history right away.`);
    } else if (intent === 'sales' || intent === 'pricing') {
      suggestions.push(`${nameGreeting}I'd be thrilled to help you choose the best plan for your team. Would you like to walk through a quick 10-minute demo?`);
      suggestions.push(`Thanks for your interest! What specific capacity or feature requirements does your team need?`);
      suggestions.push(`I can prepare a customized quote for your team. What is the best email address to send that over to?`);
    } else if (intent === 'technical_support') {
      suggestions.push(`${nameGreeting}I'm an engineer on the support team. Could you share any error codes or steps to reproduce the issue?`);
      suggestions.push(`I can help troubleshoot this right away. What environment or browser are you experiencing this on?`);
    } else if (handoffRequired) {
      suggestions.push(`${nameGreeting}Thanks for waiting! I'm stepping in to take over the chat. How can I help you today?`);
      suggestions.push(`Hello! A human agent is here with you now. Let me review your previous messages and assist you.`);
    } else {
      suggestions.push(`${nameGreeting}Thanks for reaching out! How can I best assist you with this today?`);
      suggestions.push(`I'd be glad to help answer that. Is there anything else you'd like to know about our services?`);
    }

    return suggestions.slice(0, 3);
  }

  /**
   * Evaluates if AI should naturally offer contact capture
   */
  private evaluateSmartLeadCapture(params: {
    intent: ConversationIntent;
    leadScore: number;
    detectedContact: { email?: string; phone?: string };
    messages: Message[];
  }): { shouldPromptLeadCapture: boolean; leadCapturePrompt?: string } {
    const { intent, leadScore, detectedContact, messages } = params;

    // If we already have their email, don't ask
    if (detectedContact.email) {
      return { shouldPromptLeadCapture: false };
    }

    // Check if bot already asked for contact recently
    const botMessages = messages.filter((m) => m.senderType === 'bot');
    const alreadyAsked = botMessages.some((m) =>
      /(may i have your (name|email)|best email|leave your email|follow up with you)/i.test(m.text)
    );
    if (alreadyAsked) {
      return { shouldPromptLeadCapture: false };
    }

    // Only prompt when there is genuine purchase intent or high lead score
    if (intent === 'sales' || (intent === 'pricing' && leadScore >= 35)) {
      return {
        shouldPromptLeadCapture: true,
        leadCapturePrompt: `I'd be happy to connect you with our sales specialist for a customized quote. If you'd like our team to follow up, what is your name and preferred email?`,
      };
    }

    return { shouldPromptLeadCapture: false };
  }
}
