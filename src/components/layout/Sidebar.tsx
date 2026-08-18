import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  Ticket as TicketIcon,
  Zap,
  Radio,
  BarChart3,
  ShieldCheck,
  ClipboardList,
  Plug,
  Settings,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { useSocket } from '../../context/SocketContext.js';
import { api } from '../../services/api.js';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  unreadConversationsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  unreadConversationsCount = 0,
}) => {
  const { isSuperAdmin, isManager, currentUser } = useAuth();
  const { isConnected, subscribe } = useSocket();
  const [waStatus, setWaStatus] = useState<'connected' | 'error'>('connected');
  const [lastSync, setLastSync] = useState('14:35');

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await api.getWhatsAppStatus();
        if (res.success) {
          setWaStatus(res.account.status === 'connected' ? 'connected' : 'error');
          if (res.account.last_sync_at) {
            const d = new Date(res.account.last_sync_at);
            setLastSync(`${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`);
          }
        }
      } catch {
        // ignore
      }
    };
    fetchStatus();

    const unsub = subscribe('WHATSAPP_STATUS_CHANGED', (data: any) => {
      setWaStatus(data.status);
      if (data.last_sync_at) {
        const d = new Date(data.last_sync_at);
        setLastSync(`${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`);
      }
    });

    return () => unsub();
  }, [subscribe]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      id: 'conversations',
      label: 'Conversations',
      icon: MessageSquare,
      badge: unreadConversationsCount > 0 ? unreadConversationsCount : undefined,
    },
    { id: 'contacts', label: 'Contacts', icon: Users },
    { id: 'tickets', label: 'Tickets', icon: TicketIcon },
    { id: 'quick-replies', label: 'Quick Replies', icon: Zap },
    { id: 'broadcasts', label: 'Broadcasts', icon: Radio, restricted: !isManager },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'team', label: 'Team', icon: ShieldCheck },
    { id: 'activity-log', label: 'Activity Log', icon: ClipboardList },
    { id: 'integrations', label: 'Integrations', icon: Plug },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-[#002D62] text-slate-200 flex flex-col flex-shrink-0 select-none z-20 border-r border-[#001E42]">
      {/* African Ideas Header with Official Logo */}
      <div className="h-20 flex items-center gap-3 px-5 border-b border-[#07397B]/60 bg-[#002552]">
        <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center shadow-md flex-shrink-0">
          <img
            src="/african-ideas-logo.png"
            alt="African Ideas Logo"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-white tracking-tight truncate flex items-center gap-1.5">
            African Ideas
          </div>
          <div className="text-[11px] font-medium text-sky-300 tracking-wide">
            Support Platform
          </div>
        </div>
      </div>

      {/* Navigation List (Matches African Ideas screenshot styling) */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems
          .filter((item) => !item.restricted)
          .map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#165AC5] text-white font-bold shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-[#07397B]/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-sky-300/80'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="bg-emerald-500 text-slate-950 text-[11px] font-black px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
      </div>

      {/* Footer Info (Matches African Ideas screenshot footer with App version, Administrator, Sign out) */}
      <div className="p-4 border-t border-[#07397B]/60 bg-[#002552]/70 space-y-3">
        {/* WhatsApp Connection status pill */}
        <div className="flex items-center justify-between text-xs px-2 py-1.5 bg-[#001E42] rounded-xl border border-[#07397B]/40">
          <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-live" />
            WhatsApp Live
          </div>
          <span className="text-[10px] text-slate-400">{lastSync}</span>
        </div>

        <div className="flex items-center justify-between text-xs">
          <div>
            <div className="text-[10px] text-slate-400 font-mono">App v1.0.1</div>
            <div className="text-xs font-semibold text-slate-200 truncate max-w-[120px]">
              {currentUser?.name || 'Administrator'}
            </div>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-1 text-[11px] text-sky-300 hover:text-white hover:underline transition"
            title="Reload session"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
