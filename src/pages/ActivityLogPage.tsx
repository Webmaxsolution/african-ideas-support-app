import React, { useState, useEffect } from 'react';
import { ClipboardList, Search, Filter, Clock, User, Shield, ArrowRight } from 'lucide-react';
import { Badge } from '../components/common/Badge.js';
import { api } from '../services/api.js';
import { useSocket } from '../context/SocketContext.js';
import { ActivityLog } from '../types/index.js';

export const ActivityLogPage: React.FC = () => {
  const { subscribe } = useSocket();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');

  const fetchLogs = async () => {
    try {
      const res = await api.getActivityLogs({
        entity_type: entityFilter !== 'all' ? entityFilter : undefined,
        search,
      });
      if (res.success) setLogs(res.logs);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [entityFilter, search]);

  useEffect(() => {
    const unsub = subscribe('NEW_MESSAGE', () => fetchLogs());
    const unsubConv = subscribe('CONVERSATION_UPDATED', () => fetchLogs());
    return () => {
      unsub();
      unsubConv();
    };
  }, [subscribe]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">System Audit &amp; Activity Log</h1>
        <p className="text-xs text-slate-500 mt-1">
          Complete chronological record of all team assignments, status transitions, SLA changes, and WhatsApp deliveries.
        </p>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-subtle">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit trail by description or user..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {['all', 'conversation', 'message', 'ticket', 'agent', 'settings', 'whatsapp'].map((ent) => (
            <button
              key={ent}
              onClick={() => setEntityFilter(ent)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition capitalize whitespace-nowrap ${
                entityFilter === ent
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {ent}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Timeline */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle divide-y divide-slate-100 overflow-hidden">
        {logs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">No activity logs found.</div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="p-4 hover:bg-slate-50 transition flex items-start gap-3.5">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 flex-shrink-0 mt-0.5">
                <Clock className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{log.user_name}</span>
                    <Badge variant="info" size="sm">
                      {log.action}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {new Date(log.created_at).toLocaleString('en-ZA')}
                  </span>
                </div>

                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{log.description}</p>

                {log.metadata && (
                  <div className="mt-2 p-2 bg-slate-50 rounded-lg text-[10px] font-mono text-slate-500 max-w-xl">
                    {JSON.stringify(log.metadata)}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
