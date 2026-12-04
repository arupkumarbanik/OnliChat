import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  MessageSquare,
  Award,
  Zap,
  CheckCheck,
  Trash2,
  Clock,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { socketService } from '../../services/socket';
import { TabType } from './Sidebar';

export interface AppNotification {
  id: string;
  type: 'message' | 'lead' | 'automation' | 'system';
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  tab: TabType;
  extraId?: string;
}

interface NotificationCenterProps {
  onNavigate: (tab: TabType, extraId?: string) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    // Initial sample/persisted notifications
    return [
      {
        id: 'notif_welcome',
        type: 'system',
        title: 'Workspace Initialized',
        description: 'OmniChat live cluster is ready to handle visitor conversations.',
        timestamp: new Date().toISOString(),
        read: false,
        tab: 'overview',
      },
    ];
  });

  const popoverRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Listen to real-time events via existing WebSockets
  useEffect(() => {
    const unsubMsg = socketService.on('message:new', (data: any) => {
      if (data.message?.senderType === 'visitor') {
        const newNotif: AppNotification = {
          id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          type: 'message',
          title: `New chat from ${data.message.senderName || 'Visitor'}`,
          description: data.message.text || 'Visitor started a live conversation',
          timestamp: new Date().toISOString(),
          read: false,
          tab: 'conversations',
          extraId: data.message.conversationId,
        };
        setNotifications((prev) => [newNotif, ...prev].slice(0, 30));
      }
    });

    const unsubAuto = socketService.on('automation:executed', (log: any) => {
      const newNotif: AppNotification = {
        id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        type: 'automation',
        title: `Automation Triggered`,
        description: `Rule "${log.automationName || 'Workflow'}" executed successfully`,
        timestamp: new Date().toISOString(),
        read: false,
        tab: 'automations',
      };
      setNotifications((prev) => [newNotif, ...prev].slice(0, 30));
    });

    return () => {
      unsubMsg();
      unsubAuto();
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleClearAll = () => {
    setNotifications([]);
  };

  const handleItemClick = (n: AppNotification) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === n.id ? { ...item, read: true } : item))
    );
    setIsOpen(false);
    onNavigate(n.tab, n.extraId);
  };

  const formatTime = (ts: string) => {
    try {
      const date = new Date(ts);
      const diffMs = Date.now() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return 'Recent';
    }
  };

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'message':
        return <MessageSquare className="w-4 h-4 text-orange-600" />;
      case 'lead':
        return <Award className="w-4 h-4 text-amber-600" />;
      case 'automation':
        return <Zap className="w-4 h-4 text-emerald-600" />;
      case 'system':
      default:
        return <ShieldCheck className="w-4 h-4 text-orange-600" />;
    }
  };

  return (
    <div className="relative" ref={popoverRef}>
      {/* Bell Button */}
      <button
        id="btn-notifications-toggle"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-slate-600 hover:text-orange-600 hover:bg-orange-50/70 rounded-xl border border-transparent hover:border-orange-200 transition-all cursor-pointer"
        title="View Notifications"
        aria-label="View notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-orange-600 text-[10px] font-extrabold text-white ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white border border-orange-200/80 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="px-4 py-3 border-b border-orange-100 flex items-center justify-between bg-[#FFFBF7]/80">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-slate-800 tracking-tight">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700">
                  {unreadCount} unread
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-[11px] font-semibold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark read</span>
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark-scroll">
            {notifications.length > 0 ? (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleItemClick(n)}
                  className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer hover:bg-orange-50/50 ${
                    !n.read ? 'bg-orange-50/20' : ''
                  }`}
                >
                  <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200/60 flex items-center justify-center shrink-0 mt-0.5">
                    {getIcon(n.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs truncate ${!n.read ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                        {n.title}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {formatTime(n.timestamp)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                      {n.description}
                    </p>
                  </div>
                  {!n.read && (
                    <span className="w-2 h-2 rounded-full bg-orange-600 shrink-0 mt-2" />
                  )}
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-slate-400 text-xs">
                No notifications right now.
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Real-time workspace activity</span>
              <button
                onClick={handleClearAll}
                className="text-slate-400 hover:text-slate-600 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear all</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
