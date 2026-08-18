import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Clock,
  CheckCircle,
  Smile,
  ShieldAlert,
  Download,
  Calendar,
  Filter,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../services/api.js';

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [dateRange, setDateRange] = useState('30d');

  useEffect(() => {
    api.getAnalyticsOverview().then((res) => {
      if (res.success) setData(res);
    });
  }, [dateRange]);

  const resolutionDistribution = data?.resolution_distribution || [
    { range: '< 5 min', count: 42 },
    { range: '5-15 min', count: 54 },
    { range: '15-30 min', count: 21 },
    { range: '30-60 min', count: 8 },
    { range: '> 1 hour', count: 3 },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Support & Agent Analytics</h1>
          <p className="text-xs text-slate-500 mt-1">
            Performance metrics, resolution time distributions, and WhatsApp delivery health.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 outline-none shadow-sm"
          >
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>

          <button
            onClick={() => alert('Exporting analytics CSV report...')}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Top 4 Performance Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="text-xs font-medium text-slate-500">First Response Time SLA</div>
          <div className="text-2xl font-black text-slate-900 mt-2">1m 48s</div>
          <div className="text-[11px] font-semibold text-emerald-600 mt-1">98.2% within SLA target</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="text-xs font-medium text-slate-500">Average Resolution Time</div>
          <div className="text-2xl font-black text-slate-900 mt-2">14m 20s</div>
          <div className="text-[11px] font-semibold text-emerald-600 mt-1">↓ 8% faster than last period</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="text-xs font-medium text-slate-500">Overall SLA Compliance</div>
          <div className="text-2xl font-black text-emerald-600 mt-2">96.4%</div>
          <div className="text-[11px] font-semibold text-slate-500 mt-1">3 breaches recorded this week</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="text-xs font-medium text-slate-500">Customer Satisfaction (CSAT)</div>
          <div className="text-2xl font-black text-purple-600 mt-2">4.8 / 5.0</div>
          <div className="text-[11px] font-semibold text-emerald-600 mt-1">Based on 312 client ratings</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Resolution Time Breakdown Bar Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900">Resolution Time Distribution</h2>
            <p className="text-xs text-slate-500">Number of tickets closed within time brackets</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resolutionDistribution}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="range" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderRadius: '12px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* WhatsApp Deliverability Health */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900">WhatsApp Delivery Health &amp; Funnel</h2>
            <p className="text-xs text-slate-500">Meta Cloud API webhook message delivery and read receipts</p>
          </div>

          <div className="space-y-4 py-2">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-slate-700">Delivered Messages</span>
                <span className="text-slate-900">99.2% (932 / 940)</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div className="bg-emerald-500 h-2.5 rounded-full" style={{ width: '99.2%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-slate-700">Read Receipts</span>
                <span className="text-slate-900">88.6% (825 / 932)</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div className="bg-sky-500 h-2.5 rounded-full" style={{ width: '88.6%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-slate-700">Template Approval Rate</span>
                <span className="text-slate-900">100% (3 / 3 active templates approved)</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div className="bg-teal-500 h-2.5 rounded-full" style={{ width: '100%' }} />
              </div>
            </div>
          </div>

          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 font-medium">
            Meta Cloud API Webhook webhook cluster is performing in green status with average latency under 120ms.
          </div>
        </div>
      </div>

      {/* Agent Performance Scorecard Table (Section 28 Agent KPIs) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Agent Performance &amp; SLA Leaderboard</h2>
          <p className="text-xs text-slate-500">Key metrics by support specialist</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">Support Agent</th>
                <th className="px-5 py-3.5">Active Convs</th>
                <th className="px-5 py-3.5">Resolved Convs</th>
                <th className="px-5 py-3.5">Avg Response Time</th>
                <th className="px-5 py-3.5">Customer Rating</th>
                <th className="px-5 py-3.5">SLA Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.agents_summary || []).map((ag: any) => (
                <tr key={ag.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <img src={ag.avatar_url} alt={ag.name} className="w-8 h-8 rounded-full object-cover" />
                      <div>
                        <div className="font-bold text-slate-900">{ag.name}</div>
                        <div className="text-[11px] text-slate-500 capitalize">{ag.role.replace('_', ' ')}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-bold text-slate-900">{ag.active_conversations}</td>
                  <td className="px-5 py-4 font-semibold text-emerald-600">{ag.resolved_conversations}</td>
                  <td className="px-5 py-4 font-mono text-slate-700">{Math.floor(ag.avg_response_time_sec / 60)}m {ag.avg_response_time_sec % 60}s</td>
                  <td className="px-5 py-4">
                    <div className="font-bold text-purple-700">{ag.customer_rating} / 5.0</div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="font-bold text-emerald-600">{ag.sla_compliance}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
