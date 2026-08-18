import React, { useState, useEffect } from 'react';
import { ShieldCheck, Plus, Smile, Clock, CheckCircle2, MessageSquare, Edit2 } from 'lucide-react';
import { Badge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { useAuth } from '../context/AuthContext.js';
import { useSocket } from '../context/SocketContext.js';
import { User, AgentStatus } from '../types/index.js';

export const TeamPage: React.FC = () => {
  const { currentUser, isManager, isSuperAdmin } = useAuth();
  const { subscribe } = useSocket();
  const { success, error } = useToast();

  const [agents, setAgents] = useState<User[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<User['role']>('support_agent');
  const [department, setDepartment] = useState('Customer Care & WhatsApp');

  const fetchAgents = async () => {
    try {
      const res = await api.getAgents();
      if (res.success) setAgents(res.agents);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  useEffect(() => {
    const unsub = subscribe('AGENT_STATUS_CHANGED', () => fetchAgents());
    return () => unsub();
  }, [subscribe]);

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;
    try {
      const res = await api.createAgent({ name, email, role, department });
      if (res.success) {
        setShowAddModal(false);
        setName('');
        setEmail('');
        success('Team Member Added', `${name} invited to support team`);
        fetchAgents();
      }
    } catch (err: any) {
      error('Failed to add agent', err.message);
    }
  };

  const handleStatusToggle = async (agentId: string, status: AgentStatus) => {
    try {
      await api.updateAgent(agentId, { status });
      success('Status Updated', `Agent status changed to ${status}`);
      fetchAgents();
    } catch (err: any) {
      error('Status update failed', err.message);
    }
  };

  const statusVariantMap: Record<AgentStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
    online: 'success',
    away: 'warning',
    busy: 'danger',
    offline: 'neutral',
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Support Team &amp; Specialists</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage agents, assign workloads, monitor availability statuses, and review ratings.
          </p>
        </div>

        {isManager && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-emerald-700/20"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Team Member</span>
          </button>
        )}
      </div>

      {/* Agents Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {agents.map((ag) => {
          const isMe = currentUser?.id === ag.id;

          return (
            <div
              key={ag.id}
              className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-subtle hover:shadow-card transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <img
                        src={ag.avatar_url}
                        alt={ag.name}
                        className="w-12 h-12 rounded-full object-cover ring-2 ring-emerald-500/20"
                      />
                      <span
                        className={`w-3 h-3 rounded-full absolute bottom-0 right-0 ring-2 ring-white ${
                          ag.status === 'online'
                            ? 'bg-emerald-500'
                            : ag.status === 'away'
                            ? 'bg-amber-500'
                            : ag.status === 'busy'
                            ? 'bg-rose-500'
                            : 'bg-slate-400'
                        }`}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-bold text-slate-900">{ag.name}</h3>
                        {isMe && <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-bold">You</span>}
                      </div>
                      <div className="text-xs text-slate-500">{ag.email}</div>
                    </div>
                  </div>

                  <Badge variant={statusVariantMap[ag.status]} size="sm">
                    {ag.status.toUpperCase()}
                  </Badge>
                </div>

                <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 mb-4">
                  <span className="text-slate-400 font-medium">Department: </span>
                  <span className="font-semibold text-slate-800">{ag.department || 'Support'}</span>
                </div>

                {/* Scorecards */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs py-2 border-y border-slate-100 mb-4">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-400">Active</div>
                    <div className="text-sm font-black text-slate-900 mt-0.5">{ag.active_conversations}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-400">Resolved</div>
                    <div className="text-sm font-black text-emerald-600 mt-0.5">{ag.resolved_conversations}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-400">Rating</div>
                    <div className="text-sm font-black text-purple-600 mt-0.5">{ag.customer_rating} ★</div>
                  </div>
                </div>
              </div>

              {/* Status Switcher (for Manager or Self) */}
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-500 font-medium">Role: <strong className="text-slate-700 capitalize">{ag.role.replace('_', ' ')}</strong></span>
                <select
                  value={ag.status}
                  onChange={(e) => handleStatusToggle(ag.id, e.target.value as any)}
                  className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="online">Set Online</option>
                  <option value="away">Set Away</option>
                  <option value="busy">Set Busy</option>
                  <option value="offline">Set Offline</option>
                </select>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Agent Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Support Agent"
        subtitle="Invite a specialist to the African Ideas support desk"
      >
        <form onSubmit={handleCreateAgent} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              placeholder="e.g. Nomvula Khumalo"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              placeholder="nomvula@africanideas.co.za"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role (RBAC)</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              >
                <option value="support_agent">Support Agent</option>
                <option value="support_manager">Support Manager</option>
                <option value="super_admin">Super Admin</option>
                <option value="viewer">Viewer (Read Only)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              >
                <option value="Customer Care & WhatsApp">Customer Care & WhatsApp</option>
                <option value="Billing & Subscriptions">Billing & Subscriptions</option>
                <option value="Technical Operations">Technical Operations</option>
                <option value="Integration & API Support">Integration & API Support</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md"
            >
              Create Agent
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
