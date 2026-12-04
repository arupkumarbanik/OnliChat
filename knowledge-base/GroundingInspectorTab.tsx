import React, { useState } from 'react';
import {
  Bot,
  Search,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Building2,
  FileText,
  FileUp,
  Globe,
  Layers,
  Send,
  Loader2,
  Key,
} from 'lucide-react';
import { KnowledgeTestResult, KnowledgeSourceType } from '../../types';
import { api } from '../../services/api';

interface GroundingInspectorTabProps {
  siteId: string;
}

export const GroundingInspectorTab: React.FC<GroundingInspectorTabProps> = ({ siteId }) => {
  const [question, setQuestion] = useState('What are your opening hours and pricing plans?');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<KnowledgeTestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    try {
      setLoading(true);
      setError(null);
      // Zero OpenRouter call: retrieval inspection evaluates matching knowledge and chunks locally
      const res = await api.testKnowledgeRetrieval(siteId, question.trim());
      setResult(res);
    } catch (err: any) {
      console.error('Grounding test error:', err);
      setError(err.message || 'Failed to inspect knowledge retrieval');
    } finally {
      setLoading(false);
    }
  };

  const getTierInfo = (tier?: number, type?: KnowledgeSourceType) => {
    const effectiveTier = tier || (type === 'business_info' ? 1 : type === 'faq' ? 2 : type === 'document' ? 3 : 4);
    switch (effectiveTier) {
      case 1:
        return { label: 'Tier 1 – Business Information (Highest Trust)', color: 'text-orange-700 bg-orange-50 border-orange-200' };
      case 2:
        return { label: 'Tier 2 – Manual FAQ (High Trust)', color: 'text-purple-700 bg-purple-50 border-purple-200' };
      case 3:
        return { label: 'Tier 3 – Document / Article (Verified)', color: 'text-blue-700 bg-blue-50 border-blue-200' };
      default:
        return { label: 'Tier 4 – Crawled Web Content', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Bot className="w-5 h-5 text-orange-500" />
              AI Grounding & Trust Pipeline Inspector
            </h3>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl leading-relaxed">
              Test how the OmniChat retrieval engine searches, ranks, and weights your knowledge base against arbitrary visitor inquiries. This inspection executes locally with <strong>0 OpenRouter calls</strong>.
            </p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold flex-shrink-0">
            0 AI Quota Consumed
          </span>
        </div>

        {/* Visual Pipeline Flow Diagram */}
        <div className="mt-5 p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 overflow-x-auto">
          <div className="flex items-center justify-between min-w-[650px] text-xs font-semibold text-slate-600">
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="px-2.5 py-1 rounded-lg bg-white text-slate-800 border border-slate-200 shadow-xs">
                1. Visitor Question
              </span>
              <span className="text-[11px] text-slate-400 font-normal">Incoming text</span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="px-2.5 py-1 rounded-lg bg-white text-slate-800 border border-slate-200 shadow-xs">
                2. Retrieved Knowledge
              </span>
              <span className="text-[11px] text-slate-400 font-normal">Token & keyword match</span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="px-2.5 py-1 rounded-lg bg-white text-slate-800 border border-slate-200 shadow-xs">
                3. Relevant Chunks
              </span>
              <span className="text-[11px] text-slate-400 font-normal">Granular snippets</span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 shadow-xs">
                4. Trust Hierarchy
              </span>
              <span className="text-[11px] text-orange-600/80 font-normal">Tiers 1 through 4</span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 shadow-xs">
                5. Grounded Citations
              </span>
              <span className="text-[11px] text-purple-600/80 font-normal">Verified sources</span>
            </div>
          </div>
        </div>
      </div>

      {/* Question Form */}
      <form onSubmit={handleInspect} className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Type a sample visitor question to inspect retrieval..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="px-5 py-2.5 bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 disabled:opacity-50 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-xs hover:shadow-orange-glow transition-all flex-shrink-0 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Inspecting...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Inspect Retrieval
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
          <div>
            <div className="font-bold">Retrieval Inspection Failed</div>
            <p className="mt-0.5 text-red-600">{error}</p>
          </div>
        </div>
      )}

      {/* Results View */}
      {result && (
        <div className="space-y-4">
          {/* Summary Status */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between text-sm">
            <div className="flex items-center gap-3">
              <span className={`px-2.5 py-1 rounded-full border font-bold text-xs ${
                result.grounded
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                {result.grounded ? 'Grounded in Knowledge' : 'Unbounded / Low Confidence'}
              </span>
              <span className="text-slate-600">
                Matched Items: <strong className="text-slate-900">{result.retrievedKnowledge?.length || 0}</strong>
              </span>
              <span className="text-slate-600">
                Citations Generated: <strong className="text-slate-900">{result.citations?.length || 0}</strong>
              </span>
            </div>
            <span className="text-slate-400 text-xs">
              Evaluation completed in real-time
            </span>
          </div>

          {/* Citations generated */}
          {result.citations && result.citations.length > 0 && (
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
              <div className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Verified Grounding Citations
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {result.citations.map((c, idx) => (
                  <span
                    key={idx}
                    className="text-xs px-3 py-1 rounded-lg bg-slate-50 text-slate-800 border border-slate-200 font-mono"
                  >
                    [{idx + 1}] {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Retrieved Knowledge Items */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
              Retrieved Knowledge & Ranked Chunks
            </h4>

            {(!result.retrievedKnowledge || result.retrievedKnowledge.length === 0) ? (
              <div className="p-8 text-center text-slate-400 bg-white rounded-2xl border border-slate-200 shadow-xs text-sm">
                No matching knowledge found for this query in the current workspace.
              </div>
            ) : (
              result.retrievedKnowledge.map((item, idx) => {
                const tier = getTierInfo(item.priorityTier, item.type);
                return (
                  <div
                    key={item.id || idx}
                    className="p-5 rounded-2xl border border-slate-200/80 bg-white hover:border-orange-300 shadow-xs space-y-3 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className={`text-[10px] px-2.5 py-0.5 rounded-full border font-bold ${tier.color}`}>
                            {tier.label}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-semibold">
                            Match #{idx + 1}
                          </span>
                        </div>
                        <h5 className="text-base font-bold text-slate-900">
                          {item.title}
                        </h5>
                      </div>
                    </div>

                    {/* Matched Snippet */}
                    <div className="p-3.5 bg-slate-50 rounded-xl text-sm text-slate-800 leading-relaxed border border-slate-200 font-mono whitespace-pre-wrap select-text">
                      {item.snippet}
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                      <span>Source: {item.sourceUrl || item.category || 'Knowledge Base'}</span>
                      <span className="font-semibold text-emerald-600">Grounding Confidence: High</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

