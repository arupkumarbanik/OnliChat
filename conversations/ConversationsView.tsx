import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Inbox,
  ArrowLeft,
  Wifi,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import {
  Conversation,
  Message,
  Visitor,
  Website,
  CannedResponse,
  User as UserType,
} from '../../types';
import { api } from '../../services/api';
import { socketService } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { ConversationListPanel, InboxView } from './ConversationListPanel';
import { ChatWorkspacePanel } from './ChatWorkspacePanel';
import { VisitorContextPanel } from './VisitorContextPanel';

interface ConversationsViewProps {
  initialConversationId?: string;
  onNavigateToLeads?: () => void;
  onOpenSimulator?: () => void;
}

export const ConversationsView: React.FC<ConversationsViewProps> = ({
  initialConversationId,
  onNavigateToLeads,
  onOpenSimulator,
}) => {
  const { user, workspace } = useAuth();

  // Core Data
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(initialConversationId || null);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [visitorInfo, setVisitorInfo] = useState<Visitor | null>(null);
  const [cannedResponses, setCannedResponses] = useState<CannedResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<Array<{ user: UserType; role: string }>>([]);
  const [counts, setCounts] = useState<Record<string, number>>({
    all: 0,
    open: 0,
    unassigned: 0,
    assigned_to_me: 0,
    pending: 0,
    resolved: 0,
    ai_handled: 0,
    human_handled: 0,
    handoff: 0,
    leads: 0,
  });

  // Filters State
  const [activeView, setActiveView] = useState<InboxView>('open');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [agentFilter, setAgentFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');

  // Real-time State
  const [isVisitorTyping, setIsVisitorTyping] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'reconnecting' | 'offline'>('connected');

  // Mobile View Navigation Mode
  const [mobileView, setMobileView] = useState<'list' | 'chat' | 'context'>('list');

  // Load conversation list and counts
  const loadConversations = useCallback(async () => {
    try {
      setLoadingList(true);
      const [convRes, countsRes] = await Promise.all([
        api.getConversations({
          view: activeView,
          status: statusFilter,
          priority: priorityFilter,
          agentId: agentFilter,
          tag: tagFilter,
          search: searchQuery,
        }),
        api.getInboxCounts(),
      ]);

      const convList = convRes?.conversations || [];
      setConversations(convList);
      if (countsRes?.counts) {
        setCounts(countsRes.counts);
      }

      // Auto-select first conversation if none is selected on desktop
      if (!selectedConvId && convList.length > 0) {
        setSelectedConvId(convList[0].id);
      }
    } catch (e) {
      console.warn('Failed to load conversations:', e);
      setConversations([]);
    } finally {
      setLoadingList(false);
    }
  }, [activeView, statusFilter, priorityFilter, agentFilter, tagFilter, searchQuery]);

  // Load details of selected conversation
  const loadConversationDetails = useCallback(async (convId: string) => {
    try {
      setLoadingDetails(true);
      const data = await api.getConversation(convId);
      if (data) {
        setActiveConversation(data.conversation || null);
        setMessages(data.messages || []);
        setVisitorInfo(data.visitor || data.conversation?.visitor || null);

        // Clear unread count in local list
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, unreadCountByAgent: 0 } : c))
        );
      }
    } catch (e) {
      console.error('Failed to load conversation details:', e);
    } finally {
      setLoadingDetails(false);
    }
  }, []);

  // Initial & Filter change loading
  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    api.getCannedResponses().then((res) => setCannedResponses(res?.cannedResponses || [])).catch(() => setCannedResponses([]));
    api.getTeam().then((res) => setTeamMembers(res?.members || [])).catch(() => setTeamMembers([]));
  }, []);

  useEffect(() => {
    if (initialConversationId) {
      setSelectedConvId(initialConversationId);
      setMobileView('chat');
    }
  }, [initialConversationId]);

  useEffect(() => {
    if (selectedConvId) {
      loadConversationDetails(selectedConvId);
      socketService.emit('conversation:view', { conversationId: selectedConvId });
    } else {
      socketService.emit('conversation:view', { conversationId: null });
    }
    return () => {
      socketService.emit('conversation:view', { conversationId: null });
    };
  }, [selectedConvId, loadConversationDetails]);

  // Real-Time Socket.IO Synchronization
  useEffect(() => {
    const unsubMsg = socketService.on('message:new', (data: any) => {
      const newMsg: Message = data.message;
      const updatedConv: Conversation = data.conversation;

      if (selectedConvId && newMsg.conversationId === selectedConvId) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });
      }

      setConversations((prev) => {
        const existingIdx = prev.findIndex((c) => c.id === updatedConv.id);
        if (existingIdx !== -1) {
          const clone = [...prev];
          clone[existingIdx] = updatedConv;
          return clone.sort(
            (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
          );
        } else {
          return [updatedConv, ...prev];
        }
      });
    });

    const unsubTyping = socketService.on('typing:visitor', (data: any) => {
      if (data.conversationId === selectedConvId) {
        setIsVisitorTyping(Boolean(data.isTyping));
      }
    });

    const unsubConvCreated = socketService.on('conversation:created', (data: any) => {
      const newConv: Conversation = data;
      setConversations((prev) => {
        if (prev.some((c) => c.id === newConv.id)) return prev;
        return [newConv, ...prev];
      });
      setCounts((prev) => ({
        ...prev,
        open: prev.open + 1,
      }));
    });

    const unsubConvUpdate = socketService.on('conversation:updated', (data: any) => {
      const updatedConv: Conversation = data;
      if (selectedConvId && updatedConv.id === selectedConvId) {
        setActiveConversation(updatedConv);
      }
      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.id === updatedConv.id);
        if (idx !== -1) {
          const updated = [...prev];
          updated[idx] = updatedConv;
          return updated;
        }
        return [updatedConv, ...prev];
      });
    });

    const unsubVisitorUpdate = socketService.on('visitor:updated', (data: any) => {
      const updatedVisitor: Visitor = data;
      if (visitorInfo && visitorInfo.id === updatedVisitor.id) {
        setVisitorInfo(updatedVisitor);
      }
    });

    // Phase 11B: Real-time agent presence updates in Conversations View
    const unsubAgentPresence = socketService.on('agent:presence', (data: any) => {
      if (data?.userId && data?.status) {
        setTeamMembers((prev) =>
          prev.map((m) =>
            m.user.id === data.userId ? { ...m, user: { ...m.user, status: data.status } } : m
          )
        );
      }
    });

    const unsubAgentPresenceSync = socketService.on('agent:presence_sync', (data: any) => {
      if (data?.agents) {
        setTeamMembers((prev) =>
          prev.map((m) => {
            const status = data.agents[m.user.id];
            return status ? { ...m, user: { ...m.user, status } } : m;
          })
        );
      }
    });

    // Phase 11C: Real-time CSAT feedback updates
    const unsubCsat = socketService.on('csat:received', (payload: any) => {
      const feedback = payload.data?.feedback || payload.feedback;
      const convId = payload.data?.conversationId || payload.conversationId;
      if (convId && feedback) {
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, csatFeedback: feedback } : c))
        );
        setActiveConversation((prev) =>
          prev && prev.id === convId ? { ...prev, csatFeedback: feedback } : prev
        );
      }
    });

    return () => {
      unsubMsg();
      unsubTyping();
      unsubConvCreated();
      unsubConvUpdate();
      unsubVisitorUpdate();
      unsubAgentPresence();
      unsubAgentPresenceSync();
      unsubCsat();
    };
  }, [selectedConvId, visitorInfo]);

  // Actions Handlers
  const handleSelectConversation = (id: string) => {
    setSelectedConvId(id);
    setMobileView('chat');
  };

  const handleSendMessage = async (text: string, isInternalNote: boolean) => {
    if (!selectedConvId) return;
    const res = await api.sendMessage(selectedConvId, text, isInternalNote);
    setMessages((prev) => {
      if (prev.some((m) => m.id === res.message.id)) return prev;
      return [...prev, res.message];
    });
    setActiveConversation(res.conversation);
  };

  const handleStatusChange = async (status: 'open' | 'pending' | 'closed') => {
    if (!selectedConvId) return;
    const res = await api.updateConversation(selectedConvId, { status });
    setActiveConversation(res.conversation);
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedConvId ? res.conversation : c))
    );
    loadConversations();
  };

  const handlePriorityChange = async (priority: 'normal' | 'high' | 'urgent') => {
    if (!selectedConvId) return;
    const res = await api.updateConversation(selectedConvId, { priority });
    setActiveConversation(res.conversation);
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedConvId ? res.conversation : c))
    );
  };

  const handleAssignAgent = async (agentId: string) => {
    if (!selectedConvId) return;
    const res = await api.updateConversation(selectedConvId, {
      assignedAgentId: agentId === 'unassigned' ? null : agentId,
    });
    setActiveConversation(res.conversation);
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedConvId ? res.conversation : c))
    );
  };

  const handleTakeover = async () => {
    if (!selectedConvId || !user) return;
    const res = await api.updateConversation(selectedConvId, {
      assignedAgentId: user.id,
      handoffRequired: true,
      priority: 'high',
    });
    if (res?.conversation) {
      setActiveConversation(res.conversation);
      setConversations((prev) =>
        prev.map((c) => (c.id === res.conversation.id ? res.conversation : c))
      );
    }
  };

  const handleResolveHandoff = async () => {
    if (!selectedConvId) return;
    const res = await api.updateConversation(selectedConvId, {
      handoffRequired: false,
    });
    if (res?.conversation) {
      setActiveConversation(res.conversation);
      setConversations((prev) =>
        prev.map((c) => (c.id === res.conversation.id ? res.conversation : c))
      );
    }
  };

  const handleUpdateTags = async (tags: string[]) => {
    if (!selectedConvId) return;
    const res = await api.updateConversation(selectedConvId, { tags });
    if (res?.conversation) {
      setActiveConversation(res.conversation);
      setConversations((prev) =>
        prev.map((c) => (c.id === res.conversation.id ? res.conversation : c))
      );
    }
  };

  const handleResetFilters = () => {
    setActiveView('open');
    setSearchQuery('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setAgentFilter('all');
    setTagFilter('all');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-white overflow-hidden">
      {/* Mobile Top Navigation Bar (Shown on small screens when viewing chat/context) */}
      {mobileView !== 'list' && (
        <div className="md:hidden flex items-center justify-between px-4 py-2.5 bg-white border-b border-slate-200 shrink-0">
          <button
            onClick={() => setMobileView(mobileView === 'context' ? 'chat' : 'list')}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-orange-600"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{mobileView === 'context' ? 'Back to Chat' : 'Back to Inbox'}</span>
          </button>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Connected</span>
          </div>
        </div>
      )}

      {/* 3-Panel Responsive Layout Container */}
      <div className="flex-1 flex overflow-hidden min-w-0">
        {/* Left Column: Conversation List (Desktop: w-80/w-96, Mobile: full width if active) */}
        <div
          className={`${
            mobileView === 'list' ? 'flex' : 'hidden'
          } md:flex w-full md:w-80 lg:w-96 shrink-0 h-full overflow-hidden`}
        >
          <ConversationListPanel
            conversations={conversations}
            selectedConvId={selectedConvId}
            onSelectConversation={handleSelectConversation}
            activeView={activeView}
            onChangeView={setActiveView}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            counts={counts}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            priorityFilter={priorityFilter}
            onPriorityFilterChange={setPriorityFilter}
            agentFilter={agentFilter}
            onAgentFilterChange={setAgentFilter}
            tagFilter={tagFilter}
            onTagFilterChange={setTagFilter}
            teamMembers={teamMembers}
            onResetFilters={handleResetFilters}
            loading={loadingList}
          />
        </div>

        {/* Center Column: Chat Workspace */}
        <div
          className={`${
            mobileView === 'chat' ? 'flex' : 'hidden'
          } md:flex flex-1 h-full overflow-hidden min-w-0`}
        >
          <ChatWorkspacePanel
            conversation={activeConversation}
            messages={messages}
            currentUser={user}
            teamMembers={teamMembers}
            cannedResponses={cannedResponses}
            isVisitorTyping={isVisitorTyping}
            onSendMessage={handleSendMessage}
            onStatusChange={handleStatusChange}
            onPriorityChange={handlePriorityChange}
            onAssignAgent={handleAssignAgent}
            onTakeover={handleTakeover}
            onResolveHandoff={handleResolveHandoff}
            onToggleVisitorPanel={() => setMobileView(mobileView === 'context' ? 'chat' : 'context')}
            showVisitorPanel={mobileView === 'context'}
          />
        </div>

        {/* Right Column: Visitor Context Panel */}
        <div
          className={`${
            mobileView === 'context' ? 'flex fixed inset-0 z-40 bg-white' : 'hidden'
          } xl:flex shrink-0 h-full overflow-hidden`}
        >
          <VisitorContextPanel
            conversation={activeConversation}
            visitor={visitorInfo}
            onUpdateTags={handleUpdateTags}
            onCloseMobile={() => setMobileView('chat')}
          />
        </div>
      </div>
    </div>
  );
};
