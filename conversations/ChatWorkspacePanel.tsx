import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Lock,
  MessageSquare,
  Sparkles,
  Paperclip,
  Smile,
  ChevronDown,
  User,
  Clock,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Bot,
  UserCheck,
  Check,
  X,
  Layers,
  ArrowRight,
  Info,
  Loader2,
  RefreshCw,
  Sliders,
  Users,
  AtSign,
} from 'lucide-react';
import { Conversation, Message, User as UserType, CannedResponse } from '../../types';
import { api } from '../../services/api';
import { socketService } from '../../services/socket';
import { AICopilotPanel } from './AICopilotPanel';

interface ChatWorkspacePanelProps {
  conversation: Conversation | null;
  messages: Message[];
  currentUser: UserType | null;
  teamMembers: Array<{ user: UserType; role: string }>;
  cannedResponses: CannedResponse[];
  isVisitorTyping: boolean;
  onSendMessage: (text: string, isInternalNote: boolean) => Promise<void>;
  onStatusChange: (status: 'open' | 'pending' | 'closed') => Promise<void>;
  onPriorityChange: (priority: 'normal' | 'high' | 'urgent') => Promise<void>;
  onAssignAgent: (agentId: string) => Promise<void>;
  onTakeover: () => Promise<void>;
  onResolveHandoff: () => Promise<void>;
  onToggleVisitorPanel?: () => void;
  showVisitorPanel?: boolean;
}

export const ChatWorkspacePanel: React.FC<ChatWorkspacePanelProps> = ({
  conversation,
  messages,
  currentUser,
  teamMembers,
  cannedResponses,
  isVisitorTyping,
  onSendMessage,
  onStatusChange,
  onPriorityChange,
  onAssignAgent,
  onTakeover,
  onResolveHandoff,
  onToggleVisitorPanel,
  showVisitorPanel,
}) => {
  const [inputText, setInputText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showCannedMenu, setShowCannedMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // AI Suggestion State
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);
  const [suggestedReply, setSuggestedReply] = useState<{ text: string; citations: string[] } | null>(null);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);

  // Phase 11B: Collision Protection State
  const [activeViewers, setActiveViewers] = useState<Array<{ userId: string; name: string; avatar?: string }>>([]);
  const [otherAgentTyping, setOtherAgentTyping] = useState<{ agentId: string; agentName: string } | null>(null);

  // Phase 11B: Agent Mentions State
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionPosition, setMentionPosition] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Phase 10H & 11B: Human Agent Typing Presence & Collision
  const isAgentTypingRef = useRef(false);
  const typingDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const typingHardTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Phase 11B: Socket listeners for collision protection & agent typing
  useEffect(() => {
    const unsubViewers = socketService.on('conversation:viewers', (data: any) => {
      if (data?.conversationId === conversation?.id && Array.isArray(data.viewers)) {
        const others = data.viewers.filter((v: any) => v.userId !== currentUser?.id);
        setActiveViewers(others);
      }
    });

    const unsubAgentTyping = socketService.on('agent:typing_workspace', (data: any) => {
      if (data?.conversationId === conversation?.id && data.agentId !== currentUser?.id) {
        if (data.isTyping) {
          setOtherAgentTyping({ agentId: data.agentId, agentName: data.agentName });
        } else {
          setOtherAgentTyping(null);
        }
      }
    });

    return () => {
      unsubViewers();
      unsubAgentTyping();
    };
  }, [conversation?.id, currentUser?.id]);

  const stopAgentTyping = (convId?: string) => {
    const id = convId || conversation?.id;
    if (isAgentTypingRef.current && id) {
      isAgentTypingRef.current = false;
      socketService.sendTypingStop(id);
    }
    if (typingDebounceRef.current) {
      clearTimeout(typingDebounceRef.current);
      typingDebounceRef.current = null;
    }
    if (typingHardTimeoutRef.current) {
      clearTimeout(typingHardTimeoutRef.current);
      typingHardTimeoutRef.current = null;
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const cursor = e.target.selectionStart;
    setInputText(val);

    // Phase 11B: Check for @ mentions in internal note mode
    if (isInternalNote) {
      const textBeforeCursor = val.slice(0, cursor);
      const lastAt = textBeforeCursor.lastIndexOf('@');
      if (lastAt !== -1 && !textBeforeCursor.slice(lastAt).includes(' ')) {
        const q = textBeforeCursor.slice(lastAt + 1);
        setMentionQuery(q);
        setMentionPosition(lastAt);
      } else {
        setMentionQuery(null);
        setMentionPosition(null);
      }
    } else {
      setMentionQuery(null);
      setMentionPosition(null);
    }

    // Only broadcast typing for public visitor-facing messages, not team internal notes
    if (!isInternalNote && conversation?.id && val.trim().length > 0) {
      if (!isAgentTypingRef.current) {
        isAgentTypingRef.current = true;
        socketService.sendTypingStart(conversation.id, currentUser?.name || 'Support Agent');

        // Hard timeout fallback: stop automatically after 6 seconds
        if (typingHardTimeoutRef.current) clearTimeout(typingHardTimeoutRef.current);
        typingHardTimeoutRef.current = setTimeout(() => {
          stopAgentTyping(conversation.id);
        }, 6000);
      }

      // Debounce: stop after 1.5 seconds of typing inactivity
      if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
      typingDebounceRef.current = setTimeout(() => {
        stopAgentTyping(conversation.id);
      }, 1500);
    } else if (val.trim().length === 0) {
      stopAgentTyping(conversation?.id);
    }
  };

  const handleSelectMention = (memberName: string) => {
    if (mentionPosition === null) return;
    const before = inputText.slice(0, mentionPosition);
    const after = inputText.slice(textareaRef.current?.selectionStart || mentionPosition);
    const newText = `${before}@${memberName} ${after}`;
    setInputText(newText);
    setMentionQuery(null);
    setMentionPosition(null);
    textareaRef.current?.focus();
  };

  // Auto-scroll on new messages or typing
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isVisitorTyping]);

  // Clear draft suggestion & typing state when conversation changes
  useEffect(() => {
    stopAgentTyping();
    setSuggestedReply(null);
    setSuggestionError(null);
    setInputText('');
    setIsInternalNote(false);
    setActiveViewers([]);
    setOtherAgentTyping(null);
    setMentionQuery(null);
    setMentionPosition(null);
    return () => {
      stopAgentTyping();
    };
  }, [conversation?.id]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isSending || !conversation) return;

    // Explicitly stop typing when message is submitted
    stopAgentTyping(conversation.id);

    const text = inputText.trim();
    setInputText('');
    setIsSending(true);

    try {
      await onSendMessage(text, isInternalNote);
      setSuggestedReply(null);
    } catch (err) {
      console.error('Failed to send message:', err);
      // Restore text if failed
      setInputText(text);
    } finally {
      setIsSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleRequestAISuggestion = async () => {
    if (!conversation) return;
    try {
      setLoadingSuggestion(true);
      setSuggestionError(null);
      const res = await api.getSuggestedReply(conversation.id);
      setSuggestedReply({
        text: res.suggestion,
        citations: res.citations || [],
      });
    } catch (err: any) {
      console.error('Failed to get AI suggested reply:', err);
      setSuggestionError(err.message || 'Failed to generate suggested reply');
    } finally {
      setLoadingSuggestion(false);
    }
  };

  const handleApplySuggestion = (text: string) => {
    setInputText(text);
    setIsInternalNote(false);
    setSuggestedReply(null);
    textareaRef.current?.focus();
  };

  const handleInsertCanned = (canned: CannedResponse) => {
    setInputText((prev) => (prev ? `${prev} ${canned.content}` : canned.content));
    setShowCannedMenu(false);
    textareaRef.current?.focus();
  };

  const handleInsertEmoji = (emoji: string) => {
    setInputText((prev) => prev + emoji);
    setShowEmojiPicker(false);
    textareaRef.current?.focus();
  };

  const quickEmojis = ['👋', '👍', '😊', '🙏', '🎉', '💡', '✅', '🚀', '❤️', '🔥'];

  if (!conversation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#FAF9F6] p-8 text-center text-slate-400">
        <MessageSquare className="w-12 h-12 text-slate-300 mb-3" />
        <h3 className="text-base font-bold text-slate-700">No conversation selected</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-sm">
          Select a customer chat from the inbox list on the left to start viewing messages and assisting visitors.
        </p>
      </div>
    );
  }

  const visitor = conversation.visitor;
  const isOnline = visitor?.status === 'online';

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF9F6] overflow-hidden min-w-0">
      {/* Top Header Bar */}
      <div className="p-3 bg-white border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5 shrink-0 shadow-xs min-h-[58px]">
        <div className="flex items-center gap-3 min-w-0 max-w-full">
          <div className="relative shrink-0">
            <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-xs text-slate-700">
              {(visitor?.name || 'V').slice(0, 2).toUpperCase()}
            </div>
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                isOnline ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                {visitor?.name || `Visitor #${conversation.visitorId?.slice(-4)}`}
              </h3>
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 shrink-0">
                • {isOnline ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 truncate flex items-center gap-2">
              <span>{conversation.website?.name || 'Live Support'}</span>
              {visitor?.currentPage && (
                <>
                  <span>•</span>
                  <span className="truncate max-w-[200px]" title={visitor.currentPage}>
                    {visitor.pageTitle || visitor.currentPage}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Action Controls - Responsively wraps at narrow desktop widths, preventing clipping */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Status Dropdown */}
          <select
            id="select-conversation-status"
            value={conversation.status}
            onChange={(e) => onStatusChange(e.target.value as any)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border focus:outline-none transition-colors cursor-pointer ${
              conversation.status === 'open'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : conversation.status === 'pending'
                ? 'bg-purple-50 text-purple-700 border-purple-200'
                : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <option value="open">Open</option>
            <option value="pending">Pending</option>
            <option value="closed">Resolved</option>
          </select>

          {/* Priority Dropdown */}
          <select
            id="select-conversation-priority"
            value={conversation.priority || 'normal'}
            onChange={(e) => onPriorityChange(e.target.value as any)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border focus:outline-none transition-colors cursor-pointer ${
              conversation.priority === 'urgent'
                ? 'bg-red-50 text-red-700 border-red-200'
                : conversation.priority === 'high'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            <option value="normal">Normal Priority</option>
            <option value="high">High Priority</option>
            <option value="urgent">Urgent Priority</option>
          </select>

          {/* Assignee Dropdown with Presence Dots */}
          <select
            id="select-conversation-assignee"
            value={conversation.assignedAgentId || 'unassigned'}
            onChange={(e) => onAssignAgent(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-orange-500 max-w-[155px] truncate cursor-pointer"
          >
            <option value="unassigned">Unassigned</option>
            {teamMembers.map((m) => {
              const statusSymbol = m.user.status === 'online' ? '●' : m.user.status === 'away' ? '▲' : '○';
              const statusTag = m.user.status ? `[${m.user.status}]` : '';
              return (
                <option key={m.user.id} value={m.user.id}>
                  {statusSymbol} {m.user.name} {m.user.id === currentUser?.id ? '(You)' : statusTag}
                </option>
              );
            })}
          </select>

          {/* Handoff / Takeover action */}
          {conversation.handoffRequired ? (
            <button
              id="btn-resolve-handoff"
              onClick={onResolveHandoff}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="Resolve human handoff requirement"
            >
              <Check className="w-3.5 h-3.5" />
              Resolve Handoff
            </button>
          ) : (
            <button
              id="btn-takeover-conversation"
              onClick={onTakeover}
              className="px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="Take over conversation and assign to self"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Takeover
            </button>
          )}

          {/* Mobile Context Panel Toggle */}
          {onToggleVisitorPanel && (
            <button
              onClick={onToggleVisitorPanel}
              className={`p-2 rounded-xl text-xs font-semibold border transition-colors xl:hidden cursor-pointer ${
                showVisitorPanel
                  ? 'bg-orange-50 text-orange-700 border-orange-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              title="Toggle Visitor Info"
            >
              <Info className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Phase 11B: Collision Protection - Active Viewers Banner */}
      {activeViewers.length > 0 && (
        <div className="px-4 py-2 bg-amber-50/95 border-b border-amber-200/90 flex items-center justify-between text-xs text-amber-900 shrink-0 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="truncate">
              <strong className="font-semibold text-amber-950">
                {activeViewers.map((v) => v.name).join(', ')}
              </strong>{' '}
              {activeViewers.length === 1 ? 'is' : 'are'} also viewing this conversation
            </span>
          </div>
          <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300 shrink-0">
            Collision Protection
          </span>
        </div>
      )}

      {/* Phase 11B: Collision Protection - Agent Typing Warning */}
      {otherAgentTyping && (
        <div className="px-4 py-1.5 bg-orange-50/95 border-b border-orange-200/90 flex items-center gap-2 text-xs text-orange-900 shrink-0 animate-in fade-in duration-200">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
          </span>
          <span className="font-medium truncate">
            <strong className="font-semibold">{otherAgentTyping.agentName}</strong> is typing a reply...
          </span>
        </div>
      )}

      {/* Messages Thread Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {messages.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            No messages in this conversation yet. Send a greeting to get started!
          </div>
        ) : (
          messages.map((msg) => {
            const isVisitor = msg.senderType === 'visitor';
            const isAi = msg.senderType === 'ai' || msg.senderType === 'bot';
            const isInternal = Boolean(msg.isInternalNote);
            const isAgent = msg.senderType === 'agent' && !isInternal;

            // Internal Note Card
            if (isInternal) {
              return (
                <div key={msg.id} className="max-w-xl mx-auto my-2">
                  <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/90 text-xs text-amber-900 shadow-xs space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-amber-800 border-b border-amber-200/60 pb-1">
                      <div className="flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                        <span>INTERNAL NOTE • Visible to Workspace Staff Only</span>
                      </div>
                      <span className="font-normal text-amber-700">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="leading-relaxed whitespace-pre-wrap font-sans text-slate-800">
                      {msg.text}
                    </p>
                    <div className="text-[10px] text-amber-700 flex items-center justify-between pt-0.5">
                      <span>Posted by {msg.senderName || 'Staff'}</span>
                      <span className="font-medium text-amber-600">Never sent to visitor</span>
                    </div>
                  </div>
                </div>
              );
            }

            // AI Message Bubble
            if (isAi) {
              return (
                <div key={msg.id} className="flex items-start gap-2.5 max-w-2xl">
                  <div className="w-7 h-7 rounded-full bg-orange-100 text-orange-600 border border-orange-200 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-800">
                        {msg.senderName || 'OmniChat AI'}
                      </span>
                      <span className="px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-orange-50 text-orange-700 border border-orange-200">
                        AI GROUNDED
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl rounded-tl-sm bg-white border border-slate-200/90 text-xs text-slate-800 shadow-xs leading-relaxed whitespace-pre-wrap select-text">
                      {msg.text}
                    </div>
                  </div>
                </div>
              );
            }

            // Visitor Message Bubble (Left)
            if (isVisitor) {
              const attachUrl = msg.attachment?.dataUrl || msg.attachment?.url;
              const isImg = Boolean(
                attachUrl && (
                  msg.attachment?.type?.startsWith('image/') ||
                  attachUrl.startsWith('data:image/') ||
                  /\.(png|jpe?g|webp|gif)($|\?)/i.test(attachUrl)
                )
              );

              return (
                <div key={msg.id} className="flex items-start gap-2.5 max-w-2xl">
                  <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 border border-slate-300 flex items-center justify-center shrink-0 mt-0.5 font-bold text-[10px]">
                    {(visitor?.name || 'V').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-800">
                        {visitor?.name || 'Visitor'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl rounded-tl-sm bg-slate-100 border border-slate-200 text-xs text-slate-800 shadow-xs leading-relaxed whitespace-pre-wrap select-text">
                      {msg.attachment && (
                        <div className="mb-2">
                          {isImg ? (
                            <img
                              src={attachUrl}
                              alt={msg.attachment.name || 'Visitor attachment'}
                              className="max-w-xs max-h-56 rounded-xl object-contain border border-slate-300/80 cursor-pointer hover:opacity-95 transition-opacity"
                              onClick={() => setLightboxImage(attachUrl)}
                            />
                          ) : (
                            <a
                              href={attachUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
                            >
                              <Paperclip className="w-4 h-4 text-orange-500" />
                              <span className="font-semibold text-slate-700 underline truncate">{msg.attachment.name || 'Attachment'}</span>
                            </a>
                          )}
                        </div>
                      )}
                      {msg.text && <div>{msg.text}</div>}
                    </div>
                  </div>
                </div>
              );
            }

            // Agent Message Bubble (Right)
            const agentAttachUrl = msg.attachment?.dataUrl || msg.attachment?.url;
            const isAgentImg = Boolean(
              agentAttachUrl && (
                msg.attachment?.type?.startsWith('image/') ||
                agentAttachUrl.startsWith('data:image/') ||
                /\.(png|jpe?g|webp|gif)($|\?)/i.test(agentAttachUrl)
              )
            );

            return (
              <div key={msg.id} className="flex flex-col items-end max-w-2xl ml-auto space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="text-[11px] font-bold text-slate-800">
                    {msg.senderName || currentUser?.name || 'Agent'}
                  </span>
                  {/* Agent profile photo */}
                  {msg.senderAvatar ? (
                    <img
                      src={msg.senderAvatar}
                      alt={msg.senderName || 'Agent'}
                      className="w-5 h-5 rounded-full object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-orange-100 text-orange-600 text-[10px] font-bold flex items-center justify-center">
                      {(msg.senderName || currentUser?.name || 'A').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="p-3.5 rounded-2xl rounded-tr-sm bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 text-white text-xs shadow-xs leading-relaxed whitespace-pre-wrap select-text">
                  {msg.attachment && (
                    <div className="mb-2">
                      {isAgentImg ? (
                        <img
                          src={agentAttachUrl}
                          alt={msg.attachment.name || 'Attachment'}
                          className="max-w-xs max-h-56 rounded-xl object-contain border border-white/20 cursor-pointer hover:opacity-95 transition-opacity"
                          onClick={() => setLightboxImage(agentAttachUrl)}
                        />
                      ) : (
                        <a
                          href={agentAttachUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 p-2 bg-white/10 rounded-xl border border-white/20 hover:bg-white/20 transition-colors text-white"
                        >
                          <Paperclip className="w-4 h-4 text-white" />
                          <span className="font-semibold underline truncate">{msg.attachment.name || 'Attachment'}</span>
                        </a>
                      )}
                    </div>
                  )}
                  {msg.text && <div>{msg.text}</div>}
                </div>
              </div>
            );
          })
        )}

        {/* Live Visitor Typing Indicator */}
        {isVisitorTyping && (
          <div className="flex items-center gap-2 text-slate-400 text-xs py-1">
            <div className="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 rounded-full shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.4s]" />
              <span className="text-[11px] font-medium text-slate-500 ml-1">
                Visitor is typing...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Phase 10E: AI Copilot Panel (Agent Assistance Only) */}
      <AICopilotPanel
        conversation={conversation}
        onUseReply={handleApplySuggestion}
        onTakeover={onTakeover}
        onResolve={() => onStatusChange('closed')}
      />

      {/* Phase 11C: Resolved State Banner & CSAT Rating Display */}
      {conversation.status === 'closed' && (
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-3 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-slate-400" />
              Conversation Resolved
            </span>
            {conversation.csatFeedback && (
              <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/80 shadow-2xs">
                <span>{'★'.repeat(conversation.csatFeedback.rating)}</span>
                <span className="text-amber-700">({conversation.csatFeedback.rating}/5)</span>
                {conversation.csatFeedback.comment && (
                  <span className="font-normal text-slate-700 italic ml-1 max-w-xs truncate" title={conversation.csatFeedback.comment}>
                    "{conversation.csatFeedback.comment}"
                  </span>
                )}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onStatusChange('open')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold bg-white text-orange-600 border border-orange-200 hover:bg-orange-50 hover:border-orange-300 shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reopen Conversation
          </button>
        </div>
      )}

      {/* Message Composer Area */}
      <div className="p-3 bg-white border-t border-slate-200 shrink-0 space-y-2">
        {/* Switcher: Reply to Visitor vs Internal Note */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-xl border border-slate-200/60 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setIsInternalNote(false)}
              className={`px-3 py-1 rounded-lg transition-all ${
                !isInternalNote
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Reply to Visitor
            </button>
            <button
              type="button"
              onClick={() => setIsInternalNote(true)}
              className={`flex items-center gap-1 px-3 py-1 rounded-lg transition-all ${
                isInternalNote
                  ? 'bg-amber-500 text-white shadow-xs font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Lock className="w-3 h-3" />
              Internal Note
            </button>
          </div>

          {/* AI Suggestion Request Button */}
          {!isInternalNote && (
            <button
              type="button"
              onClick={handleRequestAISuggestion}
              disabled={loadingSuggestion}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 flex items-center gap-1.5 transition-colors disabled:opacity-50"
              title="Generate draft reply using Knowledge Base without sending"
            >
              <Sparkles className={`w-3.5 h-3.5 text-orange-500 ${loadingSuggestion ? 'animate-spin' : ''}`} />
              {loadingSuggestion ? 'Generating...' : 'AI Suggest Reply'}
            </button>
          )}
        </div>

        {/* Textarea Input */}
        <div className="relative">
          {/* Phase 11B: Agent Mention Autocomplete Dropdown */}
          {isInternalNote && mentionQuery !== null && (
            <div className="absolute bottom-full mb-1 left-0 w-64 max-h-48 overflow-y-auto bg-white border border-amber-200 rounded-xl shadow-xl z-40 p-1 divide-y divide-slate-100">
              <div className="p-1.5 text-[10px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1">
                <AtSign className="w-3 h-3 text-amber-600" />
                <span>Mention Team Member</span>
              </div>
              {teamMembers
                .filter(
                  (m) =>
                    m.user.id !== currentUser?.id &&
                    m.user.name.toLowerCase().includes(mentionQuery.toLowerCase())
                )
                .map((m) => (
                  <button
                    key={m.user.id}
                    type="button"
                    onClick={() => handleSelectMention(m.user.name)}
                    className="w-full text-left p-2 rounded-lg hover:bg-amber-50 text-xs flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold flex items-center justify-center">
                        {m.user.name.charAt(0)}
                      </div>
                      <span className="font-semibold text-slate-800">{m.user.name}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 capitalize">{m.role}</span>
                  </button>
                ))}
            </div>
          )}

          <textarea
            ref={textareaRef}
            rows={isInternalNote ? 3 : 2}
            value={inputText}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={
              isInternalNote
                ? 'Type an internal note (use @name to mention team members)...'
                : 'Type a message... (Press Enter to send, Shift+Enter for new line)'
            }
            className={`w-full p-3 rounded-xl border text-sm focus:outline-none transition-colors resize-none ${
              isInternalNote
                ? 'bg-amber-50/40 border-amber-300 text-slate-900 placeholder:text-amber-700/50 focus:ring-2 focus:ring-amber-500/20'
                : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500'
            }`}
          />
        </div>

        {/* Toolbar Footer */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1.5 text-slate-500">
            {/* Quick Emoji Picker Toggle */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                title="Add emoji"
              >
                <Smile className="w-4 h-4" />
              </button>
              {showEmojiPicker && (
                <div className="absolute bottom-full mb-1 left-0 p-2 bg-white border border-slate-200 rounded-xl shadow-xl flex items-center gap-1 z-30 animate-in fade-in duration-100">
                  {quickEmojis.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleInsertEmoji(emoji)}
                      className="p-1 text-base hover:scale-125 transition-transform"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Canned Responses Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCannedMenu(!showCannedMenu)}
                className="px-2 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-100 border border-slate-200/80 transition-colors flex items-center gap-1"
                title="Insert Canned Response"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Canned</span>
                <ChevronDown className="w-3 h-3" />
              </button>

              {showCannedMenu && (
                <div className="absolute bottom-full mb-1 left-0 w-64 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl z-30 p-1 divide-y divide-slate-100">
                  {cannedResponses.length === 0 ? (
                    <div className="p-3 text-center text-[11px] text-slate-400">
                      No canned responses configured yet.
                    </div>
                  ) : (
                    cannedResponses.map((canned) => (
                      <button
                        key={canned.id}
                        type="button"
                        onClick={() => handleInsertCanned(canned)}
                        className="w-full text-left p-2 rounded-lg hover:bg-orange-50 text-xs transition-colors"
                      >
                        <div className="font-bold text-slate-800">{canned.title}</div>
                        <div className="text-[11px] text-slate-500 truncate">{canned.content}</div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Send Button */}
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!inputText.trim() || isSending}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-40 disabled:cursor-not-allowed ${
              isInternalNote
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white hover:shadow-orange-glow'
            }`}
          >
            {isSending ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Sending...
              </>
            ) : isInternalNote ? (
              <>
                <Lock className="w-3.5 h-3.5" />
                Add Note
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                Send
              </>
            )}
          </button>
        </div>
      </div>

      {/* Lightbox Image Preview Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs cursor-pointer animate-in fade-in"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={lightboxImage}
              alt="Attachment Preview"
              className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl border border-white/10"
            />
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="mt-3 px-4 py-1.5 bg-white hover:bg-slate-100 text-slate-900 rounded-xl font-bold text-xs shadow-md transition-colors cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
