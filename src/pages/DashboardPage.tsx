import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Clock,
  CheckCircle,
  Smile,
  TrendingDown,
  Sparkles,
  Users,
  Radio,
  Plus,
  Zap,
  Filter,
  ShieldAlert,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Badge } from '../components/common/Badge.js';
import { api } from '../services/api.js';
import { useSocket } from '../context/SocketContext.js';
import { Conversation, User } from '../types/index.js';

interface DashboardPageProps {
  onNavigateToConversation: (convId: string) => void;
  onOpenSimulator: () => void;
  onNavigateToTab: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigateToConversation,
  onOpenSimulator,
  onNavigateToTab,
}) => {
  const { subscribe } = useSocket();
  const [timeRange, setTimeRange] = useState('7d');
  const [overviewData, setOverviewData] = useState<any>(null);
  const [activeConversations, setActiveConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const [overviewRes, convsRes] = await Promise.all([
        api.getAnalyticsOverview(),
        api.getConversations({ status: 'all' }),
      ]);
      if (overviewRes.success) setOverviewData(overviewRes);
      if (convsRes.success) setActiveConversations(convsRes.conversations.slice(0, 8));
    } catch (err) {
      console.error('[Dashboard] Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    const unsubMsg = subscribe('NEW_MESSAGE', () => fetchDashboardData());
    const unsubConv = subscribe('CONVERSATION_UPDATED', () => fetchDashboardData());
    const unsubAgent = subscribe('AGENT_STATUS_CHANGED', () => fetchDashboardData());

    return () => {
      unsubMsg();
      unsubConv();
      unsubAgent();
    };
  }, [subscribe]);

  const kpis = [
    {
      label: 'TOTAL RECORDS',
      value: overviewData?.kpi?.total_conversations?.value || '128',
      subtext: 'Recent attendance & conversations',
    },
    {
      label: 'OPEN NOW',
      value: overviewData?.kpi?.open_conversations?.value || '36',
      subtext: 'Active customer conversations',
    },
    {
      label: 'ACTIVE AGENTS',
      value: overviewData?.agents_summary?.filter((a: any) => a.status === 'online').length || '4',
      subtext: `${overviewData?.agents_summary?.length || 5} total in team`,
    },
    {
      label: 'TOTAL STAFF',
      value: overviewData?.agents_summary?.length || '5',
      subtext: '0 with email warning',
    },
    {
      label: 'RESOLVED TODAY',
      value: overviewData?.kpi?.resolved_today?.value || '24',
      subtext: 'Closed tickets & queries',
    },
    {
      label: 'AVG RESPONSE TIME',
      value: overviewData?.kpi?.avg_response_time?.value || '2m 45s',
      subtext: 'Across all WhatsApp channels',
    },
    {
      label: 'CUSTOMER SATISFACTION',
      value: overviewData?.kpi?.customer_satisfaction?.value || '4.9 / 5',
      subtext: 'Verified customer feedback',
    },
    {
      label: 'SLA COMPLIANCE',
      value: overviewData?.kpi?.sla_compliance?.value || '96.4%',
      subtext: 'Within resolution threshold',
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">Overview of WhatsApp support and team activity</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchDashboardData}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          <button
            onClick={onOpenSimulator}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#165AC5] hover:bg-[#124CA6] text-white rounded-xl text-xs font-bold shadow-md shadow-blue-900/10 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Simulate WhatsApp</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid (Matches screenshot card format) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.slice(0, 8).map((kpi, idx) => (
          <div
            key={idx}
            className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-subtle flex flex-col justify-between"
          >
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {kpi.label}
            </div>
            <div className="text-2xl font-bold text-slate-900 my-2">
              {kpi.value}
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              {kpi.subtext}
            </div>
          </div>
        ))}
      </div>

      {/* Main Content 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Recent Support Activity & Volume */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recent WhatsApp Conversations Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-subtle overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Recent WhatsApp Conversations</h2>
                <p className="text-xs text-slate-500">Latest customer support interactions from WhatsApp</p>
              </div>
              <button
                onClick={() => onNavigateToTab('conversations')}
                className="text-xs font-bold text-[#165AC5] hover:underline flex items-center gap-1"
              >
                <span>View Inbox</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F0F4F8] border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Assigned Agent</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeConversations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                        No conversations recorded yet. Use the WhatsApp Simulator to create one!
                      </td>
                    </tr>
                  ) : (
                    activeConversations.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50 transition">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-slate-900">{c.contact?.name || 'Customer'}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{c.contact?.phone || '+27 ...'}</div>
                        </td>
                        <td className="px-5 py-3.5 font-medium text-slate-600">
                          {c.category || 'General'}
                        </td>
                        <td className="px-5 py-3.5 text-slate-700">
                          {c.assigned_agent?.name || 'Unassigned'}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              c.status === 'open' || c.status === 'new'
                                ? 'bg-emerald-100 text-emerald-800'
                                : c.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {c.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => onNavigateToConversation(c.id)}
                            className="px-3 py-1 bg-[#E8F1FC] hover:bg-[#D3E4F9] text-[#165AC5] font-bold rounded-lg transition"
                          >
                            Open Chat
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Volume Chart */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-subtle">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Message Volume by Hour</h2>
                <p className="text-xs text-slate-500">Incoming vs Outgoing WhatsApp traffic today</p>
              </div>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={overviewData?.volume_by_hour || []}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorInc" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#165AC5" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#165AC5" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorOut" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#CBD5E1" />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} stroke="#CBD5E1" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#002D62',
                      border: 'none',
                      borderRadius: '12px',
                      color: '#ffffff',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="incoming"
                    name="Incoming"
                    stroke="#165AC5"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorInc)"
                  />
                  <Area
                    type="monotone"
                    dataKey="outgoing"
                    name="Outgoing"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorOut)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column (1 col): Active Support Agents & Team Scorecard */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-subtle p-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Support Team Roster</h2>
                <p className="text-xs text-slate-500">Live agent statuses and active workloads</p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 mt-2">
              {overviewData?.agents_summary?.map((agent: any) => (
                <div key={agent.id} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <img
                        src={agent.avatar_url}
                        alt={agent.name}
                        className="w-9 h-9 rounded-full object-cover ring-2 ring-slate-100"
                      />
                      <span
                        className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                          agent.status === 'online'
                            ? 'bg-emerald-500'
                            : agent.status === 'away'
                            ? 'bg-amber-500'
                            : agent.status === 'busy'
                            ? 'bg-rose-500'
                            : 'bg-slate-400'
                        }`}
                      />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{agent.name}</div>
                      <div className="text-[10px] text-slate-500 capitalize">{agent.role.replace('_', ' ')}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-bold text-[#165AC5]">{agent.active_conversations} active</div>
                    <div className="text-[10px] text-slate-400">Rating: {agent.customer_rating} ★</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
