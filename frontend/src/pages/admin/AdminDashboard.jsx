import { AlertTriangle, ArrowRight, CheckCircle2, Download, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar, BarChart, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import api from '../../api/client';
import { onComplaintsChanged } from '../../api/dataSync';
import { useAuth } from '../../contexts/AuthContext';

/* ── Color maps ──────────────────────────────────────────── */
const STATUS_COLOR = {
  NEW: '#a1a1aa', IN_REVIEW: '#d97706', IN_PROGRESS: '#3b82f6',
  RESOLVED: '#10b981', CLOSED: '#71717a', REJECTED: '#f87171',
};
const STATUS_LABEL = {
  NEW: 'New', IN_REVIEW: 'In Review', IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved', CLOSED: 'Closed', REJECTED: 'Rejected',
};
const STATUS_KEY = {
  NEW: 'new', IN_REVIEW: 'inReview', IN_PROGRESS: 'inProgress',
  RESOLVED: 'resolved', CLOSED: 'closed', REJECTED: 'rejected',
};
/* Distinct palette for up to 10 departments — each colour is visually separable */
const DEPT_PALETTE = [
  '#6366f1', // indigo
  '#f59e0b', // amber
  '#10b981', // emerald
  '#ef4444', // red
  '#3b82f6', // blue
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f97316', // orange
  '#8b5cf6', // violet
  '#84cc16', // lime
];
/** Returns a stable colour for a department — same name always gets the same hue */
function deptColor(name = '', index = 0) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return DEPT_PALETTE[h % DEPT_PALETTE.length] ?? DEPT_PALETTE[index % DEPT_PALETTE.length];
}

const PRIORITY_COLOR  = { LOW: '#4b8da3', MEDIUM: '#b78119', HIGH: '#c2682d', CRITICAL: '#a82e1a' };
const PRIORITY_BG     = { LOW: '#e8f4f8', MEDIUM: '#fdf3dc', HIGH: '#faebd7', CRITICAL: '#fde8e4' };
const PRIORITY_BORDER = { LOW: 'border-l-sky-300', MEDIUM: 'border-l-amber-400', HIGH: 'border-l-orange-400', CRITICAL: 'border-l-red-500' };
const PRIORITY_ORDER  = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const OPEN_STATUSES   = new Set(['NEW', 'IN_REVIEW', 'IN_PROGRESS']);

/* ── Helpers ─────────────────────────────────────────────── */
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/* ── Sub-components ──────────────────────────────────────── */
function Skeleton({ className = '' }) {
  return <div className={`rounded-xl bg-zinc-100 dark:bg-zinc-800 animate-pulse ${className}`} />;
}

const TooltipBox = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl
                    px-3 py-2 shadow-lg text-xs">
      <p className="font-medium text-zinc-900 dark:text-zinc-100">{payload[0].name}</p>
      <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">{payload[0].value} complaints</p>
    </div>
  );
};

function PriorityChip({ priority }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold font-mono tracking-wide"
          style={{ background: PRIORITY_BG[priority], color: PRIORITY_COLOR[priority] }}>
      {priority === 'CRITICAL' && <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: PRIORITY_COLOR[priority] }} />}
      {priority}
    </span>
  );
}

function StatusPill({ status }) {
  return <span className={`pill st-${status}`}><span className="dot" />{STATUS_LABEL[status]}</span>;
}

/* ── Main component ──────────────────────────────────────── */
export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [stats,         setStats]         = useState(null);
  const [complaints,    setComplaints]    = useState([]);
  const [statsLoading,  setStatsLoading]  = useState(true);
  const [listLoading,   setListLoading]   = useState(true);
  const [reportLoading, setReportLoading] = useState(false);
  const [lastRefresh,   setLastRefresh]   = useState(Date.now());
  const [refreshing,    setRefreshing]    = useState(false);

  const fetchAll = async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const [statsRes, listRes] = await Promise.all([
        api.get('/complaints/stats'),
        api.get('/complaints'),
      ]);
      setStats(statsRes.data);
      setComplaints(Array.isArray(listRes.data) ? listRes.data : (listRes.data?.items ?? []));
      setLastRefresh(Date.now());
    } finally {
      setStatsLoading(false);
      setListLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const intervalId = setInterval(() => fetchAll(), 30_000);
    const unsubscribe = onComplaintsChanged(() => fetchAll());
    return () => {
      clearInterval(intervalId);
      unsubscribe();
    };
  }, []);

  const download = async (status) => {
    setReportLoading(true);
    try {
      const res = await api.get(`/reports/pdf${status ? `?status=${status}` : ''}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      Object.assign(document.createElement('a'), { href: url, download: `report-${Date.now()}.pdf` }).click();
      URL.revokeObjectURL(url);
    } finally { setReportLoading(false); }
  };

  /* Derived data */
  const pieData = stats
    ? Object.entries(STATUS_LABEL)
        .map(([key, name]) => ({ key, name, value: stats[STATUS_KEY[key]] ?? 0 }))
        .filter(d => d.value > 0)
    : [];

  const barData = stats?.byDepartment?.map(d => ({ name: d.department, value: d.count })) ?? [];

  const kpis = stats ? [
    { label: 'Total',       value: stats.total },
    { label: 'Open',        value: (stats.new ?? 0) + (stats.inReview ?? 0) + (stats.inProgress ?? 0) },
    { label: 'Resolved',    value: (stats.resolved ?? 0) + (stats.closed ?? 0) },
    { label: 'In Progress', value: stats.inProgress ?? 0 },
  ] : [];

  const sortedComplaints = useMemo(
    () => [...complaints].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [complaints],
  );

  const urgentComplaints = useMemo(
    () => complaints
      .filter(c => OPEN_STATUSES.has(c.status) && (c.priority === 'CRITICAL' || c.priority === 'HIGH' || c.status === 'NEW'))
      .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 6),
    [complaints],
  );

  const myQueue = useMemo(
    () => complaints
      .filter(c => c.assignedToId === user?.employeeId)
      .sort((a, b) => {
        const aOpen = OPEN_STATUSES.has(a.status);
        const bOpen = OPEN_STATUSES.has(b.status);
        if (aOpen !== bOpen) return aOpen ? -1 : 1;
        return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
          || new Date(b.createdAt) - new Date(a.createdAt);
      }),
    [complaints, user],
  );

  const myOpenCount   = myQueue.filter(c => OPEN_STATUSES.has(c.status)).length;
  const myClosedCount = myQueue.filter(c => ['RESOLVED', 'CLOSED'].includes(c.status)).length;

  return (
    <div className="space-y-8">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Analytics</h1>
          <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-1">Complaint overview across all departments</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button onClick={() => fetchAll(true)} disabled={refreshing}
            className="btn-secondary p-2.5" title="Refresh data">
            <RefreshCw size={14} strokeWidth={1.5} className={refreshing ? 'animate-spin' : ''} />
          </button>
          <Link to="/admin/kanban" className="btn-secondary">Kanban</Link>
          <button onClick={() => download()} disabled={reportLoading} className="btn-primary">
            {reportLoading
              ? <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
              : <Download size={14} strokeWidth={1.5} />}
            Export PDF
          </button>
        </div>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statsLoading
          ? [...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)
          : kpis.map(({ label, value }) => (
              <div key={label} className="stat-card">
                <p className="text-3xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">{value}</p>
                <p className="text-sm text-zinc-400 dark:text-zinc-500">{label}</p>
              </div>
            ))
        }
      </div>

      {/* ── My Queue ── */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <Inbox size={16} strokeWidth={1.5} className="text-accent flex-shrink-0" style={{ color: 'var(--accent)' }} />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">My Queue</h2>
            {!listLoading && myQueue.length > 0 && (
              <div className="flex items-center gap-1.5">
                {myOpenCount > 0 && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full
                                   bg-amber-50 dark:bg-amber-900/20
                                   text-amber-600 dark:text-amber-400 font-semibold">
                    {myOpenCount} open
                  </span>
                )}
                {myClosedCount > 0 && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full
                                   bg-emerald-50 dark:bg-emerald-900/20
                                   text-emerald-600 dark:text-emerald-400 font-semibold">
                    {myClosedCount} resolved
                  </span>
                )}
              </div>
            )}
          </div>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
            Complaints assigned to you
          </span>
        </div>

        {listLoading ? (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14" />)}
          </div>
        ) : myQueue.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
            <div className="w-11 h-11 rounded-full bg-emerald-50 dark:bg-emerald-900/20
                            flex items-center justify-center">
              <CheckCircle2 size={20} strokeWidth={1.5} className="text-emerald-500" />
            </div>
            <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Nothing assigned to you</p>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              Use "Assign to me" on a complaint to pick it up
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 52 }}>#</th>
                  <th>Title</th>
                  <th>Asset</th>
                  <th>Department</th>
                  <th>Submitted by</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th style={{ width: 90 }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {myQueue.map(c => {
                  const isOpen = OPEN_STATUSES.has(c.status);
                  return (
                    <tr
                      key={c.complaintId}
                      onClick={() => navigate(`/complaints/${c.complaintId}`)}
                      className={`${c.priority === 'CRITICAL' && isOpen ? 'urgent-row' : ''}
                                  ${!isOpen ? 'opacity-60' : ''}`}
                    >
                      <td className="id">#{c.complaintId}</td>
                      <td>
                        <span className="font-medium text-zinc-800 dark:text-zinc-200 line-clamp-1 max-w-xs block">
                          {c.title}
                        </span>
                      </td>
                      <td><span className="mono">{c.assetTag}</span></td>
                      <td className="text-zinc-500 dark:text-zinc-400 text-[12.5px] whitespace-nowrap">
                        {c.departmentName}
                      </td>
                      <td className="text-zinc-500 dark:text-zinc-400 text-[12.5px] whitespace-nowrap">
                        {c.submittedByName}
                      </td>
                      <td><PriorityChip priority={c.priority} /></td>
                      <td><StatusPill status={c.status} /></td>
                      <td className="mono text-[11.5px] whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                        {new Date(c.createdAt).toLocaleDateString('en-GB')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Charts ── */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-6">Status distribution</h2>
          {statsLoading ? <Skeleton className="h-56" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%"
                     innerRadius={60} outerRadius={90}
                     paddingAngle={3} dataKey="value" nameKey="name" stroke="none">
                  {pieData.map(d => <Cell key={d.key} fill={STATUS_COLOR[d.key]} />)}
                </Pie>
                <Tooltip content={<TooltipBox />} />
              </PieChart>
            </ResponsiveContainer>
          )}
          {!statsLoading && (
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
              {pieData.map(d => (
                <div key={d.key} className="flex items-center gap-1.5 text-xs">
                  <span className="w-2 h-2 rounded-full" style={{ background: STATUS_COLOR[d.key] }} />
                  <span className="text-zinc-500 dark:text-zinc-400">{d.name}</span>
                  <span className="font-medium text-zinc-700 dark:text-zinc-300">{d.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-6">Complaints by department</h2>
          {statsLoading ? <Skeleton className="h-56" /> : (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={barData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<TooltipBox />} cursor={{ fill: 'rgba(0,0,0,0.03)' }} />
                  <Bar dataKey="value" name="Complaints" radius={[4, 4, 0, 0]} maxBarSize={48}>
                    {barData.map((d, i) => <Cell key={i} fill={deptColor(d.name, i)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              {barData.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
                  {barData.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs">
                      <span className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ background: deptColor(d.name, i) }} />
                      <span className="text-zinc-500 dark:text-zinc-400">{d.name}</span>
                      <span className="font-medium text-zinc-700 dark:text-zinc-300">{d.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Export by status ── */}
      <div className="card p-6">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Export by status</h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {Object.entries(STATUS_LABEL).map(([key, label]) => (
            <button key={key} onClick={() => download(key)} disabled={reportLoading}
              className="flex flex-col items-center gap-2 p-4 rounded-xl
                         border border-zinc-100 dark:border-zinc-800
                         hover:border-zinc-300 dark:hover:border-zinc-600
                         hover:bg-zinc-50 dark:hover:bg-zinc-800/50
                         transition-all group">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: STATUS_COLOR[key] }} />
              <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400
                               group-hover:text-zinc-900 dark:group-hover:text-zinc-200
                               text-center transition-colors">{label}</span>
              {!statsLoading && (
                <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                  {stats?.[STATUS_KEY[key]] ?? 0}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Requires Attention ── */}
      {!listLoading && urgentComplaints.length > 0 && (
        <div className="card p-6" style={{ borderLeft: '3px solid #ef4444' }}>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <AlertTriangle size={16} strokeWidth={1.5} className="text-red-500 flex-shrink-0" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Requires Attention</h2>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-red-50 dark:bg-red-900/20
                               text-red-600 dark:text-red-400 font-semibold">
                {urgentComplaints.length}
              </span>
            </div>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
              CRITICAL · HIGH · Unattended
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {urgentComplaints.map(c => (
              <button key={c.complaintId}
                onClick={() => navigate(`/complaints/${c.complaintId}`)}
                className={`card border-l-4 ${PRIORITY_BORDER[c.priority]} p-4 text-left
                            hover:shadow-md transition-all duration-150 w-full`}
                style={{ borderRadius: 12 }}>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <PriorityChip priority={c.priority} />
                  <StatusPill status={c.status} />
                </div>
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 leading-snug line-clamp-2 mb-2">
                  {c.title}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate font-mono">
                    {c.assetTag} · {c.departmentName}
                  </span>
                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500 flex-shrink-0">
                    {timeAgo(c.createdAt)}
                  </span>
                </div>
                {!c.assignedToId && (
                  <div className="mt-2 text-[10px] font-semibold text-amber-600 dark:text-amber-400
                                  tracking-wide uppercase">Unassigned</div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Recent Complaints table ── */}
      <div className="card flush">
        <div className="card-head">
          <div className="flex items-center gap-3">
            <span className="card-title">Recent Complaints</span>
            {!listLoading && (
              <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                {sortedComplaints.length} total · updated {timeAgo(lastRefresh)}
              </span>
            )}
          </div>
          <Link to="/admin/kanban" className="btn ghost sm">
            Kanban board <ArrowRight size={12} strokeWidth={1.5} />
          </Link>
        </div>

        {listLoading ? (
          <div className="p-6 space-y-3">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10" />)}
          </div>
        ) : sortedComplaints.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-sm text-zinc-400 dark:text-zinc-500">No complaints yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 52 }}>#</th>
                  <th>Title</th>
                  <th>Asset</th>
                  <th>Department</th>
                  <th>Submitted by</th>
                  <th>Assigned to</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th style={{ width: 90 }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {sortedComplaints.map((c, i) => (
                  <tr key={c.complaintId}
                    onClick={() => navigate(`/complaints/${c.complaintId}`)}
                    className={c.priority === 'CRITICAL' && OPEN_STATUSES.has(c.status) ? 'urgent-row' : ''}>
                    <td className="id">#{c.complaintId}</td>
                    <td>
                      <span className="font-medium text-zinc-800 dark:text-zinc-200 line-clamp-1 max-w-xs block">
                        {c.title}
                      </span>
                    </td>
                    <td>
                      <span className="mono">{c.assetTag}</span>
                    </td>
                    <td className="text-zinc-500 dark:text-zinc-400 text-[12.5px] whitespace-nowrap">
                      {c.departmentName}
                    </td>
                    <td className="text-zinc-500 dark:text-zinc-400 text-[12.5px] whitespace-nowrap">
                      {c.submittedByName}
                    </td>
                    <td className="text-zinc-500 dark:text-zinc-400 text-[12.5px] whitespace-nowrap">
                      {c.assignedToName ?? <span className="text-amber-600 dark:text-amber-400">Unassigned</span>}
                    </td>
                    <td>
                      <PriorityChip priority={c.priority} />
                    </td>
                    <td>
                      <StatusPill status={c.status} />
                    </td>
                    <td className="mono text-[11.5px] whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                      {new Date(c.createdAt).toLocaleDateString('en-GB')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
