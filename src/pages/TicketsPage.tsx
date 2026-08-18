import React, { useState, useEffect } from 'react';
import {
  Ticket as TicketIcon,
  Search,
  Plus,
  AlertTriangle,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { Badge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { useAuth } from '../context/AuthContext.js';
import { useSocket } from '../context/SocketContext.js';
import { Ticket, Contact, User } from '../types/index.js';

export const TicketsPage: React.FC = () => {
  const { currentUser, users } = useAuth();
  const { subscribe } = useSocket();
  const { success, error } = useToast();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contactId, setContactId] = useState('');
  const [category, setCategory] = useState('Technical Support');
  const [priority, setPriority] = useState('high');
  const [assignedAgentId, setAssignedAgentId] = useState('');

  const fetchTickets = async () => {
    try {
      const res = await api.getTickets({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        priority: priorityFilter !== 'all' ? priorityFilter : undefined,
      });
      if (res.success) setTickets(res.tickets);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTickets();
    api.getContacts().then((res) => {
      if (res.success) setContacts(res.contacts);
    });
  }, [statusFilter, priorityFilter]);

  useEffect(() => {
    const unsub = subscribe('TICKET_UPDATED', () => fetchTickets());
    return () => unsub();
  }, [subscribe]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactId || !title) return;
    try {
      const res = await api.createTicket({
        contact_id: contactId,
        title,
        description,
        category: category as any,
        priority: priority as any,
        assigned_agent_id: assignedAgentId || currentUser?.id,
      });
      if (res.success) {
        setShowCreateModal(false);
        setTitle('');
        setDescription('');
        success('Ticket Logged', `Ticket ${res.ticket.ticket_number} created with SLA timer`);
        fetchTickets();
      }
    } catch (err: any) {
      error('Failed to create ticket', err.message);
    }
  };

  const handleStatusChange = async (ticketId: string, status: Ticket['status']) => {
    try {
      await api.updateTicket(ticketId, { status, user_name: currentUser?.name });
      success('Ticket Updated', `Status changed to ${status.toUpperCase()}`);
      fetchTickets();
    } catch (err: any) {
      error('Update failed', err.message);
    }
  };

  const priorityBadgeVariant: Record<string, 'danger' | 'warning' | 'info' | 'neutral'> = {
    urgent: 'danger',
    high: 'warning',
    medium: 'info',
    low: 'neutral',
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Support Tickets & SLA Engine</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track technical support issues, resolution targets, and SLA breach timelines.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-emerald-700/20"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create New Ticket</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-subtle">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {['all', 'open', 'in_progress', 'resolved', 'closed'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition uppercase ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Priority:</span>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-1 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Tickets List Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">Ticket Number & Title</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Priority</th>
                <th className="px-5 py-3.5">SLA Target Due</th>
                <th className="px-5 py-3.5">Assigned Agent</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.map((t) => {
                const isBreached = t.is_sla_breached || (t.sla_due_at && new Date(t.sla_due_at) < new Date() && t.status !== 'resolved');

                return (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-4">
                      <div className="font-mono font-bold text-emerald-800 text-xs">{t.ticket_number}</div>
                      <div className="font-semibold text-slate-900 mt-0.5 max-w-sm">{t.title}</div>
                      {t.description && <div className="text-[11px] text-slate-500 truncate max-w-sm">{t.description}</div>}
                    </td>

                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{t.contact?.name || 'Customer'}</div>
                      <div className="text-[11px] text-slate-500">{t.contact?.company}</div>
                    </td>

                    <td className="px-5 py-4">
                      <Badge variant="neutral" size="sm">
                        {t.category}
                      </Badge>
                    </td>

                    <td className="px-5 py-4">
                      <Badge variant={priorityBadgeVariant[t.priority] || 'neutral'} size="sm">
                        {t.priority.toUpperCase()}
                      </Badge>
                    </td>

                    <td className="px-5 py-4">
                      {isBreached ? (
                        <div className="flex items-center gap-1.5 text-rose-600 font-bold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>SLA Breached</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{t.sla_due_at ? new Date(t.sla_due_at).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' }) : 'Standard'}</span>
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-800">{t.assigned_agent?.name || 'Unassigned'}</div>
                      <div className="text-[10px] text-slate-400">{t.assigned_agent?.department}</div>
                    </td>

                    <td className="px-5 py-4">
                      <select
                        value={t.status}
                        onChange={(e) => handleStatusChange(t.id, e.target.value as any)}
                        className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-800 outline-none"
                      >
                        <option value="open">OPEN</option>
                        <option value="in_progress">IN PROGRESS</option>
                        <option value="waiting_on_customer">WAITING</option>
                        <option value="resolved">RESOLVED</option>
                        <option value="closed">CLOSED</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Ticket Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Support Ticket"
        subtitle="Log an issue with automatic SLA threshold monitoring"
      >
        <form onSubmit={handleCreateTicket} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Customer</label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              required
            >
              <option value="">Select customer...</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} - {c.company} ({c.phone})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ticket Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              placeholder="e.g. Cloud Webhook SSL Handshake Interruption"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              >
                <option value="Technical Support">Technical Support</option>
                <option value="Billing">Billing</option>
                <option value="Account">Account</option>
                <option value="Orders">Orders</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Complaint">Complaint</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              >
                <option value="urgent">Urgent (&lt; 2h SLA)</option>
                <option value="high">High (&lt; 6h SLA)</option>
                <option value="medium">Medium (Standard)</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Agent</label>
            <select
              value={assignedAgentId}
              onChange={(e) => setAssignedAgentId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
            >
              <option value="">Auto-assign (Least Active)</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              placeholder="Detailed description of the issue..."
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md"
            >
              Create Ticket
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
