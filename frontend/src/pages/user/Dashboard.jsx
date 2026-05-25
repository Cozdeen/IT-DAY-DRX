import {
  AlertTriangle, ArrowRight, CheckCircle2, Clock,
  HardDrive, Keyboard, Laptop, Monitor, Package,
  Phone, Plus, Printer,
} from 'lucide-react';
import { useMemo, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';

/* ── Constants ──────────────────────────────────────────── */
const PRIORITY_ORDER  = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const PRIORITY_COLOR  = { LOW: '#4b8da3', MEDIUM: '#b78119', HIGH: '#c2682d', CRITICAL: '#a82e1a' };
const PRIORITY_BG     = { LOW: '#e8f4f8', MEDIUM: '#fdf3dc', HIGH: '#faebd7', CRITICAL: '#fde8e4' };
const PRIORITY_BORDER = {
  LOW: 'border-l-sky-300', MEDIUM: 'border-l-amber-400',
  HIGH: 'border-l-orange-400', CRITICAL: 'border-l-red-500',
};

const STATUS_LABEL = {
  NEW: 'New', IN_REVIEW: 'In Review', IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved', CLOSED: 'Closed', REJECTED: 'Rejected',
};
const STATUS_DOT = {
  NEW: 'bg-zinc-400', IN_REVIEW: 'bg-amber-400', IN_PROGRESS: 'bg-blue-400',
  RESOLVED: 'bg-emerald-400', CLOSED: 'bg-zinc-300 dark:bg-zinc-600', REJECTED: 'bg-red-400',
};

const ASSET_ICON = {
  LAPTOP: Laptop, MONITOR: Monitor, PHONE: Phone,
  PRINTER: Printer, KEYBOARD: Keyboard, DOCKING_STATION: HardDrive,
};

const OPEN = new Set(['NEW', 'IN_REVIEW', 'IN_PROGRESS']);

/* ── Helpers ─────────────────────────────────────────────── */
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function todayLabel() {
  return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function daysOpen(dateStr) {
  const d = Math.floor((Date.now() - new Date(dateStr)) / 86_400_000);
  if (d === 0) return 'Today';
  if (d === 1) return '1 day';
  return `${d} days`;
}

function statusMessage(open, complaints) {
  if (open === 0) return 'All your complaints are resolved. Great job!';
  const critical = complaints.filter(c => OPEN.has(c.status) && c.priority === 'CRITICAL').length;
  if (critical > 0) return `${critical} critical complaint${critical > 1 ? 's' : ''} need${critical === 1 ? 's' : ''} immediate attention.`;
  return `You have ${open} open complaint${open > 1 ? 's' : ''} being tracked.`;
}

/* ── Sub-components ──────────────────────────────────────── */
function Skeleton({ className = '' }) {
  return <div className={`rounded-xl bg-zinc-100 dark:bg-zinc-800 animate-pulse ${className}`} />;
}

function KpiCard({ label, value, loading, accent }) {
  return (
    <div className="stat-card relative overflow-hidden">
      {accent && (
        <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: accent }} />
      )}
      {loading
        ? <Skeleton className="h-8 w-12 mb-1" />
        : <p className="text-3xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">{value}</p>
      }
      <p className="text-sm text-zinc-400 dark:text-zinc-500">{label}</p>
    </div>
  );
}

function AssetIcon({ type, size = 15 }) {
  const Icon = ASSET_ICON[type] ?? Package;
  return <Icon size={size} strokeWidth={1.5} className="text-zinc-400 dark:text-zinc-500" />;
}

/* ── Main ────────────────────────────────────────────────── */
export default function UserDashboard() {
  const { user }      = useAuth();
  const navigate      = useNavigate();
  const [assets,      setAssets]      = useState([]);
  const [complaints,  setComplaints]  = useState([]);
  const [loading,     setLoading]     = useState(true);

  useEffect(() => {
    Promise.all([api.get('/assets'), api.get('/complaints')])
      .then(([a, c]) => {
        setAssets(Array.isArray(a.data) ? a.data : (a.data?.items ?? []));
        setComplaints(Array.isArray(c.data) ? c.data : (c.data?.items ?? []));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const open     = complaints.filter(c => OPEN.has(c.status));
  const resolved = complaints.filter(c => ['RESOLVED', 'CLOSED'].includes(c.status));
  const recent   = complaints.filter(c => ['RESOLVED', 'CLOSED'].includes(c.status))
                             .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
                             .slice(0, 4);

  const sortedOpen = useMemo(
    () => [...open].sort((a, b) =>
      PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
      || new Date(a.createdAt) - new Date(b.createdAt)
    ),
    [open],
  );

  const assetComplaintCount = useMemo(() => {
    const map = {};
    complaints.forEach(c => {
      if (OPEN.has(c.status)) map[c.assetId] = (map[c.assetId] ?? 0) + 1;
    });
    return map;
  }, [complaints]);

  const allClear = !loading && open.length === 0;

  return (
    <div className="space-y-8">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1">
            {todayLabel()}
          </p>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
            {greeting()}, {user?.fullName?.split(' ')[0]}
          </h1>
          <p className="text-sm mt-1 flex items-center gap-1.5">
            {loading ? (
              <span className="text-zinc-400">Loading…</span>
            ) : allClear ? (
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircle2 size={13} strokeWidth={2} />
                All your complaints are resolved. Great job!
              </span>
            ) : (
              <span className={`flex items-center gap-1.5 font-medium
                ${open.some(c => c.priority === 'CRITICAL')
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-amber-600 dark:text-amber-400'}`}>
                <AlertTriangle size={13} strokeWidth={1.5} />
                {statusMessage(open.length, complaints)}
              </span>
            )}
          </p>
        </div>
        <Link to="/complaints/new" className="btn-primary flex-shrink-0">
          <Plus size={14} strokeWidth={1.5} /> File a Complaint
        </Link>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Assigned Assets"  value={assets.length}      loading={loading} />
        <KpiCard label="Total Complaints" value={complaints.length}   loading={loading} />
        <KpiCard label="Open"             value={open.length}         loading={loading}
          accent={open.length > 0 ? '#f59e0b' : undefined} />
        <KpiCard label="Resolved"         value={resolved.length}     loading={loading}
          accent={resolved.length > 0 ? '#10b981' : undefined} />
      </div>

      {/* ── Main two-column ── */}
      <div className="grid lg:grid-cols-5 gap-6">

        {/* Left — Open Complaints (dominant) */}
        <div className="lg:col-span-3">
          <div className="card p-5 h-full">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Open Complaints</h2>
                {!loading && open.length > 0 && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full
                                   bg-amber-50 dark:bg-amber-900/20
                                   text-amber-600 dark:text-amber-400 font-semibold">
                    {open.length}
                  </span>
                )}
              </div>
              <Link to="/complaints"
                className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300
                           flex items-center gap-1 transition-colors">
                All complaints <ArrowRight size={12} strokeWidth={1.5} />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16" />)}
              </div>
            ) : sortedOpen.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-900/20
                                flex items-center justify-center">
                  <CheckCircle2 size={22} strokeWidth={1.5} className="text-emerald-500" />
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">All clear!</p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                    No open complaints right now.
                  </p>
                </div>
                <Link to="/complaints/new" className="btn-secondary text-xs py-1.5 px-3 mt-1">
                  <Plus size={12} strokeWidth={1.5} /> File a complaint
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {sortedOpen.map(c => (
                  <button key={c.complaintId} onClick={() => navigate(`/complaints/${c.complaintId}`)}
                    className={`card border-l-4 ${PRIORITY_BORDER[c.priority] ?? 'border-l-zinc-200'}
                                w-full flex items-center gap-3 px-4 py-3
                                hover:shadow-md transition-all duration-150 text-left group`}>

                    {/* Priority dot */}
                    <span className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ background: PRIORITY_COLOR[c.priority] }} />

                    {/* Text */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 truncate
                                    group-hover:text-zinc-900 dark:group-hover:text-zinc-100">
                        {c.title}
                      </p>
                      <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                        {c.assetName} · {c.assetTag}
                      </p>
                    </div>

                    {/* Right badges */}
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <span className={`pill st-${c.status}`} style={{ fontSize: 10 }}>
                        <span className="dot" />{STATUS_LABEL[c.status]}
                      </span>
                      <span className="text-[10px] font-mono flex items-center gap-1
                                       text-zinc-400 dark:text-zinc-500">
                        <Clock size={9} strokeWidth={1.5} />
                        {daysOpen(c.createdAt)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right — Assets + Actions */}
        <div className="lg:col-span-2 flex flex-col gap-4">

          {/* My Assets */}
          <div className="card p-5 flex-1">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">My Assets</h2>
              <Link to="/assets"
                className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300
                           flex items-center gap-1 transition-colors">
                View all <ArrowRight size={12} strokeWidth={1.5} />
              </Link>
            </div>

            <div className="space-y-1">
              {loading
                ? [...Array(3)].map((_, i) => <Skeleton key={i} className="h-12" />)
                : assets.length === 0
                  ? <p className="text-sm text-zinc-400 text-center py-6">No assets assigned.</p>
                  : assets.map(a => {
                      const openCount = assetComplaintCount[a.assetId] ?? 0;
                      return (
                        <div key={a.assetId}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-xl
                                     hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors group">
                          {/* Icon */}
                          <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-zinc-800
                                          flex items-center justify-center flex-shrink-0 relative">
                            <AssetIcon type={a.type} />
                            {openCount > 0 && (
                              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full
                                               bg-red-500 text-white text-[9px] font-bold
                                               flex items-center justify-center leading-none">
                                {openCount}
                              </span>
                            )}
                          </div>
                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 truncate">{a.name}</p>
                            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 font-mono">{a.assetTag}</p>
                          </div>
                          {/* Status + action */}
                          <div className="flex flex-col items-end gap-1.5">
                            <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded
                              ${a.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-500'
                                : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                              {a.status}
                            </span>
                            <Link to={`/complaints/new?assetId=${a.assetId}`}
                              onClick={e => e.stopPropagation()}
                              className="text-[10px] text-zinc-400 hover:text-zinc-700
                                         dark:hover:text-zinc-300 transition-colors
                                         flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                              <Plus size={9} strokeWidth={2} /> Report
                            </Link>
                          </div>
                        </div>
                      );
                    })
              }
            </div>
          </div>

        </div>
      </div>

      {/* ── Recently Resolved ── */}
      {!loading && recent.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <CheckCircle2 size={14} strokeWidth={1.5} className="text-emerald-500" />
              Recently Resolved
            </h2>
            <Link to="/complaints"
              className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300
                         flex items-center gap-1 transition-colors">
              View all <ArrowRight size={12} strokeWidth={1.5} />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recent.map(c => (
              <button key={c.complaintId} onClick={() => navigate(`/complaints/${c.complaintId}`)}
                className="text-left p-3.5 rounded-xl border border-zinc-100 dark:border-zinc-800
                           hover:border-zinc-300 dark:hover:border-zinc-600
                           hover:bg-zinc-50 dark:hover:bg-zinc-800/50
                           transition-all group">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`pill st-${c.status}`} style={{ fontSize: 9.5 }}>
                    <span className="dot" />{STATUS_LABEL[c.status]}
                  </span>
                </div>
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 line-clamp-2
                               group-hover:text-zinc-900 dark:group-hover:text-zinc-100 leading-snug">
                  {c.title}
                </p>
                <p className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 mt-1.5">
                  {c.assetTag} · {new Date(c.updatedAt).toLocaleDateString('en-GB')}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
