import React, { useState } from 'react';
import {
  LayoutDashboard,
  MessageSquare,
  Globe,
  Users,
  Bot,
  BookOpen,
  UserCheck,
  Palette,
  BarChart3,
  Settings,
  ChevronDown,
  ChevronRight,
  Plus,
  ExternalLink,
  Award,
  HelpCircle,
  ShieldAlert,
  Zap,
  FileText,
  FileUp,
  Building2,
  Folder,
  Sparkles,
  Mail,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { KnowledgeSubTab } from '../knowledge-base/KnowledgeBaseView';

export const KNOWLEDGE_SUB_ITEMS: { id: KnowledgeSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: BookOpen },
  { id: 'articles', label: 'Articles', icon: FileText },
  { id: 'faqs', label: 'FAQs', icon: HelpCircle },
  { id: 'websites', label: 'Website Sources', icon: Globe },
  { id: 'documents', label: 'Documents', icon: FileUp },
  { id: 'business_info', label: 'Business Information', icon: Building2 },
  { id: 'categories', label: 'Categories', icon: Folder },
  { id: 'gaps', label: 'Knowledge Gaps', icon: Sparkles },
  { id: 'grounding', label: 'Grounding Inspector', icon: Bot },
];

export type TabType =
  | 'overview'
  | 'conversations'
  | 'leads'
  | 'automations'
  | 'knowledge'
  | 'websites'
  | 'visitors'
  | 'ai-agent'
  | 'agents'
  | 'analytics'
  | 'widget'
  | 'email'
  | 'settings'
  | 'super-admin';

interface SidebarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  unreadConversationsCount: number;
  onlineVisitorsCount: number;
  onOpenSimulator: () => void;
  onOpenSetupGuide?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  knowledgeTab?: KnowledgeSubTab;
  onKnowledgeTabChange?: (tab: KnowledgeSubTab) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  unreadConversationsCount,
  onlineVisitorsCount,
  onOpenSimulator,
  onOpenSetupGuide,
  isMobileOpen = false,
  onCloseMobile,
  knowledgeTab = 'overview',
  onKnowledgeTabChange,
}) => {
  const { workspace, workspaces, switchWorkspace, user, isOwnerOrAdmin, isAgent, isSuperAdmin, hasPermission, refreshAuth } = useAuth();
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);
  const [knowledgeExpanded, setKnowledgeExpanded] = useState(true);

  interface NavItem {
    id: TabType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible?: boolean;
    badge?: string | number;
    badgeColor?: string;
  }

  interface NavGroup {
    group: string;
    visible: boolean;
    items: NavItem[];
  }

  // Structured Navigation Groups
  const navigationGroups: NavGroup[] = [
    {
      group: 'MAIN',
      visible: true,
      items: [
        { id: 'overview' as TabType, label: 'Dashboard', icon: LayoutDashboard, visible: true },
        {
          id: 'conversations' as TabType,
          label: 'Conversations',
          icon: MessageSquare,
          visible: hasPermission('conversations.view'),
          badge: unreadConversationsCount > 0 ? unreadConversationsCount : undefined,
          badgeColor: 'bg-emerald-500 text-white',
        },
        {
          id: 'visitors' as TabType,
          label: 'Visitors',
          icon: Users,
          visible: hasPermission('visitors.view'),
          badge: onlineVisitorsCount > 0 ? `${onlineVisitorsCount} live` : undefined,
          badgeColor: 'bg-orange-500 text-white',
        },
        {
          id: 'leads' as TabType,
          label: 'Leads',
          icon: Award,
          visible: hasPermission('leads.view'),
        },
      ],
    },
    {
      group: 'AUTOMATION & KNOWLEDGE',
      visible: hasPermission(['automations.view', 'knowledge.view', 'settings.manage']),
      items: [
        { id: 'automations' as TabType, label: 'Automations', icon: Zap, visible: hasPermission('automations.view') },
        { id: 'ai-agent' as TabType, label: 'AI Agent', icon: Bot, visible: hasPermission('settings.manage') },
        { id: 'knowledge' as TabType, label: 'Knowledge Base', icon: BookOpen, visible: hasPermission('knowledge.view') },
      ],
    },
    {
      group: 'ANALYTICS',
      visible: hasPermission('analytics.view'),
      items: [
        { id: 'analytics' as TabType, label: 'Analytics', icon: BarChart3, visible: hasPermission('analytics.view') },
      ],
    },
    {
      group: 'WEBSITE',
      visible: hasPermission(['websites.view', 'widget.manage']),
      items: [
        { id: 'websites' as TabType, label: 'Websites', icon: Globe, visible: hasPermission('websites.view') },
        { id: 'widget' as TabType, label: 'Chat Widget', icon: Palette, visible: hasPermission('widget.manage') },
      ],
    },
    {
      group: 'TEAM',
      visible: hasPermission('team.view'),
      items: [
        { id: 'agents' as TabType, label: 'Agents', icon: UserCheck, visible: hasPermission('team.view') },
      ],
    },
    {
      group: 'SETTINGS',
      visible: hasPermission('settings.manage'),
      items: [
        { id: 'email' as TabType, label: 'Email & Transcripts', icon: Mail, visible: hasPermission('settings.manage') },
        { id: 'settings' as TabType, label: 'Settings', icon: Settings, visible: hasPermission('settings.manage') },
      ],
    },
    {
      group: 'PLATFORM ADMIN',
      visible: user?.platformRole === 'super_admin',
      items: [
        { id: 'super-admin' as TabType, label: 'Super Admin', icon: ShieldAlert, visible: user?.platformRole === 'super_admin' },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        data-purpose="app-sidebar"
        className={`fixed md:static inset-y-0 left-0 z-50 w-72 bg-white text-slate-600 flex flex-col flex-shrink-0 h-screen border-r border-slate-200 select-none shadow-sm transition-transform duration-300 ease-in-out ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Top Logo & Team Branding */}
        <div className="px-5 py-5 border-b border-slate-100 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 via-[#FF6B00] to-amber-500 flex items-center justify-center text-white shadow-md shadow-orange-500/25">
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7.83l-3.41 3.41A1 1 0 0 1 3 20.7V6a2 2 0 0 1 1-1zm0 2v13.17L6.17 17H20V6H4zm3 3h10v2H7V9zm0 4h7v2H7v-2z"></path>
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900 text-base tracking-tight">OmniChat</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Live
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium leading-none mt-0.5">Customer Support AI</p>
              </div>
            </div>
            {onCloseMobile && (
              <button
                onClick={onCloseMobile}
                className="md:hidden text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-orange-50 transition-colors"
                title="Close navigation"
              >
                <ChevronRight className="w-4 h-4 rotate-180" />
              </button>
            )}
          </div>

          {/* Workspace Switcher Selector */}
          <button
            id="workspace-switcher-btn"
            data-purpose="workspace-dropdown"
            onClick={() => setShowWorkspaceMenu(!showWorkspaceMenu)}
            className="mt-4 w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#FFFBF7] hover:bg-orange-50/70 border border-orange-200/60 transition-all text-left group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-xs text-white font-bold shrink-0 shadow-xs overflow-hidden">
                {workspace?.logo ? (
                  <img src={workspace.logo} alt="logo" className="w-full h-full object-cover" />
                ) : (
                  workspace?.name?.charAt(0) || 'A'
                )}
              </div>
              <span className="text-[13.5px] font-semibold text-slate-800 truncate group-hover:text-orange-600">
                {workspace?.name || 'Workspace'}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-slate-600 shrink-0 ml-2" />
          </button>

          {/* Workspace Dropdown */}
          {showWorkspaceMenu && (
            <div className="absolute top-full left-4 right-4 mt-1 bg-white border border-orange-200 rounded-xl shadow-xl py-1.5 z-50">
              <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Switch Workspace
              </div>
              {(workspaces || []).map((ws) => (
                <button
                  key={ws.id}
                  id={`select-ws-${ws.id}`}
                  onClick={() => {
                    switchWorkspace(ws.id);
                    setShowWorkspaceMenu(false);
                  }}
                  className={`w-full text-left px-3.5 py-2 text-[13px] flex items-center justify-between hover:bg-orange-50 ${
                    ws.id === workspace?.id ? 'text-orange-600 font-bold bg-orange-50/80' : 'text-slate-700 font-medium'
                  }`}
                >
                  <span className="truncate">{ws.name}</span>
                  {ws.id === workspace?.id && <span className="w-1.5 h-1.5 rounded-full bg-orange-600"></span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Grouped Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6 dark-scroll">
          {navigationGroups.map((group) => {
            const visibleItems = group.items.filter((item) => item.visible !== false);
            if (!group.visible || visibleItems.length === 0) return null;
            return (
              <div key={group.group}>
                <p className="px-2.5 mb-2 text-[11.5px] font-bold uppercase tracking-wider text-slate-400">
                  {group.group}
                </p>
                <ul className="space-y-1">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    const isKnowledge = item.id === 'knowledge';

                    if (isKnowledge) {
                      return (
                        <li key={item.id} className="space-y-1">
                          <button
                            id={`nav-${item.id}`}
                            onClick={() => {
                              if (activeTab !== 'knowledge') {
                                onTabChange('knowledge');
                                setKnowledgeExpanded(true);
                              } else {
                                setKnowledgeExpanded(!knowledgeExpanded);
                              }
                            }}
                            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all group cursor-pointer ${
                              isActive
                                ? 'font-semibold text-white bg-orange-600 shadow-sm'
                                : 'text-slate-600 hover:text-orange-600 hover:bg-orange-50/60 font-medium'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <Icon
                                className={`w-4 h-4 flex-shrink-0 ${
                                  isActive ? 'text-white' : 'text-slate-400 group-hover:text-orange-500'
                                }`}
                              />
                              <span className="truncate text-[14px] leading-snug">{item.label}</span>
                            </div>
                            <ChevronDown
                              className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 ${
                                knowledgeExpanded ? 'rotate-0' : '-rotate-90'
                              } ${isActive ? 'text-white/80' : 'text-slate-400'}`}
                            />
                          </button>

                          {knowledgeExpanded && (
                            <div className="ml-3 pl-2.5 my-1 border-l-2 border-orange-200/80 space-y-1 max-h-56 overflow-y-auto overscroll-contain pr-1">
                              {KNOWLEDGE_SUB_ITEMS.map((sub) => {
                                const SubIcon = sub.icon;
                                const isSubActive = isActive && knowledgeTab === sub.id;
                                return (
                                  <button
                                    key={sub.id}
                                    id={`subnav-${sub.id}`}
                                    onClick={() => {
                                      if (activeTab !== 'knowledge') {
                                        onTabChange('knowledge');
                                      }
                                      onKnowledgeTabChange?.(sub.id);
                                      if (onCloseMobile) onCloseMobile();
                                    }}
                                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-all text-left cursor-pointer ${
                                      isSubActive
                                        ? 'font-semibold text-orange-800 bg-orange-100 shadow-xs border border-orange-300/80'
                                        : 'text-slate-600 hover:text-orange-600 hover:bg-orange-50/70 font-medium'
                                    }`}
                                  >
                                    <SubIcon
                                      className={`w-3.5 h-3.5 flex-shrink-0 ${
                                        isSubActive ? 'text-orange-600' : 'text-slate-400'
                                      }`}
                                    />
                                    <span className="truncate leading-normal">{sub.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </li>
                      );
                    }

                    return (
                      <li key={item.id}>
                        <button
                          id={`nav-${item.id}`}
                          onClick={() => {
                            onTabChange(item.id);
                            if (onCloseMobile) onCloseMobile();
                          }}
                          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all group cursor-pointer ${
                            isActive
                              ? 'font-semibold text-white bg-orange-600 shadow-sm'
                              : 'text-slate-600 hover:text-orange-600 hover:bg-orange-50/60 font-medium'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Icon
                              className={`w-4 h-4 flex-shrink-0 ${
                                isActive ? 'text-white' : 'text-slate-400 group-hover:text-orange-500'
                              }`}
                            />
                            <span className="truncate text-[14px] leading-snug">{item.label}</span>
                          </div>
                          {item.badge !== undefined && (
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full font-semibold border leading-none ${
                                isActive
                                  ? 'bg-white/20 text-white border-white/30'
                                  : item.id === 'conversations'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-orange-50 text-orange-700 border-orange-200/80'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Bottom User Section */}
        <div className="p-3 border-t border-orange-100/60 bg-[#FFFBF7]/60">
          <div className="flex items-center justify-between p-2 rounded-xl hover:bg-orange-50/70 transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <div className="w-9 h-9 rounded-full bg-orange-100 text-orange-700 font-bold text-sm border border-orange-200 flex items-center justify-center">
                  {user?.name
                    ? user.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()
                    : 'AM'}
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
              </div>
              <div className="min-w-0">
                <div className="text-[13.5px] font-semibold text-slate-900 truncate">
                  {user?.name || 'Demo Owner'}
                </div>
                <div className="text-xs text-slate-500 truncate flex items-center gap-1">
                  <span className="capitalize">{user?.role || 'Owner'}</span>
                  <span>•</span>
                  <span className="text-emerald-600 font-semibold">Available</span>
                </div>
              </div>
            </div>

            {onOpenSetupGuide && (
              <button
                id="btn-sidebar-setup-guide"
                onClick={onOpenSetupGuide}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-orange-100/60 transition-colors"
                title="Support & Setup Guide"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
