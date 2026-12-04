import React, { useState, useEffect } from 'react';
import {
  Bell,
  Volume2,
  VolumeX,
  Radio,
  LogOut,
  User,
  Shield,
  Search,
  Sparkles,
  ChevronDown,
  Menu,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { TabType } from './Sidebar';
import { api } from '../../services/api';
import { NotificationCenter } from './NotificationCenter';

interface HeaderProps {
  activeTab: TabType;
  soundEnabled: boolean;
  onToggleSound: () => void;
  isWsConnected: boolean;
  onOpenAuth: () => void;
  onOpenSetupGuide?: () => void;
  onToggleMobileMenu?: () => void;
  onOpenSearch?: () => void;
  onNavigate?: (tab: TabType, extraId?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  soundEnabled,
  onToggleSound,
  isWsConnected,
  onOpenAuth,
  onOpenSetupGuide,
  onToggleMobileMenu,
  onOpenSearch,
  onNavigate,
}) => {
  const { user, workspace, logout } = useAuth();
  const [agentStatus, setAgentStatus] = useState<'online' | 'away' | 'offline'>((user?.status as any) || 'online');
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  useEffect(() => {
    if (user?.status) {
      setAgentStatus(user.status);
    }
  }, [user?.status]);

  const handleStatusChange = async (newStatus: 'online' | 'away' | 'offline') => {
    setAgentStatus(newStatus);
    try {
      await api.updateUserStatus(newStatus);
    } catch (e) {
      console.error('Failed to update agent status:', e);
    }
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'overview':
        return 'Dashboard Overview';
      case 'conversations':
        return 'Live Conversations Inbox';
      case 'leads':
        return 'Lead Pipeline';
      case 'websites':
        return 'Websites';
      case 'visitors':
        return 'Visitors';
      case 'ai-agent':
        return 'AI Agent';
      case 'knowledge':
        return 'Knowledge Base';
      case 'agents':
        return 'Support Team';
      case 'widget':
        return 'Chat Widget Studio';
      case 'analytics':
        return 'Analytics & BI';
      case 'automations':
        return 'Automations & Workflows';
      case 'email':
        return 'Email & Transcripts';
      case 'settings':
        return 'Settings';
      case 'super-admin':
        return 'Platform Administration';
      default:
        return 'OmniChat Dashboard';
    }
  };

  return (
    <header
      data-purpose="top-navigation"
      className="h-16 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 md:px-8 flex items-center justify-between shrink-0 sticky top-0 z-20 shadow-xs"
    >
      {/* Title & Live Status */}
      <div className="flex items-center gap-4">
        {/* Mobile Hamburger Toggle */}
        <button
          type="button"
          id="btn-mobile-menu-toggle"
          onClick={onToggleMobileMenu}
          className="p-1.5 -ml-1 text-slate-600 hover:text-slate-900 rounded-lg md:hidden"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base md:text-lg font-bold text-slate-900 tracking-tight leading-tight">
            {getTabTitle()}
          </h1>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <span className="text-slate-800 font-semibold">{workspace?.name || 'Workspace'}</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500">Live Support Cluster</span>
          </div>
        </div>

        {/* Live Socket Status Badge */}
        <div
          data-purpose="socket-status"
          className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold shadow-xs"
        >
          <span className="relative flex h-2 w-2">
            <span
              className={`pulse-dot absolute inline-flex h-full w-full rounded-full ${
                isWsConnected ? 'bg-emerald-500' : 'bg-amber-500'
              } opacity-75`}
            ></span>
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                isWsConnected ? 'bg-emerald-600' : 'bg-amber-600'
              }`}
            ></span>
          </span>
          <span>{isWsConnected ? 'Live Socket Connected' : 'Connecting...'}</span>
        </div>
      </div>

      {/* Right Action Controls */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Global Search Button (Cmd+K) */}
        {onOpenSearch && (
          <>
            <button
              id="btn-header-search"
              onClick={onOpenSearch}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 text-xs text-slate-500 bg-slate-50 hover:bg-orange-50/60 border border-slate-200 hover:border-orange-200 rounded-xl transition-all cursor-pointer group shadow-2xs"
              title="Search across workspace (Cmd+K / Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-orange-600 transition-colors" />
              <span className="font-medium text-slate-500 group-hover:text-slate-700">Search...</span>
              <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 rounded-md">
                ⌘K
              </kbd>
            </button>
            <button
              id="btn-header-search-mobile"
              onClick={onOpenSearch}
              className="sm:hidden p-2 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-xl cursor-pointer"
              title="Search (Cmd+K)"
            >
              <Search className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Notification Center */}
        {onNavigate && <NotificationCenter onNavigate={onNavigate} />}

        {/* Setup Guide Button */}
        {onOpenSetupGuide && (
          <button
            id="btn-header-setup-guide"
            onClick={onOpenSetupGuide}
            className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-orange-200 hover:border-orange-300 hover:bg-orange-50/50 rounded-xl transition-all shadow-subtle cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-600" />
            <span>Setup Guide</span>
          </button>
        )}

        {/* Chime Sound Toggle */}
        <button
          id="toggle-sound-btn"
          onClick={onToggleSound}
          title={soundEnabled ? 'Mute notification sound' : 'Enable notification sound'}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-orange-200 hover:bg-orange-50/40 rounded-lg transition-all shadow-subtle cursor-pointer"
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-orange-600" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-slate-400" />
          )}
          <span className="hidden sm:inline">
            Chime <span className="text-orange-600 font-bold">{soundEnabled ? 'ON' : 'OFF'}</span>
          </span>
        </button>

        {/* Online Status Selector */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold shadow-xs transition-colors ${
            agentStatus === 'online'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : agentStatus === 'away'
              ? 'bg-amber-50 border-amber-200 text-amber-700'
              : 'bg-slate-100 border-slate-200 text-slate-600'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              agentStatus === 'online'
                ? 'bg-emerald-500'
                : agentStatus === 'away'
                ? 'bg-amber-500'
                : 'bg-slate-400'
            }`}
          ></span>
          <select
            id="agent-status-select"
            value={agentStatus}
            onChange={(e) => handleStatusChange(e.target.value as any)}
            aria-label="Agent status"
            className="bg-transparent border-none p-0 text-xs font-semibold focus:ring-0 focus:outline-none cursor-pointer"
          >
            <option value="online">Online</option>
            <option value="away">Away</option>
            <option value="offline">Offline</option>
          </select>
        </div>

        {/* User Profile Avatar Pill */}
        {user ? (
          <div className="pl-1 relative">
            <button
              id="user-profile-btn"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="w-8 h-8 rounded-full ring-2 ring-offset-2 ring-offset-white ring-orange-500 bg-gradient-to-tr from-orange-500 to-amber-500 text-white flex items-center justify-center font-bold text-xs shadow-sm cursor-pointer hover:opacity-95"
            >
              {user.avatar ? (
                <img src={user.avatar} alt="avatar" className="w-full h-full rounded-full object-cover" />
              ) : user.name ? (
                user.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()
              ) : (
                'AM'
              )}
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-orange-200 rounded-xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95">
                <div className="px-4 py-2 border-b border-orange-100">
                  <div className="font-bold text-xs text-slate-800 truncate">{user.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                  <div className="mt-1">
                    <span className="text-[10px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200">
                      {user.role}
                    </span>
                  </div>
                </div>

                {onOpenSetupGuide && (
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onOpenSetupGuide();
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-600 hover:bg-orange-50 flex items-center gap-2 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-orange-600" />
                    <span>Run Setup Guide</span>
                  </button>
                )}

                <button
                  id="btn-logout"
                  onClick={() => {
                    setShowProfileMenu(false);
                    logout();
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={onOpenAuth}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white font-semibold text-xs shadow-orange-glow cursor-pointer"
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
};
