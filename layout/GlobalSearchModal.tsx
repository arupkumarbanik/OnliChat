import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  MessageSquare,
  Award,
  Users,
  BookOpen,
  ArrowRight,
  X,
  Zap,
  Bot,
  Globe,
  Palette,
  Settings,
  Mail,
  BarChart3,
  ExternalLink,
  Clock,
  Loader2,
} from 'lucide-react';
import { api } from '../../services/api';
import { TabType } from './Sidebar';
import { Conversation, Lead, Visitor, KnowledgeBaseArticle } from '../../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: TabType, extraId?: string) => void;
  isOwnerOrAdmin: boolean;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  isOwnerOrAdmin,
}) => {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [articles, setArticles] = useState<KnowledgeBaseArticle[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setConversations([]);
      setLeads([]);
      setVisitors([]);
      setArticles([]);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Handle Cmd+K / Ctrl+K and Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        }
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Debounced multi-entity search across existing workspace data
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setConversations([]);
      setLeads([]);
      setVisitors([]);
      setArticles([]);
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const [convRes, leadsRes, visRes, kbRes] = await Promise.allSettled([
          api.getConversations({ search: trimmed }),
          api.getLeads({ search: trimmed }),
          api.getVisitors(),
          api.getKnowledgeArticles(),
        ]);

        if (convRes.status === 'fulfilled' && convRes.value?.conversations) {
          setConversations(convRes.value.conversations.slice(0, 5));
        } else {
          setConversations([]);
        }

        if (leadsRes.status === 'fulfilled' && leadsRes.value?.leads) {
          setLeads(leadsRes.value.leads.slice(0, 5));
        } else {
          setLeads([]);
        }

        if (visRes.status === 'fulfilled' && visRes.value?.visitors) {
          const qLower = trimmed.toLowerCase();
          const matched = visRes.value.visitors
            .filter(
              (v) =>
                v.name?.toLowerCase().includes(qLower) ||
                v.email?.toLowerCase().includes(qLower) ||
                v.currentPage?.toLowerCase().includes(qLower) ||
                v.country?.toLowerCase().includes(qLower) ||
                v.id.toLowerCase().includes(qLower)
            )
            .slice(0, 5);
          setVisitors(matched);
        } else {
          setVisitors([]);
        }

        if (kbRes.status === 'fulfilled' && kbRes.value?.articles) {
          const qLower = trimmed.toLowerCase();
          const matched = kbRes.value.articles
            .filter(
              (a) =>
                a.title.toLowerCase().includes(qLower) ||
                a.content?.toLowerCase().includes(qLower) ||
                a.category?.toLowerCase().includes(qLower)
            )
            .slice(0, 5);
          setArticles(matched);
        } else {
          setArticles([]);
        }
      } catch (err) {
        console.warn('[GlobalSearch] Search failed:', err);
      } finally {
        setIsLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  const quickNavItems: Array<{ id: TabType; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Dashboard Overview', icon: BarChart3 },
    { id: 'conversations', label: 'Inbox & Live Chat', icon: MessageSquare },
    { id: 'visitors', label: 'Live Visitors', icon: Users },
    { id: 'leads', label: 'Leads & CRM Pipeline', icon: Award },
    ...(isOwnerOrAdmin
      ? [
          { id: 'ai-agent' as TabType, label: 'AI Agent Settings', icon: Bot },
          { id: 'knowledge' as TabType, label: 'Knowledge Base', icon: BookOpen },
          { id: 'automations' as TabType, label: 'Automations & Workflows', icon: Zap },
          { id: 'analytics' as TabType, label: 'Analytics & BI', icon: BarChart3 },
          { id: 'websites' as TabType, label: 'Websites & Deployment', icon: Globe },
          { id: 'widget' as TabType, label: 'Chat Widget Studio', icon: Palette },
          { id: 'agents' as TabType, label: 'Support Team', icon: Users },
          { id: 'email' as TabType, label: 'Email & Transcripts', icon: Mail },
        ]
      : []),
    { id: 'settings', label: 'Workspace Settings', icon: Settings },
  ];

  const hasResults =
    conversations.length > 0 || leads.length > 0 || visitors.length > 0 || articles.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-900/35 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-orange-200/80 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="relative flex items-center px-4 py-3.5 border-b border-orange-100 bg-[#FFFBF7]/80">
          <Search className="w-5 h-5 text-orange-600 shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations, leads, visitors, articles..."
            className="w-full bg-transparent text-slate-800 placeholder-slate-400 text-sm md:text-base font-medium focus:outline-none"
            aria-label="Global search across workspace"
          />
          {isLoading && <Loader2 className="w-4 h-4 text-orange-500 animate-spin mr-2 shrink-0" />}
          {query && !isLoading && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-md hover:bg-orange-100/50 mr-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 rounded-md shadow-2xs">
            ESC
          </kbd>
        </div>

        {/* Content Area */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-5 dark-scroll">
          {/* Query Results */}
          {query.trim() !== '' ? (
            hasResults ? (
              <div className="space-y-4">
                {/* Conversations */}
                {conversations.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-2 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-orange-500" />
                      <span>Conversations ({conversations.length})</span>
                    </div>
                    <div className="space-y-1">
                      {conversations.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => {
                            onNavigate('conversations', c.id);
                            onClose();
                          }}
                          className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-orange-50/70 border border-transparent hover:border-orange-200/60 text-left transition-all group cursor-pointer"
                        >
                          <div className="min-w-0 pr-3">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-800 group-hover:text-orange-600">
                                {c.visitorName || 'Visitor'}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 border border-slate-200 uppercase font-semibold">
                                {c.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {c.lastMessageSnippet || 'Conversation history'}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-orange-500 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Leads */}
                {leads.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-2 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-orange-500" />
                      <span>Leads & CRM ({leads.length})</span>
                    </div>
                    <div className="space-y-1">
                      {leads.map((l) => (
                        <button
                          key={l.id}
                          onClick={() => {
                            onNavigate('leads');
                            onClose();
                          }}
                          className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-orange-50/70 border border-transparent hover:border-orange-200/60 text-left transition-all group cursor-pointer"
                        >
                          <div className="min-w-0 pr-3">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-800 group-hover:text-orange-600">
                                {l.name}
                              </span>
                              {l.company && (
                                <span className="text-[11px] text-slate-400 font-medium">• {l.company}</span>
                              )}
                              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-orange-50 text-orange-700 border border-orange-200 font-semibold uppercase">
                                {l.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {l.email || l.phone || 'Lead contact'}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-orange-500 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Visitors */}
                {visitors.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-2 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-orange-500" />
                      <span>Visitors ({visitors.length})</span>
                    </div>
                    <div className="space-y-1">
                      {visitors.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => {
                            onNavigate('visitors');
                            onClose();
                          }}
                          className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-orange-50/70 border border-transparent hover:border-orange-200/60 text-left transition-all group cursor-pointer"
                        >
                          <div className="min-w-0 pr-3">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-800 group-hover:text-orange-600">
                                {v.name || 'Visitor'}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold uppercase">
                                {v.status || 'online'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {v.currentPage || v.country || 'Browsing site'}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-orange-500 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Knowledge Base */}
                {articles.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-2 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-orange-500" />
                      <span>Knowledge Articles ({articles.length})</span>
                    </div>
                    <div className="space-y-1">
                      {articles.map((a) => (
                        <button
                          key={a.id}
                          onClick={() => {
                            onNavigate('knowledge');
                            onClose();
                          }}
                          className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-orange-50/70 border border-transparent hover:border-orange-200/60 text-left transition-all group cursor-pointer"
                        >
                          <div className="min-w-0 pr-3">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-800 group-hover:text-orange-600">
                                {a.title}
                              </span>
                              {a.category && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                  {a.category}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                              {a.content}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-orange-500 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : !isLoading ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                No conversations, leads, or articles found matching <span className="font-semibold text-slate-700">"{query}"</span>.
              </div>
            ) : null
          ) : (
            /* Quick Navigation List when input is empty */
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-2">
                Quick Navigation
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {quickNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onNavigate(item.id);
                        onClose();
                      }}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:text-orange-600 hover:bg-orange-50/70 border border-transparent hover:border-orange-200/60 transition-all text-left group cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-slate-400 group-hover:text-orange-600 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>Search conversations, leads, visitors, and articles</span>
          <div className="flex items-center gap-2">
            <span>Press</span>
            <kbd className="px-1.5 py-0.5 font-semibold bg-white border border-slate-200 rounded text-[10px]">
              ESC
            </kbd>
            <span>to close</span>
          </div>
        </div>
      </div>
    </div>
  );
};
