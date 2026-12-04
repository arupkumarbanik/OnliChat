import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Globe,
  Monitor,
  MapPin,
  Clock,
  MessageSquare,
  Sparkles,
  PlayCircle,
  ExternalLink,
  Send,
  X,
  History,
  TrendingUp,
  Award,
  Smile,
  ShieldCheck,
} from 'lucide-react';
import { Visitor, Website, VisitorTimelineItem } from '../../types';
import { api } from '../../services/api';
import { socketService } from '../../services/socket';

interface VisitorsViewProps {
  onStartChatWithVisitor: (convId: string) => void;
  onOpenSimulator: () => void;
  onNavigateToWidget?: () => void;
}

export const VisitorsView: React.FC<VisitorsViewProps> = ({
  onStartChatWithVisitor,
  onOpenSimulator,
  onNavigateToWidget,
}) => {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [websites, setWebsites] = useState<Website[]>([]);
  const [search, setSearch] = useState('');
  const [siteFilter, setSiteFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'offline'>('all');

  // Initiate Chat Modal
  const [chattingVisitor, setChattingVisitor] = useState<Visitor | null>(null);
  const [proactiveMessage, setProactiveMessage] = useState('Hi there! Let me know if you need any assistance finding what you need.');
  const [isSending, setIsSending] = useState(false);

  // Phase 7.6: Authoritative live presence count and site breakdown from presence:sync
  const [liveCount, setLiveCount] = useState(0);
  const [siteCounts, setSiteCounts] = useState<Record<string, number>>({});

  // Phase 7: Visitor Timeline Drawer
  const [timelineVisitor, setTimelineVisitor] = useState<Visitor | null>(null);
  const [timelineItems, setTimelineItems] = useState<VisitorTimelineItem[]>([]);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);

  const handleOpenTimeline = async (vis: Visitor) => {
    setTimelineVisitor(vis);
    setIsLoadingTimeline(true);
    try {
      const res = await api.getVisitorTimeline(vis.id);
      setTimelineItems(res.timeline || []);
    } catch (e) {
      console.error('Failed to load timeline:', e);
    } finally {
      setIsLoadingTimeline(false);
    }
  };

  const loadVisitors = async () => {
    try {
      const results = await Promise.allSettled([api.getVisitors(), api.getWebsites()]);
      const [vRes, wRes] = results;
      if (vRes.status === 'fulfilled' && vRes.value?.visitors) {
        setVisitors(vRes.value.visitors);
      }
      if (wRes.status === 'fulfilled' && wRes.value?.websites) {
        setWebsites(wRes.value.websites);
      }
    } catch (e) {
      console.warn('Visitors data update delayed:', e);
    }
  };

  useEffect(() => {
    loadVisitors();

    // Listen to real-time visitor navigation and status updates
    const unsub = socketService.on('visitor:updated', (data: any) => {
      const updatedVisitor: Visitor = data;
      setVisitors((prev) => {
        const idx = prev.findIndex((v) => v.id === updatedVisitor.id);
        if (idx !== -1) {
          const clone = [...prev];
          clone[idx] = updatedVisitor;
          return clone;
        } else {
          return [updatedVisitor, ...prev];
        }
      });
    });

    // Phase 7.6: Authoritative live presence sync
    const unsubPresence = socketService.on('presence:sync', (data: any) => {
      if (typeof data.activeCount === 'number') {
        setLiveCount(data.activeCount);
      }
      if (data.siteCounts) {
        setSiteCounts(data.siteCounts);
      }
    });

    // Refresh visitor list when test data is cleared
    const unsubCleared = socketService.on('test:data_cleared', () => {
      loadVisitors();
      setLiveCount(0);
    });

    const handleCustomCleared = () => {
      loadVisitors();
      setLiveCount(0);
    };
    window.addEventListener('test:data_cleared', handleCustomCleared);

    return () => {
      unsub();
      unsubPresence();
      unsubCleared();
      window.removeEventListener('test:data_cleared', handleCustomCleared);
    };
  }, []);

  const filteredVisitors = visitors.filter((v) => {
    if (siteFilter !== 'all' && v.siteId !== siteFilter) return false;
    if (statusFilter !== 'all' && v.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        v.name.toLowerCase().includes(q) ||
        v.email?.toLowerCase().includes(q) ||
        v.country.toLowerCase().includes(q) ||
        v.currentPage.toLowerCase().includes(q) ||
        v.id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleInitiateChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chattingVisitor || isSending) return;

    setIsSending(true);
    try {
      const res = await api.initiateChat(chattingVisitor.id, proactiveMessage);
      setChattingVisitor(null);
      onStartChatWithVisitor(res.conversation.id);
    } catch (e) {
      console.error('Failed to initiate chat:', e);
    } finally {
      setIsSending(false);
    }
  };

  const getWebsiteName = (siteId: string) => {
    return websites.find((w) => w.id === siteId)?.name || 'Main Website';
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Real-Time Visitors Monitor</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              {siteFilter === 'all' ? liveCount : (siteCounts[siteFilter] ?? 0)} Online Now
            </span>
          </div>
          <p className="text-sm text-slate-600 mt-1 font-normal leading-relaxed">
            Live telemetry of active visitors browsing your connected websites.
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-orange-100/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="search-visitors-input"
              type="text"
              placeholder="Search by name, URL, country..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-sm pl-9 pr-3.5 py-2 rounded-xl border border-orange-200/70 bg-[#FFFBF7] focus:bg-white focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span className="font-medium">Website:</span>
            <select
              id="filter-visitor-site"
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value)}
              className="text-sm font-medium px-3 py-1.5 rounded-xl border border-orange-200/70 bg-[#FFFBF7] text-slate-700 cursor-pointer"
            >
              <option value="all">All Websites</option>
              {websites.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Online / Offline Filter */}
        <div className="flex bg-orange-50/50 p-1 rounded-xl text-sm font-medium border border-orange-100/60">
          {(['all', 'online', 'offline'] as const).map((st) => (
            <button
              key={st}
              id={`filter-visitor-status-${st}`}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-sm capitalize transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Visitors Table */}
      <div className="bg-white rounded-2xl border border-orange-100/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse table-fixed">
            <thead>
              <tr className="bg-[#FFFBF7] border-b border-orange-100/80 text-slate-500 font-semibold uppercase tracking-wider text-xs">
                <th className="py-3 pl-4 pr-2 w-[17%]">Visitor</th>
                <th className="py-3 px-2 w-[8%]">Status</th>
                <th className="py-3 px-2 w-[10%]">Website</th>
                <th className="py-3 px-2 w-[15%]">Current Page URL</th>
                <th className="py-3 px-2 w-[11%]">Device & OS</th>
                <th className="py-3 px-2 w-[10%]">Location</th>
                <th className="py-3 px-2 w-[8%]">Last Active</th>
                <th className="py-3 pl-1 pr-2.5 text-right w-[21%]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVisitors.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400 text-sm">
                    <div className="max-w-xs mx-auto space-y-3">
                      <Users className="w-10 h-10 text-slate-300 mx-auto" />
                      <div>
                        <p className="font-bold text-slate-800 text-base">No visitors yet</p>
                        <p className="text-slate-500 text-sm mt-0.5">
                          Install your widget to start seeing visitors.
                        </p>
                      </div>
                      {onNavigateToWidget && (
                        <button
                          id="btn-visitors-get-widget"
                          onClick={onNavigateToWidget}
                          className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl font-semibold text-sm transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <span>Get Widget Code</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredVisitors.map((vis) => {
                  const isOnline = vis.status === 'online';
                  return (
                    <tr key={vis.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Visitor Name */}
                      <td className="py-3 pl-4 pr-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {vis.name.charAt(0)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-bold text-slate-900 text-sm truncate" title={vis.name}>
                                {vis.name}
                              </span>
                              {vis.isReturning ? (
                                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-orange-50 text-orange-700 border border-orange-200 flex-shrink-0 tracking-wide">
                                  RETURNING
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex-shrink-0 tracking-wide">
                                  NEW
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 truncate" title={vis.email || vis.id}>
                              {vis.email || vis.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase whitespace-nowrap ${
                            isOnline
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                              isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                            }`}
                          ></span>
                          {vis.status}
                        </span>
                      </td>

                      {/* Website */}
                      <td className="py-3 px-2">
                        <div className="font-semibold text-slate-800 text-sm truncate" title={getWebsiteName(vis.siteId)}>
                          {getWebsiteName(vis.siteId)}
                        </div>
                      </td>

                      {/* Current Page */}
                      <td className="py-3 px-2">
                        <div className="truncate text-slate-700 font-mono text-xs" title={vis.currentPage}>
                          {vis.currentPage || '/'}
                        </div>
                        {vis.pageTitle && (
                          <div className="text-xs text-slate-400 truncate" title={vis.pageTitle}>
                            {vis.pageTitle}
                          </div>
                        )}
                      </td>

                      {/* Device & OS */}
                      <td className="py-3 px-2">
                        <div className="text-slate-800 font-medium text-sm truncate" title={vis.browser}>
                          {vis.browser}
                        </div>
                        <div className="text-xs text-slate-400 truncate" title={`${vis.device} • ${vis.os}`}>
                          {vis.device} • {vis.os}
                        </div>
                      </td>

                      {/* Location */}
                      <td className="py-3 px-2 text-slate-700 text-sm">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span className="truncate text-xs sm:text-sm" title={vis.country || 'Location unavailable'}>
                            {vis.country || 'Location unavailable'}
                          </span>
                        </div>
                      </td>

                      {/* Last Active */}
                      <td className="py-3 px-2 text-slate-500 text-xs whitespace-nowrap">
                        {new Date(vis.lastSeen).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      {/* Action */}
                      <td className="py-3 pl-1 pr-2.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1 whitespace-nowrap">
                          <button
                            id={`btn-timeline-visitor-${vis.id}`}
                            onClick={() => handleOpenTimeline(vis)}
                            className="px-1.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium text-xs border border-slate-200 transition-colors inline-flex items-center gap-1 cursor-pointer flex-shrink-0"
                            title="View chronological visitor timeline"
                          >
                            <History className="w-3 h-3 text-slate-500 flex-shrink-0" />
                            <span>Timeline</span>
                          </button>
                          <button
                            id={`btn-chat-visitor-${vis.id}`}
                            onClick={() => setChattingVisitor(vis)}
                            className="px-2 py-1 rounded-xl bg-orange-50 text-orange-700 hover:bg-orange-100 font-semibold text-xs border border-orange-200 transition-colors inline-flex items-center gap-1 cursor-pointer flex-shrink-0"
                          >
                            <MessageSquare className="w-3 h-3 text-orange-600 flex-shrink-0" />
                            <span>Initiate Chat</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Initiate Live Chat */}
      {chattingVisitor && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-base text-slate-900">Initiate Live Chat</h3>
                <p className="text-xs text-slate-500">Send proactive message to {chattingVisitor.name}</p>
              </div>
              <button
                onClick={() => setChattingVisitor(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleInitiateChat} className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <div><strong>Current URL:</strong> {chattingVisitor.currentPage}</div>
                <div><strong>Device:</strong> {chattingVisitor.browser} ({chattingVisitor.device})</div>
                <div><strong>Location:</strong> {chattingVisitor.country}</div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Proactive Greeting Message
                </label>
                <textarea
                  rows={3}
                  required
                  value={proactiveMessage}
                  onChange={(e) => setProactiveMessage(e.target.value)}
                  placeholder="Type message that will pop open on the visitor's widget..."
                  className="w-full text-xs p-3 rounded-xl border border-orange-200 bg-[#FFFBF7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setChattingVisitor(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-confirm-initiate-chat"
                  type="submit"
                  disabled={isSending}
                  className="px-4 py-2 bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white font-bold text-xs rounded-xl shadow-orange-glow flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSending ? 'Connecting...' : 'Start Chat'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Visitor Chronological Timeline */}
      {timelineVisitor && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-slate-900">Visitor Journey Timeline</h3>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 text-slate-700">
                    {timelineVisitor.isReturning ? 'Returning Visitor' : 'New Visitor'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{timelineVisitor.name} ({timelineVisitor.email || timelineVisitor.id})</p>
              </div>
              <button
                onClick={() => setTimelineVisitor(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Highlights */}
            <div className="grid grid-cols-4 gap-2 py-3 border-b border-slate-100 text-xs flex-shrink-0">
              <div className="p-2 bg-slate-50 rounded-lg">
                <div className="text-[10px] text-slate-400">Current Page</div>
                <div className="font-mono font-semibold text-slate-700 truncate">{timelineVisitor.currentPage || '/'}</div>
              </div>
              <div className="p-2 bg-slate-50 rounded-lg">
                <div className="text-[10px] text-slate-400">Lead Score</div>
                <div className="font-bold text-purple-700">{timelineVisitor.leadScore || 0} / 100</div>
              </div>
              <div className="p-2 bg-slate-50 rounded-lg">
                <div className="text-[10px] text-slate-400">Device & OS</div>
                <div className="font-semibold text-slate-700">{timelineVisitor.device} • {timelineVisitor.browser}</div>
              </div>
              <div className="p-2 bg-slate-50 rounded-lg">
                <div className="text-[10px] text-slate-400">First Seen</div>
                <div className="font-semibold text-slate-700">{new Date(timelineVisitor.firstSeen).toLocaleDateString()}</div>
              </div>
            </div>

            {/* Timeline Stream */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
              {isLoadingTimeline ? (
                <div className="py-12 text-center text-xs text-slate-400">Loading timeline events...</div>
              ) : timelineItems.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">No events recorded for this visitor yet.</div>
              ) : (
                <div className="relative pl-6 border-l-2 border-slate-200 space-y-4">
                  {timelineItems.map((item) => (
                    <div key={item.id} className="relative group">
                      <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-white border-2 border-orange-500 flex items-center justify-center shadow-xs">
                        <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
                      </div>
                      <div className="bg-slate-50 hover:bg-slate-100/80 p-3 rounded-xl border border-slate-200/70 transition-colors text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">{item.title}</span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-slate-600 font-medium">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end flex-shrink-0">
              <button
                onClick={() => setTimelineVisitor(null)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
