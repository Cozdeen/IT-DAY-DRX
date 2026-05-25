import { AlertCircle, ChevronDown, ChevronUp, Monitor, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';

const TYPE_EMOJI = {
  LAPTOP: '💻', MONITOR: '🖥️', PHONE: '📱',
  PRINTER: '🖨️', KEYBOARD: '⌨️', DOCKING_STATION: '🔌',
};

const STATUS_STYLE = {
  ACTIVE:      'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-500',
  INACTIVE:    'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400',
  MAINTENANCE: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-500',
  RETIRED:     'bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-400',
};

const COMPLAINT_STATUS_STYLE = {
  NEW:         'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  IN_REVIEW:   'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  IN_PROGRESS: 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  RESOLVED:    'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  CLOSED:      'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-500',
  REJECTED:    'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};
const COMPLAINT_STATUS_LABEL = {
  NEW: 'New', IN_REVIEW: 'In Review', IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved', CLOSED: 'Closed', REJECTED: 'Rejected',
};

const PRIORITY_DOT = {
  CRITICAL: 'bg-red-500',
  HIGH:     'bg-orange-400',
  MEDIUM:   'bg-amber-400',
  LOW:      'bg-blue-400',
};

export default function Assets() {
  const { user } = useAuth();
  const [assets,     setAssets]     = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState('');
  const [status,     setStatus]     = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/assets'),
      api.get('/complaints'),
    ]).then(([aRes, cRes]) => {
      setAssets(aRes.data ?? []);
      setComplaints(cRes.data?.items ?? cRes.data ?? []);
    }).finally(() => setLoading(false));
  }, []);

  const filtered = assets.filter(a => {
    const q = search.toLowerCase();
    return (!q || a.name.toLowerCase().includes(q) || a.assetTag.toLowerCase().includes(q))
        && (!status || a.status === status);
  });

  const complaintsByAsset = assetId =>
    complaints
      .filter(c => c.assetId === assetId && c.submittedById === user?.employeeId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const toggle = (assetId, hasHistory) => {
    if (!hasHistory) return;
    setExpandedId(prev => (prev === assetId ? null : assetId));
  };

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">My Assets</h1>
        <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-1">{assets.length} assets assigned to you</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={14} strokeWidth={1.5}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or asset tag…"
            className="input" style={{ paddingLeft: '2.25rem' }} />
        </div>
        <select value={status} onChange={e => setStatus(e.target.value)} className="input sm:w-40">
          <option value="">All statuses</option>
          {['ACTIVE','INACTIVE','MAINTENANCE','RETIRED'].map(s =>
            <option key={s} value={s}>{s}</option>
          )}
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) =>
            <div key={i} className="h-48 rounded-2xl bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {filtered.map(a => {
            const assetComplaints = complaintsByAsset(a.assetId);
            const hasHistory      = assetComplaints.length > 0;
            const isExpanded      = expandedId === a.assetId;
            const myOpenCount     = assetComplaints.filter(c =>
              ['NEW', 'IN_REVIEW', 'IN_PROGRESS'].includes(c.status)).length;

            return (
              <div
                key={a.assetId}
                onClick={() => toggle(a.assetId, hasHistory)}
                className={`card p-5 transition-all duration-200
                  ${hasHistory ? 'cursor-pointer select-none' : ''}
                  ${isExpanded
                    ? 'ring-2 ring-zinc-200 dark:ring-zinc-700 shadow-md'
                    : hasHistory ? 'hover:shadow-md hover:ring-1 hover:ring-zinc-200 dark:hover:ring-zinc-700' : ''}`}
              >
                {/* Header row */}
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-zinc-50 dark:bg-zinc-800
                                  flex items-center justify-center text-xl">
                    {TYPE_EMOJI[a.type] ?? '📦'}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-medium px-2 py-1 rounded-lg ${STATUS_STYLE[a.status] ?? ''}`}>
                      {a.status}
                    </span>
                    {hasHistory && (
                      <span className="text-zinc-500 dark:text-zinc-400">
                        {isExpanded
                          ? <ChevronUp size={15} strokeWidth={1.5} />
                          : <ChevronDown size={15} strokeWidth={1.5} />}
                      </span>
                    )}
                  </div>
                </div>

                {/* Name */}
                <h3 className="font-medium text-zinc-900 dark:text-zinc-100 truncate transition-colors">
                  {a.name}
                </h3>
                <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5 mb-4">{a.type}</p>

                {/* Details */}
                <div className="space-y-1.5 text-xs">
                  {[
                    { k: 'Tag',        v: a.assetTag,      mono: true },
                    { k: 'S/N',        v: a.serialNumber,  mono: true },
                    { k: 'Purchased',  v: a.purchaseDate ? new Date(a.purchaseDate).toLocaleDateString('en-GB') : null },
                    { k: 'Department', v: a.departmentName },
                  ].filter(r => r.v).map(({ k, v, mono }) => (
                    <div key={k} className="flex justify-between gap-2">
                      <span className="text-zinc-500 dark:text-zinc-400">{k}</span>
                      <span className={`text-zinc-700 dark:text-zinc-300 text-right truncate max-w-[60%] ${mono ? 'font-mono' : ''}`}>
                        {v}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Open complaints badge (only when collapsed) */}
                {!isExpanded && myOpenCount > 0 && (
                  <div className="mt-4 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-500
                                  bg-amber-50 dark:bg-amber-900/20 rounded-lg px-2.5 py-1.5">
                    <AlertCircle size={11} strokeWidth={1.5} />
                    {myOpenCount} open complaint{myOpenCount > 1 ? 's' : ''} · click to view
                  </div>
                )}

                {/* No open complaints hint */}
                {!isExpanded && hasHistory && myOpenCount === 0 && (
                  <div className="mt-4 text-[10px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                    <ChevronDown size={10} strokeWidth={1.5} />
                    {assetComplaints.length} complaint{assetComplaints.length > 1 ? 's' : ''} in history
                  </div>
                )}

                {/* Expanded complaint history */}
                {isExpanded && (
                  <div
                    className="mt-4 border-t border-zinc-100 dark:border-zinc-800 pt-4"
                    onClick={e => e.stopPropagation()}
                  >
                    <p className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400
                                  uppercase tracking-widest mb-3">
                      Complaint history · {assetComplaints.length}
                    </p>
                    <div className="space-y-2">
                      {assetComplaints.map(c => (
                        <Link
                          key={c.complaintId}
                          to={`/complaints/${c.complaintId}`}
                          className="flex items-start gap-2.5 p-2.5 rounded-lg
                                     bg-zinc-50 dark:bg-zinc-800/60
                                     hover:bg-zinc-100 dark:hover:bg-zinc-800
                                     transition-colors group"
                        >
                          {/* Priority dot */}
                          <span className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${PRIORITY_DOT[c.priority] ?? 'bg-zinc-300'}`} />

                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200
                                         truncate group-hover:text-zinc-900 dark:group-hover:text-zinc-100
                                         leading-snug">
                              {c.title}
                            </p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span className={`inline-flex items-center px-1.5 py-px rounded
                                               text-[10px] font-medium leading-none
                                               ${COMPLAINT_STATUS_STYLE[c.status] ?? ''}`}>
                                {COMPLAINT_STATUS_LABEL[c.status] ?? c.status}
                              </span>
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                {new Date(c.createdAt).toLocaleDateString('en-GB')}
                              </span>
                            </div>
                          </div>

                          <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono flex-shrink-0 mt-0.5">
                            #{c.complaintId}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="col-span-full text-center py-20">
              <Monitor size={32} strokeWidth={1.5} className="mx-auto mb-3 text-zinc-400 dark:text-zinc-600" />
              <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">No assets found</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-1">Try adjusting your filters</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
