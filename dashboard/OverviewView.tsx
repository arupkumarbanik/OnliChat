import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Users,
  Award,
  Bot,
  ArrowRight,
  TrendingUp,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  ExternalLink,
  ChevronRight,
  PlayCircle,
} from 'lucide-react';
import { DashboardStats, Conversation, Lead, AIAgentConfig, Website } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { socketService } from '../../services/socket';

interface OverviewViewProps {
  onNavigateToConversations: (convId?: string) => void;
  onNavigateToWebsites: () => void;
  onNavigateToVisitors: () => void;
  onOpenSimulator: () => void;
  onOpenSetupGuide?: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  onNavigateToConversations,
  onNavigateToWebsites,
  onNavigateToVisitors,
  onOpenSimulator,
  onOpenSetupGuide,
}) => {
  const { workspace } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentConversations, setRecentConversations] = useState<Conversation[]>([]);
  const [recentLeads, setRecentLeads] = useState<Lead[]>([]);
  const [aiConfig, setAiConfig] = useState<AIAgentConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [websites, setWebsites] = useState<Website[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('all');
  // Authoritative live visitor count & per-site counts from presence:sync
  const [liveVisitorsCount, setLiveVisitorsCount] = useState<number | null>(null);
  const [siteCounts, setSiteCounts] = useState<Record<string, number>>({});

  const loadData = async (siteId = selectedSiteId) => {
    try {
      const sParam = siteId !== 'all' ? siteId : undefined;
      const results = await Promise.allSettled([
        api.getStats(sParam),
        api.getConversations({ status: 'all', siteId: sParam }),
        api.getLeads({ siteId: sParam }),
        api.getAIAgentConfig(),
        api.getWebsites(),
      ]);

      const [sRes, cRes, lRes, aRes, wRes] = results;

      if (sRes.status === 'fulfilled' && sRes.value) {
        setStats(sRes.value);
      }
      if (cRes.status === 'fulfilled' && cRes.value?.conversations) {
        setRecentConversations(cRes.value.conversations.slice(0, 5));
      }
      if (lRes.status === 'fulfilled' && lRes.value?.leads) {
        setRecentLeads(lRes.value.leads.slice(0, 5));
      }
      if (aRes.status === 'fulfilled' && aRes.value?.config) {
        setAiConfig(aRes.value.config);
      }
      if (wRes.status === 'fulfilled' && wRes.value?.websites) {
        setWebsites(wRes.value.websites);
      }
    } catch (e) {
      console.warn('Overview data update delayed:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedSiteId);
    const interval = setInterval(() => loadData(selectedSiteId), 8000);
    return () => clearInterval(interval);
  }, [selectedSiteId]);

  // Real-time presence sync — authoritative single source of truth
  useEffect(() => {
    const unsub = socketService.on('presence:sync', (data: any) => {
      if (typeof data.activeCount === 'number') {
        setLiveVisitorsCount(data.activeCount);
      }
      if (data.siteCounts) {
        setSiteCounts(data.siteCounts);
      }
    });
    const unsubCleared = socketService.on('test:data_cleared', () => {
      loadData(selectedSiteId);
    });
    const handleCustomCleared = () => {
      loadData(selectedSiteId);
    };
    window.addEventListener('test:data_cleared', handleCustomCleared);

    return () => {
      unsub();
      unsubCleared();
      window.removeEventListener('test:data_cleared', handleCustomCleared);
    };
  }, [selectedSiteId]);

  const openChatsCount = stats?.openConversations ?? 0;
  // Use authoritative WebSocket presence count for overall or selected website
  const onlineVisitorsCount =
    selectedSiteId === 'all'
      ? (liveVisitorsCount !== null ? liveVisitorsCount : (stats?.visitorsOnline ?? 0))
      : (siteCounts[selectedSiteId] ?? (stats?.websiteStats?.find((w) => w.siteId === selectedSiteId)?.visitorsOnline ?? 0));
  const totalLeadsCount = stats?.totalLeads ?? recentLeads.length;
  const isAiActive = aiConfig?.enabled ?? false;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* BEGIN: Hero Status Banner */}
      <section
        className="relative overflow-hidden rounded-2xl bg-white border border-orange-200/80 p-7 text-slate-800 shadow-sm"
        data-purpose="hero-engine-banner"
      >
        {/* Left accent line in radiant brand orange */}
        <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-orange-500 via-[#FF6B00] to-amber-500"></div>
        {/* Warm Glow Background Accents */}
        <div className="absolute -right-12 -top-20 w-80 h-80 bg-orange-100/50 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute right-1/3 -bottom-16 w-64 h-64 bg-amber-100/40 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5 pl-1.5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-xs font-semibold shadow-xs">
              <span className="relative flex h-2 w-2">
                <span className="pulse-dot absolute inline-flex h-full w-full rounded-full bg-orange-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-600"></span>
              </span>
              Live Support Engine Active
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
              {workspace?.name || 'My Workspace'}
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl font-normal leading-relaxed">
              Real-time visitor monitoring, AI grounded replies, and instant conversation inbox with automated intent scoring.
            </p>
            {websites.length > 0 && (
              <div className="flex items-center gap-2 pt-1">
                <span className="text-sm font-medium text-slate-600">Website Filter:</span>
                <select
                  id="overview-site-selector"
                  value={selectedSiteId}
                  onChange={(e) => {
                    const newSite = e.target.value;
                    setSelectedSiteId(newSite);
                    loadData(newSite);
                  }}
                  className="bg-white border border-orange-200 text-slate-700 text-sm font-medium rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500/20 shadow-2xs cursor-pointer"
                >
                  <option value="all">All Connected Websites</option>
                  {websites.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.domain})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0 pt-2 md:pt-0">
            {onOpenSetupGuide && (
              <button
                id="btn-overview-setup-guide"
                onClick={onOpenSetupGuide}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-orange-50/70 text-slate-700 border border-orange-200 hover:border-orange-300 rounded-xl text-sm font-semibold tracking-wide transition shadow-sm cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-orange-600" />
                <span>Setup Guide</span>
              </button>
            )}

            <button
              id="btn-overview-conversations"
              onClick={onNavigateToConversations}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white rounded-xl text-sm font-semibold tracking-wide transition shadow-orange-glow cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>View Inbox</span>
            </button>
          </div>
        </div>
      </section>
      {/* END: Hero Status Banner */}

      {/* BEGIN: Polished Metric Cards (KPI Grid) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-purpose="kpi-metrics-grid">
        {/* Metric 1: Live Visitors */}
        <div
          id="kpi-live-visitors"
          onClick={onNavigateToVisitors}
          className="bg-white p-5 rounded-2xl border border-orange-100/80 hover:border-orange-300 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer"
        >
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold tracking-wider uppercase text-slate-500">Live Visitors</span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center group-hover:bg-orange-500 group-hover:text-white transition-colors">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{onlineVisitorsCount}</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Online now
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-normal">Visitors browsing right now</p>
          </div>
        </div>

        {/* Metric 2: Open Chats */}
        <div
          id="kpi-open-conversations"
          onClick={() => onNavigateToConversations()}
          className="bg-white p-5 rounded-2xl border border-orange-100/80 hover:border-orange-300 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer"
        >
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold tracking-wider uppercase text-slate-500">Open Chats</span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center group-hover:bg-[#FF6B00] group-hover:text-white transition-colors">
              <MessageSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{openChatsCount}</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                {openChatsCount === 1 ? 'needs reply' : 'needing reply'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-normal">Unresolved customer inquiries</p>
          </div>
        </div>

        {/* Metric 3: Leads Detected */}
        <div
          id="kpi-new-leads"
          className="bg-white p-5 rounded-2xl border border-orange-100/80 hover:border-orange-300 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
        >
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold tracking-wider uppercase text-slate-500">Leads Detected</span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center group-hover:bg-orange-500 group-hover:text-white transition-colors">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{totalLeadsCount}</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                high-intent
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-normal">Captured by AI intelligence</p>
          </div>
        </div>

        {/* Metric 4: AI Support */}
        <div
          id="kpi-ai-status"
          className="bg-white p-5 rounded-2xl border border-orange-100/80 hover:border-emerald-300 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
        >
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold tracking-wider uppercase text-slate-500">AI Support</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200/60 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Bot className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {isAiActive ? 'Active' : 'Standby'}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                  isAiActive
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-500 border border-slate-200'
                }`}
              >
                {isAiActive ? 'Auto-Replies ON' : 'Off'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-normal">Grounded knowledge assistant</p>
          </div>
        </div>
      </section>
      {/* END: Polished Metric Cards */}

      {/* BEGIN: Critical Alert Banner */}
      {openChatsCount > 0 ? (
        <section
          className="rounded-xl border border-orange-300/80 bg-[#FFF7ED] p-4 flex items-center justify-between shadow-xs"
          data-purpose="inbox-action-alert"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-600 border border-orange-200 flex items-center justify-center shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-orange-950">Action Required:</span>
              <span className="text-xs text-orange-900 ml-1">
                You have{' '}
                <strong className="font-bold text-orange-950">
                  {openChatsCount} open conversation{openChatsCount > 1 ? 's' : ''}
                </strong>{' '}
                awaiting response from team agents.
              </span>
            </div>
          </div>
          <button
            id="btn-alert-view-inbox"
            onClick={() => onNavigateToConversations()}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 px-3.5 py-1.5 rounded-lg transition-colors shadow-xs cursor-pointer"
          >
            <span>View in Inbox</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </section>
      ) : (
        <section className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-xs font-medium text-emerald-900">
              All caught up! No unanswered customer conversations in your queue.
            </span>
          </div>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-100/60 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            Queue Clean
          </span>
        </section>
      )}
      {/* END: Critical Alert Banner */}

      {/* BEGIN: 2-Column Split Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Column 1 (7/12): Recent Conversations */}
        <div
          className="lg:col-span-7 bg-white rounded-2xl border border-orange-100/80 shadow-sm flex flex-col overflow-hidden"
          data-purpose="recent-conversations-card"
        >
          <div className="px-6 py-4 border-b border-orange-50 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Conversations</h3>
              <p className="text-sm text-slate-600">Latest active customer chats across channels</p>
            </div>
            <button
              id="btn-overview-all-chats"
              onClick={() => onNavigateToConversations()}
              className="text-sm font-semibold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Conversations List Table / Feed */}
          <div className="divide-y divide-orange-50/60 text-sm flex-1">
            {recentConversations.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs space-y-2">
                <MessageSquare className="w-8 h-8 text-orange-200 mx-auto" />
                <p className="font-semibold text-slate-700">No conversations yet.</p>
                <p className="text-xs text-slate-500">Incoming customer conversations will appear here in real-time.</p>
              </div>
            ) : (
              recentConversations.map((conv, idx) => {
                const name = conv.visitor?.name || 'Customer';
                const initials = name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                const isEven = idx % 2 === 0;
                const avatarColor = isEven
                  ? 'bg-orange-50 text-orange-600 border-orange-200/80 group-hover:border-orange-400'
                  : 'bg-amber-50 text-amber-700 border-amber-200 group-hover:border-amber-400';

                return (
                  <div
                    key={conv.id}
                    id={`conv-item-${conv.id}`}
                    onClick={() => onNavigateToConversations(conv.id)}
                    className="p-4 hover:bg-[#FFFBF7] transition-colors flex items-center justify-between gap-4 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full font-bold text-xs flex items-center justify-center border shrink-0 ${avatarColor}`}
                      >
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 truncate">{name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              conv.status === 'open'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}
                          >
                            {conv.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 truncate mt-0.5">
                          {conv.intent ? (
                            <>
                              Intent:{' '}
                              <strong className="text-orange-700 font-semibold">{conv.intent}</strong> —{' '}
                              {conv.summary || 'Customer inquiry in progress.'}
                            </>
                          ) : (
                            conv.summary || 'General support inquiry.'
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[11px] font-mono font-medium text-slate-400">
                        {new Date(conv.lastMessageAt || Date.now()).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <div className="mt-1 flex justify-end">
                        {conv.unreadCountByAgent && conv.unreadCountByAgent > 0 ? (
                          <span className="w-2 h-2 rounded-full bg-orange-600" title="Unread message"></span>
                        ) : (
                          <span
                            className={`w-2 h-2 rounded-full ${
                              conv.status === 'open' ? 'bg-amber-500' : 'bg-slate-300'
                            }`}
                          ></span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom Footer Bar */}
          <div className="p-3 bg-[#FFFBF7] border-t border-orange-50 text-center">
            <span className="text-xs text-slate-500 font-medium">
              Showing {recentConversations.length} of {openChatsCount} open customer threads
            </span>
          </div>
        </div>

        {/* Column 2 (5/12): Detected Leads & Intent Scoring */}
        <div
          className="lg:col-span-5 bg-white rounded-2xl border border-orange-100/80 shadow-sm flex flex-col overflow-hidden"
          data-purpose="detected-leads-card"
        >
          <div className="px-6 py-4 border-b border-orange-50 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">Detected Leads</h3>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                  {recentLeads.length} Captured
                </span>
              </div>
              <p className="text-sm text-slate-600">Visitors expressing verified buying intent</p>
            </div>
            <button
              onClick={onNavigateToWebsites}
              className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              title="Pipeline settings"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
          </div>

          {/* Leads Card Stack */}
          <div className="p-4 space-y-3.5 flex-1">
            {recentLeads.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs space-y-2">
                <Award className="w-8 h-8 text-orange-200 mx-auto" />
                <p className="font-semibold text-slate-700">No leads captured yet.</p>
                <p className="text-xs text-slate-500">
                  AI will detect high-intent leads and score buying intent automatically.
                </p>
              </div>
            ) : (
              recentLeads.map((lead) => {
                const score = lead.leadScore || 0;
                const isHigh = score >= 60;
                return (
                  <div
                    key={lead.id}
                    className={`p-3.5 rounded-xl border transition-all group ${
                      isHigh
                        ? 'border-orange-200/90 bg-[#FFF9F2] hover:border-orange-300'
                        : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 truncate">{lead.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              isHigh
                                ? 'bg-orange-100 text-orange-800 border border-orange-200'
                                : 'bg-slate-200 text-slate-700 border border-slate-300'
                            }`}
                          >
                            Score: {score}/100
                          </span>
                        </div>
                        <p className="text-xs font-mono text-slate-600 truncate mt-1">
                          {lead.email || lead.requirement || lead.intent || 'Website prospect'}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                          isHigh
                            ? 'bg-orange-100 text-orange-800 border border-orange-200'
                            : 'bg-slate-200 text-slate-700 border border-slate-300'
                        }`}
                      >
                        {lead.leadCategory === 'high' ? 'HIGH_INTENT' : lead.leadStatus.toUpperCase()}
                      </span>
                    </div>

                    {/* Progress bar for lead score */}
                    <div className="mt-3">
                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-1.5 rounded-full ${
                            isHigh
                              ? 'bg-gradient-to-r from-orange-400 to-[#EA580C]'
                              : 'bg-slate-400'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(10, score))}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500 pt-1">
                      <span className="truncate max-w-[180px]">
                        Trigger: {lead.intent ? `${lead.intent} inquiry` : 'Pricing interaction'}
                      </span>
                      <button
                        onClick={() => {
                          if (lead.conversationId) {
                            onNavigateToConversations(lead.conversationId);
                          }
                        }}
                        className="font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
                      >
                        Outreach →
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom Summary */}
          <div className="mt-auto p-3 bg-[#FFFBF7] border-t border-orange-50 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Automatic sync to CRM is active</span>
            <button
              onClick={onNavigateToWebsites}
              className="font-bold text-orange-600 hover:text-orange-700 hover:underline cursor-pointer"
            >
              Configure Pipeline
            </button>
          </div>
        </div>
      </div>
      {/* END: 2-Column Split Content Area */}
    </div>
  );
};
