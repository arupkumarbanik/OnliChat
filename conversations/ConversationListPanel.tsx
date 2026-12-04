import React, { useState } from 'react';
import {
  Search,
  Filter,
  Inbox,
  User,
  Clock,
  Sparkles,
  Bot,
  UserCheck,
  ShieldAlert,
  Flame,
  CheckCircle2,
  AlertCircle,
  X,
  RotateCcw,
  Tag,
  SlidersHorizontal,
} from 'lucide-react';
import { Conversation, User as UserType } from '../../types';

export type InboxView =
  | 'all'
  | 'open'
  | 'unassigned'
  | 'assigned_to_me'
  | 'pending'
  | 'resolved'
  | 'ai_handled'
  | 'human_handled'
  | 'handoff'
  | 'leads';

interface ConversationListPanelProps {
  conversations: Conversation[];
  selectedConvId: string | null;
  onSelectConversation: (id: string) => void;
  activeView: InboxView;
  onChangeView: (view: InboxView) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  counts: Record<string, number>;
  statusFilter: string;
  onStatusFilterChange: (s: string) => void;
  priorityFilter: string;
  onPriorityFilterChange: (p: string) => void;
  agentFilter: string;
  onAgentFilterChange: (a: string) => void;
  tagFilter: string;
  onTagFilterChange: (t: string) => void;
  teamMembers: Array<{ user: UserType; role: string }>;
  onResetFilters: () => void;
  loading?: boolean;
}

export const ConversationListPanel: React.FC<ConversationListPanelProps> = ({
  conversations,
  selectedConvId,
  onSelectConversation,
  activeView,
  onChangeView,
  searchQuery,
  onSearchChange,
  counts,
  statusFilter,
  onStatusFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  agentFilter,
  onAgentFilterChange,
  tagFilter,
  onTagFilterChange,
  teamMembers,
  onResetFilters,
  loading = false,
}) => {
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);

  const views: Array<{ id: InboxView; label: string; icon: React.ReactNode }> = [
    { id: 'all', label: 'All', icon: <Inbox className="w-3.5 h-3.5" /> },
    { id: 'open', label: 'Open', icon: <Clock className="w-3.5 h-3.5 text-emerald-500" /> },
    { id: 'unassigned', label: 'Unassigned', icon: <User className="w-3.5 h-3.5 text-amber-500" /> },
    { id: 'assigned_to_me', label: 'Assigned to Me', icon: <UserCheck className="w-3.5 h-3.5 text-blue-500" /> },
    { id: 'pending', label: 'Pending', icon: <Clock className="w-3.5 h-3.5 text-purple-500" /> },
    { id: 'resolved', label: 'Resolved', icon: <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" /> },
    { id: 'ai_handled', label: 'AI Handled', icon: <Bot className="w-3.5 h-3.5 text-orange-500" /> },
    { id: 'human_handled', label: 'Human Handled', icon: <User className="w-3.5 h-3.5 text-indigo-500" /> },
    { id: 'handoff', label: 'Handoff', icon: <ShieldAlert className="w-3.5 h-3.5 text-red-500" /> },
    { id: 'leads', label: 'Leads', icon: <Flame className="w-3.5 h-3.5 text-amber-600" /> },
  ];

  const hasActiveCustomFilters =
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    agentFilter !== 'all' ||
    tagFilter !== 'all';

  const formatTimeAgo = (iso?: string) => {
    if (!iso) return '';
    const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    return `${Math.floor(diff / 86400)}d`;
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80 w-full select-none">
      {/* Top Header & Search Bar */}
      <div className="p-3.5 border-b border-slate-100 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Inbox className="w-4 h-4 text-orange-500" />
              Inbox
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
              {counts.open || 0} Open
            </span>
          </div>

          <button
            onClick={() => setShowFilterDrawer(!showFilterDrawer)}
            className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              hasActiveCustomFilters || showFilterDrawer
                ? 'bg-orange-50 text-orange-700 border border-orange-200'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200/60'
            }`}
            title="Toggle Filter Options"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Filters</span>
            {hasActiveCustomFilters && (
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
            )}
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search visitor, email, message..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Drawer / Accordion */}
      {showFilterDrawer && (
        <div className="p-3.5 bg-slate-50/80 border-b border-slate-200/80 space-y-2.5 animate-in slide-in-from-top-2 duration-150 shrink-0">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span>Filter Criteria</span>
            {hasActiveCustomFilters && (
              <button
                onClick={onResetFilters}
                className="text-xs font-semibold text-orange-600 hover:text-orange-700 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-orange-500"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="pending">Pending</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Priority</label>
              <select
                value={priorityFilter}
                onChange={(e) => onPriorityFilterChange(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-orange-500"
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="normal">Normal</option>
              </select>
            </div>

            {/* Agent */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Assigned Agent</label>
              <select
                value={agentFilter}
                onChange={(e) => onAgentFilterChange(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-orange-500"
              >
                <option value="all">All Agents</option>
                <option value="unassigned">Unassigned</option>
                {teamMembers.map((m) => (
                  <option key={m.user.id} value={m.user.id}>
                    {m.user.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Tag Filter */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Tag</label>
              <input
                type="text"
                placeholder="Filter by tag..."
                value={tagFilter === 'all' ? '' : tagFilter}
                onChange={(e) => onTagFilterChange(e.target.value.trim() || 'all')}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Horizontal Views Nav */}
      <div className="px-3 pt-2 pb-1.5 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0 bg-white">
        {views.map((v) => {
          const count = counts[v.id] || 0;
          const isActive = activeView === v.id;
          return (
            <button
              key={v.id}
              onClick={() => onChangeView(v.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-orange-50 text-orange-700 border border-orange-200 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
              }`}
            >
              {v.icon}
              <span>{v.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  isActive ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Conversations List Body */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        {loading ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading conversations...
          </div>
        ) : conversations.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs space-y-2">
            <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="font-semibold text-slate-600">No conversations found</div>
            <p className="text-slate-400 text-[11px] max-w-xs mx-auto">
              {searchQuery
                ? `No messages matched "${searchQuery}". Try a different keyword.`
                : hasActiveCustomFilters
                ? 'No conversations match the selected filter criteria.'
                : 'When visitors send chat messages on your websites, they will appear here.'}
            </p>
            {hasActiveCustomFilters && (
              <button
                onClick={onResetFilters}
                className="mt-2 text-xs font-semibold text-orange-600 hover:underline"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          conversations.map((conv) => {
            const isSelected = selectedConvId === conv.id;
            const visitor = conv.visitor;
            const isOnline = visitor?.status === 'online';
            const unreadCount = conv.unreadCountByAgent || 0;

            return (
              <div
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={`p-3.5 transition-all cursor-pointer border-l-4 flex flex-col gap-1.5 ${
                  isSelected
                    ? 'bg-orange-50/40 border-l-orange-500 shadow-xs'
                    : unreadCount > 0
                    ? 'bg-white border-l-orange-300 hover:bg-slate-50'
                    : 'bg-white border-l-transparent hover:bg-slate-50/80'
                }`}
              >
                {/* Header row: Visitor name, online status, time */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="relative shrink-0">
                      <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-[11px] text-slate-700">
                        {(visitor?.name || 'V').slice(0, 2).toUpperCase()}
                      </div>
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                          isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                        title={isOnline ? 'Visitor is online' : 'Visitor is offline'}
                      />
                    </div>
                    <div className="truncate">
                      <span
                        className={`text-xs truncate block ${
                          unreadCount > 0 ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'
                        }`}
                      >
                        {visitor?.name || `Visitor #${conv.visitorId?.slice(-4)}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] text-slate-400 font-medium">
                      {formatTimeAgo(conv.lastMessageAt)}
                    </span>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-orange-600 text-white font-extrabold text-[10px]">
                        {unreadCount}
                      </span>
                    )}
                  </div>
                </div>

                {/* Last message snippet preview */}
                <p className="text-xs text-slate-500 line-clamp-1 leading-relaxed">
                  {conv.lastMessageText || conv.summary || 'Conversation initiated'}
                </p>

                {/* Footer metadata chips */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[10px]">
                  {/* Status chip */}
                  <span
                    className={`px-1.5 py-0.5 rounded font-semibold ${
                      conv.status === 'open'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : conv.status === 'pending'
                        ? 'bg-purple-50 text-purple-700 border border-purple-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {conv.status.toUpperCase()}
                  </span>

                  {/* Priority pill if high or urgent */}
                  {conv.priority === 'urgent' && (
                    <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-bold">
                      URGENT
                    </span>
                  )}
                  {conv.priority === 'high' && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                      HIGH
                    </span>
                  )}

                  {/* AI / Human / Handoff */}
                  {conv.handoffRequired ? (
                    <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold flex items-center gap-0.5">
                      <ShieldAlert className="w-2.5 h-2.5" />
                      HANDOFF
                    </span>
                  ) : conv.assignedAgentId ? (
                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-medium flex items-center gap-0.5">
                      <User className="w-2.5 h-2.5" />
                      {conv.assignedAgent?.name || 'Assigned'}
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 font-medium flex items-center gap-0.5">
                      <Bot className="w-2.5 h-2.5 text-orange-500" />
                      AI
                    </span>
                  )}

                  {/* Lead indicator */}
                  {(conv.leadScore && conv.leadScore > 0) || conv.leadStatus ? (
                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold flex items-center gap-0.5">
                      <Flame className="w-2.5 h-2.5 text-amber-600" />
                      {conv.leadScore ? `${conv.leadScore}pts` : 'Lead'}
                    </span>
                  ) : null}

                  {/* Website identifier */}
                  {conv.website?.name && (
                    <span className="text-slate-400 truncate max-w-[100px] ml-auto">
                      {conv.website.name}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
