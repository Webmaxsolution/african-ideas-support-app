import React, { useState, useEffect } from 'react';
import {
  Search,
  Bell,
  Check,
  UserCheck,
  ChevronDown,
  Clock,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { useSocket } from '../../context/SocketContext.js';
import { AgentStatus, AppNotification } from '../../types/index.js';

interface TopbarProps {
  onSearchFocus?: () => void;
  onOpenSimulator?: () => void;
  onNavigateToTab?: (tab: string) => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenSimulator, onNavigateToTab }) => {
  const { currentUser, users, loginAsUser, updateStatus } = useAuth();
  const { isConnected, subscribe } = useSocket();
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('en-ZA'));

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('en-ZA'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsub = subscribe('NOTIFICATION_ADDED', (notif: AppNotification) => {
      setNotifications((prev) => [notif, ...prev.slice(0, 19)]);
    });
    return () => unsub();
  }, [subscribe]);

  const statuses: { label: string; value: AgentStatus; color: string }[] = [
    { label: 'Online', value: 'online', color: 'bg-emerald-500 text-emerald-700' },
    { label: 'Away', value: 'away', color: 'bg-amber-500 text-amber-700' },
    { label: 'Busy', value: 'busy', color: 'bg-rose-500 text-rose-700' },
    { label: 'Offline', value: 'offline', color: 'bg-slate-400 text-slate-700' },
  ];

  const roleLabels: Record<string, string> = {
    super_admin: 'Super Admin',
    support_manager: 'Support Manager',
    support_agent: 'Support Agent',
    viewer: 'Viewer (Read-Only)',
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between z-10 sticky top-0 shadow-sm">
      {/* Search Input */}
      <div className="flex items-center gap-3 w-80 sm:w-96">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search conversations, WhatsApp numbers, tickets... (/)"
            className="w-full pl-9 pr-4 py-2 text-xs bg-[#F0F4F8] border border-slate-200 rounded-xl focus:bg-white focus:border-[#165AC5] focus:ring-1 focus:ring-[#165AC5] outline-none transition"
          />
        </div>
      </div>

      {/* Action Controls & Live Status */}
      <div className="flex items-center gap-4">
        {/* Live indicator (Matches the top right indicator in the screenshot) */}
        <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-slate-600">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-live" />
          <span className="text-slate-500">Live - updated <strong className="text-slate-800 font-mono">{currentTime}</strong></span>
        </div>

        {/* WhatsApp Simulator Quick Launcher */}
        {onOpenSimulator && (
          <button
            onClick={onOpenSimulator}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#E8F1FC] hover:bg-[#D3E4F9] text-[#165AC5] text-xs font-bold rounded-xl border border-[#165AC5]/20 transition"
            title="Simulate incoming WhatsApp customer messages"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#165AC5]" />
            <span>WhatsApp Simulator</span>
          </button>
        )}

        {/* Agent Status Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowStatusMenu(!showStatusMenu);
              setShowUserMenu(false);
              setShowNotifMenu(false);
            }}
            className="flex items-center gap-2 px-3 py-1.5 bg-[#F0F4F8] hover:bg-slate-200/70 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 transition"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                currentUser?.status === 'online'
                  ? 'bg-emerald-500'
                  : currentUser?.status === 'away'
                  ? 'bg-amber-500'
                  : currentUser?.status === 'busy'
                  ? 'bg-rose-500'
                  : 'bg-slate-400'
              }`}
            />
            <span className="capitalize font-semibold">{currentUser?.status || 'Online'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showStatusMenu && (
            <div className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-floating border border-slate-200 py-1.5 z-50">
              <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase">Agent Status</div>
              {statuses.map((s) => (
                <button
                  key={s.value}
                  onClick={() => {
                    updateStatus(s.value);
                    setShowStatusMenu(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        s.value === 'online'
                          ? 'bg-emerald-500'
                          : s.value === 'away'
                          ? 'bg-amber-500'
                          : s.value === 'busy'
                          ? 'bg-rose-500'
                          : 'bg-slate-400'
                      }`}
                    />
                    <span>{s.label}</span>
                  </div>
                  {currentUser?.status === s.value && <Check className="w-3.5 h-3.5 text-[#165AC5]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifMenu(!showNotifMenu);
              setShowStatusMenu(false);
              setShowUserMenu(false);
            }}
            className="relative p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-[#165AC5] rounded-full ring-2 ring-white" />
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-floating border border-slate-200 overflow-hidden z-50">
              <div className="px-4 py-3 bg-[#F0F4F8] border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Notifications</span>
                <span className="text-[10px] text-slate-500">{notifications.length} updates</span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">No new notifications</div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="p-3 hover:bg-slate-50 text-xs transition">
                      <div className="font-semibold text-slate-800">{n.title}</div>
                      <div className="text-slate-500 text-[11px] mt-0.5">{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Active Role & User Switcher */}
        <div className="relative">
          <button
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowStatusMenu(false);
              setShowNotifMenu(false);
            }}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-[#F0F4F8] border border-transparent hover:border-slate-200 transition"
          >
            <img
              src={currentUser?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
              alt={currentUser?.name || 'Agent'}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-[#165AC5]/20"
            />
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold text-slate-900 leading-none">{currentUser?.name || 'Support Agent'}</div>
              <div className="text-[10px] font-medium text-[#165AC5] mt-0.5">
                {roleLabels[currentUser?.role || 'support_agent']}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-floating border border-slate-200 py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-100">
                <div className="text-xs font-bold text-slate-900">{currentUser?.name}</div>
                <div className="text-[11px] text-slate-500">{currentUser?.email}</div>
                <div className="text-[10px] inline-block mt-1 font-semibold text-[#165AC5] bg-[#E8F1FC] px-2 py-0.5 rounded-full">
                  Role: {roleLabels[currentUser?.role || 'support_agent']}
                </div>
              </div>

              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Switch User & Role (RBAC Demo)
              </div>
              <div className="max-h-60 overflow-y-auto">
                {users.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => {
                      loginAsUser(u.id);
                      setShowUserMenu(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-slate-50 transition ${
                      currentUser?.id === u.id ? 'bg-[#E8F1FC]/60' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={u.avatar_url} alt={u.name} className="w-6 h-6 rounded-full object-cover" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 truncate">{u.name}</div>
                        <div className="text-[10px] text-slate-500 capitalize">{roleLabels[u.role]}</div>
                      </div>
                    </div>
                    {currentUser?.id === u.id && <Check className="w-3.5 h-3.5 text-[#165AC5] flex-shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
