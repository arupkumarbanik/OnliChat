import React, { useState } from 'react';
import {
  Sparkles,
  FileText,
  Compass,
  ArrowRightCircle,
  Users,
  BookOpen,
  HelpCircle,
  HeartPulse,
  RefreshCw,
  Check,
  X,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  Search,
} from 'lucide-react';
import { api } from '../../services/api';
import type {
  Conversation,
  SuggestedReplyResult,
  ConversationSummaryResult,
  IntentIntelligenceResult,
  SentimentIntelligenceResult,
  NextActionResult,
  HandoffBriefResult,
  MissingInfoResult,
} from '../../types';

interface AICopilotPanelProps {
  conversation: Conversation | null;
  onUseReply: (text: string) => void;
  onTakeover?: () => void;
  onResolve?: () => void;
}

type CopilotActionType =
  | 'summary'
  | 'suggest_reply'
  | 'intent'
  | 'sentiment'
  | 'next_action'
  | 'handoff_brief'
  | 'knowledge_search'
  | 'missing_info';

export const AICopilotPanel: React.FC<AICopilotPanelProps> = ({
  conversation,
  onUseReply,
  onTakeover,
  onResolve,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [activeAction, setActiveAction] = useState<CopilotActionType | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);

  // Result States
  const [summaryResult, setSummaryResult] = useState<ConversationSummaryResult | null>(null);
  const [suggestReplyResult, setSuggestReplyResult] = useState<SuggestedReplyResult | null>(null);
  const [intentResult, setIntentResult] = useState<IntentIntelligenceResult | null>(null);
  const [sentimentResult, setSentimentResult] = useState<SentimentIntelligenceResult | null>(null);
  const [nextActionResult, setNextActionResult] = useState<NextActionResult | null>(null);
  const [handoffResult, setHandoffResult] = useState<HandoffBriefResult | null>(null);
  const [missingInfoResult, setMissingInfoResult] = useState<MissingInfoResult | null>(null);
  const [knowledgeResults, setKnowledgeResults] = useState<any[] | null>(null);
  const [knowledgeQuery, setKnowledgeQuery] = useState('');

  const [copiedAction, setCopiedAction] = useState(false);

  if (!conversation) return null;

  const handleRunAction = async (action: CopilotActionType, forceRefresh = false) => {
    setActiveAction(action);
    setLoading(true);
    setError(null);
    setCopiedAction(false);

    try {
      if (action === 'summary') {
        const res = await api.getConversationSummary(conversation.id, forceRefresh);
        setSummaryResult(res.summary);
        setFromCache(res.fromCache);
      } else if (action === 'suggest_reply') {
        const res = await api.getAiSuggestedReply(conversation.id, forceRefresh);
        setSuggestReplyResult(res.suggestion);
        setFromCache(res.fromCache);
      } else if (action === 'intent') {
        const res = await api.getConversationIntent(conversation.id, forceRefresh);
        setIntentResult(res.result);
        setFromCache(res.fromCache);
      } else if (action === 'sentiment') {
        const res = await api.getConversationSentiment(conversation.id, forceRefresh);
        setSentimentResult(res.result);
        setFromCache(res.fromCache);
      } else if (action === 'next_action') {
        const res = await api.getConversationNextAction(conversation.id, forceRefresh);
        setNextActionResult(res.result);
        setFromCache(res.fromCache);
      } else if (action === 'handoff_brief') {
        const res = await api.getConversationHandoffBrief(conversation.id, forceRefresh);
        setHandoffResult(res.result);
        setFromCache(res.fromCache);
      } else if (action === 'missing_info') {
        const res = await api.invokeCopilot(conversation.id, 'missing_info');
        setMissingInfoResult(res);
        setFromCache(false);
      } else if (action === 'knowledge_search') {
        const query = knowledgeQuery.trim() || conversation.summary || 'pricing and plans';
        const res = await api.invokeCopilot(conversation.id, 'knowledge_search', { query });
        setKnowledgeResults(res.sources || []);
        setFromCache(false);
      }
    } catch (err: any) {
      console.error('[AICopilotPanel] Action failed:', err);
      setError(err.message || 'Operation failed. AI assistance might be paused or quota reached.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyReply = (text: string) => {
    onUseReply(text);
    setCopiedAction(true);
    setTimeout(() => setCopiedAction(false), 2500);
  };

  const handleDismiss = () => {
    setActiveAction(null);
    setError(null);
    setSummaryResult(null);
    setSuggestReplyResult(null);
    setIntentResult(null);
    setSentimentResult(null);
    setNextActionResult(null);
    setHandoffResult(null);
    setMissingInfoResult(null);
    setKnowledgeResults(null);
  };

  return (
    <div className="border-t border-slate-200/90 bg-gradient-to-b from-orange-50/40 via-white to-white shrink-0">
      {/* Copilot Header Bar */}
      <div className="px-3.5 py-2 flex items-center justify-between gap-2 border-b border-orange-100/60 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-orange-600 text-white flex items-center justify-center shadow-xs">
            <Sparkles className="w-3 h-3" />
          </div>
          <span className="font-bold text-slate-800 tracking-tight">AI Copilot</span>
          <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-sm bg-orange-100/80 text-orange-800 border border-orange-200/60">
            Agent Assist Only
          </span>
          {fromCache && activeAction && (
            <span className="text-[10px] text-slate-400 italic">
              • Cached (0 AI calls)
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="text-slate-400 hover:text-slate-600 p-1 transition-colors"
          title={isOpen ? 'Collapse Copilot' : 'Expand Copilot'}
        >
          {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {/* Copilot Body */}
      {isOpen && (
        <div className="p-3 space-y-2.5">
          {/* Action Pills Bar */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleRunAction('suggest_reply')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs ${
                activeAction === 'suggest_reply'
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'bg-white hover:bg-orange-50 text-orange-800 border border-orange-200'
              } disabled:opacity-50`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Suggest Reply
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleRunAction('summary')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                activeAction === 'summary'
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
              } disabled:opacity-50`}
            >
              <FileText className="w-3.5 h-3.5" />
              Summarize
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleRunAction('intent')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                activeAction === 'intent'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white hover:bg-blue-50 text-blue-800 border border-blue-200'
              } disabled:opacity-50`}
            >
              <Compass className="w-3.5 h-3.5" />
              Intent
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleRunAction('next_action')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                activeAction === 'next_action'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200'
              } disabled:opacity-50`}
            >
              <ArrowRightCircle className="w-3.5 h-3.5" />
              Next Action
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleRunAction('handoff_brief')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                activeAction === 'handoff_brief'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-white hover:bg-purple-50 text-purple-800 border border-purple-200'
              } disabled:opacity-50`}
            >
              <Users className="w-3.5 h-3.5" />
              Handoff Brief
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleRunAction('missing_info')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                activeAction === 'missing_info'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-white hover:bg-amber-50 text-amber-800 border border-amber-200'
              } disabled:opacity-50`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Missing Info
            </button>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start justify-between gap-2 animate-in fade-in">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">AI Operation Notice</p>
                  <p className="text-[11px] mt-0.5">{error}</p>
                </div>
              </div>
              <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Loading Indicator */}
          {loading && (
            <div className="p-4 bg-white border border-slate-200 rounded-xl text-xs text-slate-600 flex items-center justify-center gap-2.5 shadow-2xs animate-pulse">
              <RefreshCw className="w-4 h-4 text-orange-600 animate-spin" />
              <span className="font-medium">Analyzing conversation & knowledge grounding...</span>
            </div>
          )}

          {/* Result Card: Suggested Reply */}
          {!loading && activeAction === 'suggest_reply' && suggestReplyResult && (
            <div className="p-3.5 bg-white border border-orange-200 rounded-xl space-y-2.5 shadow-xs animate-in fade-in">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 font-bold text-orange-950">
                  <Sparkles className="w-3.5 h-3.5 text-orange-600" />
                  Suggested Response (Agent Review Required)
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    suggestReplyResult.confidence === 'high'
                      ? 'bg-emerald-100 text-emerald-800'
                      : suggestReplyResult.confidence === 'medium'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {suggestReplyResult.confidence} Confidence
                  </span>
                  <button onClick={handleDismiss} className="text-slate-400 hover:text-slate-600">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Text content */}
              <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-200/80 text-xs text-slate-900 leading-relaxed whitespace-pre-wrap select-text">
                {suggestReplyResult.suggestedResponse}
              </div>

              {/* Knowledge Sources Grounding */}
              {suggestReplyResult.sources && suggestReplyResult.sources.length > 0 && (
                <div className="space-y-1 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Based on your business knowledge:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {suggestReplyResult.sources.map((s, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-2 py-0.5 rounded-md bg-orange-50 text-orange-800 border border-orange-200 font-medium truncate max-w-xs"
                        title={s.snippet}
                      >
                        📄 {s.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Knowledge Gap Notice */}
              {suggestReplyResult.knowledgeGapDetected && (
                <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Knowledge gap detected: Customer query lacked verified documentation and was saved for review.</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => handleRunAction('suggest_reply', true)}
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Regenerate
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Dismiss
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyReply(suggestReplyResult.suggestedResponse)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-orange-600 hover:bg-orange-700 text-white shadow-xs flex items-center gap-1.5 transition-colors"
                  >
                    {copiedAction ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {copiedAction ? 'Copied to Composer!' : 'Use Reply'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Result Card: Summary */}
          {!loading && activeAction === 'summary' && summaryResult && (
            <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-2.5 shadow-xs animate-in fade-in">
              <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                <span className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-700" />
                  Conversation Summary
                </span>
                <button onClick={handleDismiss} className="text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Main Customer Issue</p>
                  <p className="text-slate-800 font-semibold mt-0.5">{summaryResult.mainIssue}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Customer Intent</p>
                  <p className="text-slate-800 font-semibold mt-0.5">{summaryResult.intent}</p>
                </div>
              </div>

              {summaryResult.unresolvedIssues.length > 0 && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs">
                  <p className="text-[10px] font-bold uppercase text-amber-800">Current Unresolved Issues</p>
                  <ul className="list-disc list-inside text-slate-800 mt-1 space-y-0.5">
                    {summaryResult.unresolvedIssues.map((issue, i) => (
                      <li key={i}>{issue}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs">
                <p className="text-[10px] font-bold uppercase text-emerald-800">Recommended Next Action</p>
                <p className="text-emerald-950 font-medium mt-0.5">{summaryResult.recommendedNextAction}</p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => handleRunAction('summary', true)}
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Regenerate
                </button>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          {/* Result Card: Intent */}
          {!loading && activeAction === 'intent' && intentResult && (
            <div className="p-3.5 bg-white border border-blue-200 rounded-xl space-y-2 text-xs shadow-xs animate-in fade-in">
              <div className="flex items-center justify-between font-bold text-blue-900">
                <span className="flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-blue-600" />
                  Detected Customer Intent
                </span>
                <button onClick={handleDismiss} className="text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-50/60 rounded-lg border border-blue-200">
                <span className="text-sm font-bold text-blue-950">{intentResult.intent}</span>
                <span className="text-[11px] font-semibold text-blue-700">
                  {Math.round(intentResult.confidence * 100)}% Confidence ({intentResult.source})
                </span>
              </div>
              {intentResult.explanation && (
                <p className="text-slate-600 text-[11px] leading-relaxed">{intentResult.explanation}</p>
              )}
            </div>
          )}

          {/* Result Card: Next Action */}
          {!loading && activeAction === 'next_action' && nextActionResult && (
            <div className="p-3.5 bg-white border border-emerald-200 rounded-xl space-y-2.5 text-xs shadow-xs animate-in fade-in">
              <div className="flex items-center justify-between font-bold text-emerald-900">
                <span className="flex items-center gap-1.5">
                  <ArrowRightCircle className="w-3.5 h-3.5 text-emerald-600" />
                  Recommended Next Action
                </span>
                <button onClick={handleDismiss} className="text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-3 bg-emerald-50/70 rounded-lg border border-emerald-200">
                <p className="font-bold text-emerald-950 text-sm">{nextActionResult.recommendedAction}</p>
                <p className="text-emerald-800 text-[11px] mt-1">{nextActionResult.reason}</p>
              </div>
              {nextActionResult.actionButton && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (nextActionResult.actionButton?.actionType === 'suggest_reply') {
                        handleRunAction('suggest_reply');
                      } else if (nextActionResult.actionButton?.actionType === 'insert_prompt') {
                        onUseReply(nextActionResult.actionButton.payload);
                      } else if (nextActionResult.actionButton?.actionType === 'takeover' && onTakeover) {
                        onTakeover();
                      } else if (nextActionResult.actionButton?.actionType === 'resolve' && onResolve) {
                        onResolve();
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
                  >
                    {nextActionResult.actionButton.label}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Result Card: Handoff Brief */}
          {!loading && activeAction === 'handoff_brief' && handoffResult && (
            <div className="p-3.5 bg-white border border-purple-200 rounded-xl space-y-2 text-xs shadow-xs animate-in fade-in">
              <div className="flex items-center justify-between font-bold text-purple-900">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-purple-600" />
                  Confidential Handoff Brief
                </span>
                <button onClick={handleDismiss} className="text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1.5 p-2.5 bg-purple-50/50 rounded-lg border border-purple-200">
                <p><strong>Customer:</strong> {handoffResult.customerInformation.name} ({handoffResult.customerInformation.email})</p>
                <p><strong>Issue:</strong> {handoffResult.customerIssue}</p>
                <p><strong>Unresolved:</strong> {handoffResult.unresolvedQuestion}</p>
                <p><strong>Recommended Step:</strong> {handoffResult.recommendedNextStep}</p>
              </div>
            </div>
          )}

          {/* Result Card: Missing Info */}
          {!loading && activeAction === 'missing_info' && missingInfoResult && (
            <div className="p-3.5 bg-white border border-amber-200 rounded-xl space-y-2 text-xs shadow-xs animate-in fade-in">
              <div className="flex items-center justify-between font-bold text-amber-900">
                <span className="flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                  Missing Customer Information
                </span>
                <button onClick={handleDismiss} className="text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {missingInfoResult.missingFields.length === 0 ? (
                <p className="text-emerald-700 font-medium">All relevant customer details have been provided.</p>
              ) : (
                <div className="space-y-2">
                  <p className="text-slate-600">{missingInfoResult.reason}</p>
                  <div className="space-y-1">
                    {missingInfoResult.questionsToAsk.map((q, idx) => (
                      <div key={idx} className="p-2 bg-amber-50/70 rounded border border-amber-200 flex items-center justify-between gap-2">
                        <span className="text-slate-800">{q}</span>
                        <button
                          type="button"
                          onClick={() => handleApplyReply(q)}
                          className="text-[10px] font-bold px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded shrink-0"
                        >
                          Insert
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
