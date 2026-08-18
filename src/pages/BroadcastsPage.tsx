import React, { useState, useEffect } from 'react';
import { Radio, Plus, Send, CheckCircle2, AlertCircle, Clock, Users, BarChart2 } from 'lucide-react';
import { Badge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { useAuth } from '../context/AuthContext.js';
import { Broadcast, WhatsAppTemplate } from '../types/index.js';

export const BroadcastsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { success, error } = useToast();

  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [showModal, setShowModal] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [templateName, setTemplateName] = useState('order_status_update');
  const [targetAudience, setTargetAudience] = useState('All Active Clients (South Africa)');
  const [recipientCount, setRecipientCount] = useState(150);
  const [scheduleNow, setScheduleNow] = useState(true);

  const fetchBroadcasts = async () => {
    try {
      const [bcRes, tplRes] = await Promise.all([api.getBroadcasts(), api.getWhatsAppTemplates()]);
      if (bcRes.success) setBroadcasts(bcRes.broadcasts);
      if (tplRes.success) setTemplates(tplRes.templates);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchBroadcasts();
  }, []);

  const handleCreateBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !templateName) return;
    try {
      const res = await api.createBroadcast({
        name,
        template_name: templateName,
        target_audience: targetAudience,
        recipient_count: recipientCount,
        schedule_now: scheduleNow,
        user_name: currentUser?.name,
      });

      if (res.success) {
        setShowModal(false);
        setName('');
        success('Broadcast Launched', `Campaign "${name}" queued to ${recipientCount} contacts via WhatsApp Cloud API`);
        fetchBroadcasts();
      }
    } catch (err: any) {
      error('Broadcast failed', err.message);
    }
  };

  const statusVariantMap: Record<string, 'success' | 'warning' | 'info' | 'neutral'> = {
    completed: 'success',
    scheduled: 'info',
    sending: 'warning',
    draft: 'neutral',
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">WhatsApp Broadcast Campaigns</h1>
          <p className="text-xs text-slate-500 mt-1">
            Send bulk WhatsApp notifications, system maintenance announcements, and promotional updates.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-emerald-700/20"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Broadcast Campaign</span>
        </button>
      </div>

      {/* Broadcasts Cards / Table */}
      <div className="grid grid-cols-1 gap-4">
        {broadcasts.map((bc) => {
          const deliveryRate = bc.recipient_count > 0 ? Math.round((bc.delivered_count / bc.recipient_count) * 100) : 0;
          const readRate = bc.delivered_count > 0 ? Math.round((bc.read_count / bc.delivered_count) * 100) : 0;

          return (
            <div
              key={bc.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle hover:shadow-card transition flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-sm font-bold text-slate-900 truncate">{bc.name}</h3>
                  <Badge variant={statusVariantMap[bc.status] || 'neutral'} size="sm">
                    {bc.status.toUpperCase()}
                  </Badge>
                </div>

                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                  <span>Template: <strong className="text-slate-700 font-mono">{bc.template_name}</strong></span>
                  <span>•</span>
                  <span>Audience: <strong className="text-slate-700">{bc.target_audience}</strong></span>
                  <span>•</span>
                  <span>Date: {new Date(bc.scheduled_at || bc.created_at).toLocaleString('en-ZA')}</span>
                </div>
              </div>

              {/* Delivery Stats Bar */}
              <div className="flex items-center gap-6 text-xs flex-shrink-0 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="text-center">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Recipients</div>
                  <div className="text-sm font-black text-slate-900">{bc.recipient_count}</div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Delivered</div>
                  <div className="text-sm font-black text-emerald-600">
                    {bc.delivered_count} <span className="text-[10px] font-normal">({deliveryRate}%)</span>
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Read</div>
                  <div className="text-sm font-black text-sky-600">
                    {bc.read_count} <span className="text-[10px] font-normal">({readRate}%)</span>
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Failed</div>
                  <div className="text-sm font-black text-rose-600">{bc.failed_count}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compose Broadcast Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Compose WhatsApp Broadcast"
        subtitle="Queue high-throughput WhatsApp template messages to customer segments"
      >
        <form onSubmit={handleCreateBroadcast} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              placeholder="e.g. Q3 System Maintenance Alert"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Cloud Template</label>
            <select
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none font-mono"
            >
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.name}>
                  {tpl.name} ({tpl.status} - {tpl.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Audience Segment</label>
            <select
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
            >
              <option value="All Active Clients (South Africa)">All Active Clients (South Africa)</option>
              <option value="Enterprise & FinTech Tags">Enterprise &amp; FinTech Tags</option>
              <option value="Recent Support Contacts (Last 30 Days)">Recent Support Contacts (Last 30 Days)</option>
              <option value="Retail Outlets (Gauteng Region)">Retail Outlets (Gauteng Region)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Recipients</label>
            <input
              type="number"
              value={recipientCount}
              onChange={(e) => setRecipientCount(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              min={1}
              max={10000}
            />
          </div>

          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 leading-relaxed">
            Broadcast messages will be dispatched via Meta Cloud API batch worker queue to avoid rate limits.
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md"
            >
              Send Broadcast Now
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
