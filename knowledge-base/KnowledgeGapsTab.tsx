import React, { useState, useEffect } from 'react';
import {
  HelpCircle,
  AlertCircle,
  FileText,
  Building2,
  CheckCircle2,
  RefreshCw,
  Search,
  Filter,
  ArrowRight,
  Plus,
  Clock,
  Sparkles,
  Check,
  XCircle,
} from 'lucide-react';
import { KnowledgeGapItem } from '../../types';
import { api } from '../../services/api';

interface KnowledgeGapsTabProps {
  siteId: string;
  onCreateArticleFromGap: (question: string) => void;
  onCreateFaqFromGap: (question: string) => void;
  onNavigateToBusinessInfo: () => void;
}

export const KnowledgeGapsTab: React.FC<KnowledgeGapsTabProps> = ({
  siteId,
  onCreateArticleFromGap,
  onCreateFaqFromGap,
  onNavigateToBusinessInfo,
}) => {
  const [gaps, setGaps] = useState<(KnowledgeGapItem & { isResolved?: boolean })[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterReason, setFilterReason] = useState('all');
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const fetchGaps = async () => {
    try {
      setLoading(true);
      const res = await api.getKnowledgeGaps(siteId);
      setGaps(res.gaps || []);
    } catch (err) {
      console.error('Failed to load knowledge gaps:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGaps();
  }, [siteId]);

  const handleResolve = async (gap: KnowledgeGapItem) => {
    try {
      setResolvingId(gap.id);
      await api.resolveKnowledgeGap(gap.id, gap.question);
      setGaps((prev) =>
        prev.map((g) => (g.id === gap.id ? { ...g, isResolved: true } : g))
      );
    } catch (err) {
      console.error('Failed to resolve knowledge gap:', err);
    } finally {
      setResolvingId(null);
    }
  };

  const getReasonBadge = (reason: string) => {
    switch (reason) {
      case 'no_grounding':
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 font-semibold">
            No Knowledge Found
          </span>
        );
      case 'visitor_requested_human':
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-semibold">
            Human Handoff Requested
          </span>
        );
      case 'low_confidence':
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
            Low Grounding Confidence
          </span>
        );
      default:
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-semibold">
            Unanswered
          </span>
        );
    }
  };

  const filteredGaps = gaps.filter((g) => {
    if (search && !g.question.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterReason !== 'all' && g.reason !== filterReason) return false;
    return true;
  });

  const activeGaps = filteredGaps.filter((g) => !g.isResolved);
  const resolvedGaps = filteredGaps.filter((g) => g.isResolved);

  return (
    <div className="space-y-6">
      {/* Header & Overview Banner */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-amber-500" />
              Visitor Knowledge Gaps
            </h3>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
              {activeGaps.length} Actionable Gaps
            </span>
          </div>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
            These questions were asked by visitors in real live support chats but couldn't be answered with high confidence. Adding knowledge for these topics immediately boosts AI resolution rate.
          </p>
        </div>

        <button
          onClick={fetchGaps}
          className="p-2 text-slate-500 hover:text-slate-800 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors self-end md:self-center cursor-pointer"
          title="Refresh Gaps"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search visitor questions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto text-sm text-slate-600">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-medium text-slate-500">Reason:</span>
          <select
            value={filterReason}
            onChange={(e) => setFilterReason(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-sm text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer"
          >
            <option value="all">All Reasons</option>
            <option value="no_grounding">No Knowledge Found</option>
            <option value="visitor_requested_human">Human Handoff</option>
            <option value="low_confidence">Low Confidence</option>
          </select>
        </div>
      </div>

      {/* Actionable Gaps List */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 shadow-xs text-sm">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-orange-500" />
            Analyzing visitor question logs...
          </div>
        ) : activeGaps.length === 0 ? (
          <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 shadow-xs">
            <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
            <div className="text-base font-bold text-slate-800">No active knowledge gaps detected!</div>
            <p className="text-sm text-slate-500 mt-1">
              Your AI assistant is answering visitor inquiries with good grounding coverage.
            </p>
          </div>
        ) : (
          activeGaps.map((gap) => (
            <div
              key={gap.id}
              className="p-5 rounded-2xl border border-slate-200/80 bg-white hover:border-orange-300 shadow-xs hover:shadow-sm transition-all space-y-3"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-semibold flex items-center gap-1">
                    Asked {gap.frequency}x
                  </span>
                  {getReasonBadge(gap.reason)}
                  {gap.lastAskedAt && (
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(gap.lastAskedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleResolve(gap)}
                    disabled={resolvingId === gap.id}
                    className="px-3 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                    title="Mark as resolved or ignore"
                  >
                    Ignore / Resolve
                  </button>
                </div>
              </div>

              <div className="text-base font-bold text-slate-900">
                "{gap.question}"
              </div>

              {/* 1-Click Action Buttons */}
              <div className="pt-2 flex items-center gap-2 flex-wrap border-t border-slate-100">
                <span className="text-xs font-medium text-slate-400 mr-1">Solve with:</span>
                <button
                  onClick={() => onCreateFaqFromGap(gap.question)}
                  className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100/80 text-purple-700 border border-purple-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-purple-600" />
                  Create FAQ
                </button>
                <button
                  onClick={() => onCreateArticleFromGap(gap.question)}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100/80 text-blue-700 border border-blue-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-blue-600" />
                  Create Article
                </button>
                <button
                  onClick={onNavigateToBusinessInfo}
                  className="px-3 py-1.5 bg-orange-50 hover:bg-orange-100/80 text-orange-700 border border-orange-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5 text-orange-600" />
                  Add Business Info
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Resolved Gaps List */}
      {resolvedGaps.length > 0 && (
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Resolved / Ignored Inquiries ({resolvedGaps.length})</span>
          </div>
          <div className="divide-y divide-slate-100 bg-white rounded-xl border border-slate-200 shadow-2xs">
            {resolvedGaps.map((g) => (
              <div key={g.id} className="p-3 flex items-center justify-between text-xs text-slate-500">
                <span className="line-through text-slate-400">{g.question}</span>
                <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Resolved
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
