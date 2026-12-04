import { Router, Request, Response } from 'express';
import { db } from './db';
import { aiConversationIntelligenceService } from './aiConversationIntelligenceService';
import type { User, KnowledgeGapStatus } from '../src/types';

export interface AuthenticatedRequest extends Request {
  user?: User;
  workspaceId?: string;
}

export const aiIntelligenceRouter = Router();

// Middleware: Verify Workspace Staff (Owner, Admin, or Agent)
function requireWorkspaceStaff(req: AuthenticatedRequest, res: Response, next: () => void) {
  if (!req.user) {
    const authHeader = req.headers.authorization || (req.headers['x-auth-token'] as string);
    const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : authHeader;

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const user = db.validateSession(token);
    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    if (user.isSuspended) {
      return res.status(403).json({ error: 'Forbidden: Account has been suspended' });
    }

    req.user = user;

    // Resolve active workspace
    const userWorkspaces = db.getWorkspacesForUser(user.id);
    const requestedWs = req.headers['x-workspace-id'] as string;

    if (user.platformRole === 'super_admin') {
      if (requestedWs && db.getWorkspaceById(requestedWs)) {
        req.workspaceId = requestedWs;
      } else if (userWorkspaces.length > 0) {
        req.workspaceId = userWorkspaces[0].id;
      } else {
        req.workspaceId = db.getWorkspaces()[0]?.id;
      }
    } else {
      if (requestedWs) {
        if (userWorkspaces.some((w) => w.id === requestedWs)) {
          req.workspaceId = requestedWs;
        } else {
          return res.status(403).json({ error: 'Forbidden: You do not have access to this workspace' });
        }
      } else if (userWorkspaces.length > 0) {
        req.workspaceId = userWorkspaces[0].id;
      }
    }
  }

  // Super admin always has access
  if (req.user.platformRole === 'super_admin') {
    return next();
  }

  // Any workspace member (owner, admin, agent) is authorized
  if (req.user.role === 'owner' || req.user.role === 'admin' || req.user.role === 'agent') {
    return next();
  }

  return res.status(403).json({ error: 'Forbidden: Visitors and unauthorized users cannot access internal AI intelligence' });
}

// Middleware: Validate conversation ownership & tenant isolation
function validateConversationAccess(req: AuthenticatedRequest, res: Response, next: () => void) {
  const conversationId = req.params.id;
  if (!conversationId) {
    return res.status(400).json({ error: 'Conversation ID required' });
  }

  const conv = db.getConversationById(conversationId);
  if (!conv) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const effectiveWorkspaceId = req.headers['x-workspace-id'] as string || req.workspaceId;
  if (conv.workspaceId !== effectiveWorkspaceId) {
    return res.status(403).json({ error: 'Cross-tenant conversation access forbidden' });
  }

  (req as any).conversation = conv;
  next();
}

// ─────────────────────────────────────────────────────────────
// 1. POST /api/conversations/:id/ai/copilot (Unified Dispatcher)
// ─────────────────────────────────────────────────────────────
aiIntelligenceRouter.post(
  '/conversations/:id/ai/copilot',
  requireWorkspaceStaff,
  validateConversationAccess,
  async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const workspaceId = req.workspaceId!;
    const { action, forceRefresh, query } = req.body || {};

    try {
      switch (action) {
        case 'summary':
        case 'summarize': {
          const data = await aiConversationIntelligenceService.generateSummary(workspaceId, id, { forceRefresh });
          return res.json({ success: true, action: 'summary', ...data });
        }
        case 'suggest_reply': {
          const data = await aiConversationIntelligenceService.suggestReply(workspaceId, id, { forceRefresh });
          return res.json({ success: true, action: 'suggest_reply', ...data });
        }
        case 'intent': {
          const data = await aiConversationIntelligenceService.analyzeIntent(workspaceId, id, { forceRefresh });
          return res.json({ success: true, action: 'intent', ...data });
        }
        case 'sentiment': {
          const data = await aiConversationIntelligenceService.analyzeSentiment(workspaceId, id, { forceRefresh });
          return res.json({ success: true, action: 'sentiment', ...data });
        }
        case 'next_action': {
          const data = await aiConversationIntelligenceService.recommendNextAction(workspaceId, id, { forceRefresh });
          return res.json({ success: true, action: 'next_action', ...data });
        }
        case 'handoff_brief': {
          const data = await aiConversationIntelligenceService.draftHandoffBrief(workspaceId, id, { forceRefresh });
          return res.json({ success: true, action: 'handoff_brief', ...data });
        }
        case 'resolution': {
          const data = await aiConversationIntelligenceService.detectResolution(workspaceId, id, { forceRefresh });
          return res.json({ success: true, action: 'resolution', ...data });
        }
        case 'quality': {
          const data = await aiConversationIntelligenceService.analyzeQuality(workspaceId, id, { forceRefresh });
          return res.json({ success: true, action: 'quality', ...data });
        }
        case 'knowledge_search': {
          const conv = (req as any).conversation;
          const data = aiConversationIntelligenceService.searchKnowledge(workspaceId, conv.siteId, query || '');
          return res.json({ success: true, action: 'knowledge_search', ...data });
        }
        case 'missing_info': {
          const data = aiConversationIntelligenceService.identifyMissingInfo(workspaceId, id);
          return res.json({ success: true, action: 'missing_info', ...data });
        }
        default:
          return res.status(400).json({ error: `Unknown copilot action: ${action}` });
      }
    } catch (err: any) {
      console.error(`[AICopilot] Error processing action "${action}":`, err.message);
      const status = err.statusCode || 500;
      return res.status(status).json({ error: err.message || 'Copilot operation failed' });
    }
  }
);

// ─────────────────────────────────────────────────────────────
// 2. Individual Dedicated Endpoints for Direct Invocations
// ─────────────────────────────────────────────────────────────

// Summary
aiIntelligenceRouter.post(
  '/conversations/:id/ai/summary',
  requireWorkspaceStaff,
  validateConversationAccess,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { forceRefresh } = req.body || {};
      const data = await aiConversationIntelligenceService.generateSummary(req.workspaceId!, req.params.id, { forceRefresh });
      res.json({ success: true, ...data });
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Failed to generate summary' });
    }
  }
);

aiIntelligenceRouter.get(
  '/conversations/:id/ai/summary',
  requireWorkspaceStaff,
  validateConversationAccess,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const cached = db.getConversationAiAnalysis(req.workspaceId!, req.params.id, 'conversation_summary');
      if (cached && cached.result) {
        return res.json({ success: true, summary: cached.result, fromCache: true, model: cached.model });
      }
      const data = await aiConversationIntelligenceService.generateSummary(req.workspaceId!, req.params.id);
      res.json({ success: true, ...data });
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Failed to retrieve summary' });
    }
  }
);

// Suggested Reply
aiIntelligenceRouter.post(
  '/conversations/:id/ai/suggest-reply',
  requireWorkspaceStaff,
  validateConversationAccess,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { forceRefresh } = req.body || {};
      const data = await aiConversationIntelligenceService.suggestReply(req.workspaceId!, req.params.id, { forceRefresh });
      res.json({ success: true, ...data });
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Failed to generate reply' });
    }
  }
);

// Intent
aiIntelligenceRouter.post(
  '/conversations/:id/ai/intent',
  requireWorkspaceStaff,
  validateConversationAccess,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { forceRefresh } = req.body || {};
      const data = await aiConversationIntelligenceService.analyzeIntent(req.workspaceId!, req.params.id, { forceRefresh });
      res.json({ success: true, ...data });
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Failed to analyze intent' });
    }
  }
);

// Sentiment
aiIntelligenceRouter.post(
  '/conversations/:id/ai/sentiment',
  requireWorkspaceStaff,
  validateConversationAccess,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { forceRefresh } = req.body || {};
      const data = await aiConversationIntelligenceService.analyzeSentiment(req.workspaceId!, req.params.id, { forceRefresh });
      res.json({ success: true, ...data });
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Failed to analyze sentiment' });
    }
  }
);

// Next Action
aiIntelligenceRouter.post(
  '/conversations/:id/ai/next-action',
  requireWorkspaceStaff,
  validateConversationAccess,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { forceRefresh } = req.body || {};
      const data = await aiConversationIntelligenceService.recommendNextAction(req.workspaceId!, req.params.id, { forceRefresh });
      res.json({ success: true, ...data });
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Failed to recommend next action' });
    }
  }
);

// Handoff Brief
aiIntelligenceRouter.post(
  '/conversations/:id/ai/handoff-brief',
  requireWorkspaceStaff,
  validateConversationAccess,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { forceRefresh } = req.body || {};
      const data = await aiConversationIntelligenceService.draftHandoffBrief(req.workspaceId!, req.params.id, { forceRefresh });
      res.json({ success: true, ...data });
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Failed to draft handoff brief' });
    }
  }
);

// Resolution Detection
aiIntelligenceRouter.post(
  '/conversations/:id/ai/resolution',
  requireWorkspaceStaff,
  validateConversationAccess,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { forceRefresh } = req.body || {};
      const data = await aiConversationIntelligenceService.detectResolution(req.workspaceId!, req.params.id, { forceRefresh });
      res.json({ success: true, ...data });
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Failed to detect resolution' });
    }
  }
);

// Conversation Quality
aiIntelligenceRouter.post(
  '/conversations/:id/ai/quality',
  requireWorkspaceStaff,
  validateConversationAccess,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { forceRefresh } = req.body || {};
      const data = await aiConversationIntelligenceService.analyzeQuality(req.workspaceId!, req.params.id, { forceRefresh });
      res.json({ success: true, ...data });
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Failed to analyze quality' });
    }
  }
);

// ─────────────────────────────────────────────────────────────
// 3. Knowledge Gaps Endpoints
// ─────────────────────────────────────────────────────────────
aiIntelligenceRouter.get('/knowledge-gaps', requireWorkspaceStaff, (req: AuthenticatedRequest, res: Response) => {
  const workspaceId = req.workspaceId!;
  const { status, conversationId } = req.query as { status?: string; conversationId?: string };
  const gaps = db.getKnowledgeGaps(workspaceId, { status, conversationId });
  res.json({ success: true, gaps });
});

aiIntelligenceRouter.post('/knowledge-gaps', requireWorkspaceStaff, (req: AuthenticatedRequest, res: Response) => {
  const workspaceId = req.workspaceId!;
  const { question, conversationId, relatedIntent, notes } = req.body || {};
  if (!question || !question.trim()) {
    return res.status(400).json({ error: 'Question is required' });
  }

  const gap = db.createKnowledgeGap({
    workspaceId,
    conversationId,
    question: question.trim(),
    relatedIntent,
    source: 'copilot',
    status: 'New',
    notes,
  });

  res.json({ success: true, gap });
});

aiIntelligenceRouter.put('/knowledge-gaps/:id', requireWorkspaceStaff, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { status, notes } = req.body || {};

  const updated = db.updateKnowledgeGap(id, {
    ...(status ? { status: status as KnowledgeGapStatus } : {}),
    ...(notes !== undefined ? { notes } : {}),
  });

  if (!updated) {
    return res.status(404).json({ error: 'Knowledge gap not found' });
  }

  res.json({ success: true, gap: updated });
});

aiIntelligenceRouter.delete('/knowledge-gaps/:id', requireWorkspaceStaff, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const deleted = db.deleteKnowledgeGap(id);
  res.json({ success: true, deleted });
});

// ─────────────────────────────────────────────────────────────
// 4. Analytics Endpoint
// ─────────────────────────────────────────────────────────────
aiIntelligenceRouter.get('/ai-intelligence/analytics', requireWorkspaceStaff, (req: AuthenticatedRequest, res: Response) => {
  const workspaceId = req.workspaceId!;
  const analyses = (db as any).data.conversationAiAnalyses?.filter((a: any) => a.workspaceId === workspaceId) || [];
  const gaps = db.getKnowledgeGaps(workspaceId);

  const breakdown: Record<string, number> = {};
  for (const a of analyses) {
    breakdown[a.type] = (breakdown[a.type] || 0) + 1;
  }

  res.json({
    success: true,
    totalAnalyses: analyses.length,
    operationsBreakdown: breakdown,
    knowledgeGapsCount: gaps.length,
    newGapsCount: gaps.filter((g) => g.status === 'New').length,
  });
});
