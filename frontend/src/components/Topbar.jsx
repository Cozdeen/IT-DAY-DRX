import {
  Bell, BellOff, Check, FileText,
  HardDrive, Keyboard, Laptop, Monitor,
  Package, Phone, Printer, Search, X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../contexts/AuthContext';

/* ── Breadcrumb map ─────────────────────────────────────────────── */
const CRUMBS = {
  '/dashboard':       ['Workspace',  'Dashboard'],
  '/assets':          ['Workspace',  'My Assets'],
  '/complaints':      ['Workspace',  'My Complaints'],
  '/complaints/new':  ['Workspace',  'File a Complaint'],
  '/admin':           ['Operations', 'Analytics'],
  '/admin/kanban':    ['Operations', 'Kanban Board'],
  '/admin/directory': ['Operations', 'Directory & Assets'],
  '/admin/reports':   ['Operations', 'PDF Reports'],
};

/* ── Module-level caches (persist across route changes) ─────────── */
let _notifCache = { data: null, ts: 0 };
let _assetCache = { data: null, ts: 0 };
const CACHE_TTL = 30_000;

/* ── Asset type icons ───────────────────────────────────────────── */
const ASSET_ICON = {
  LAPTOP: Laptop, MONITOR: Monitor, PHONE: Phone,
  PRINTER: Printer, KEYBOARD: Keyboard, DOCKING_STATION: HardDrive,
};
function AssetIcon({ type }) {
  const Icon = ASSET_ICON[type] ?? Package;
  return <Icon size={12} strokeWidth={1.5} className="flex-shrink-0 text-zinc-500 dark:text-zinc-400" />;
}

/* ── Inline status badge ────────────────────────────────────────── */
const STATUS_COLOR = {
  NEW:         'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  IN_REVIEW:   'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  IN_PROGRESS: 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  RESOLVED:    'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  CLOSED:      'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-500',
  REJECTED:    'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  ACTIVE:      'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  INACTIVE:    'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-500',
  MAINTENANCE: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
};
const STATUS_LABEL = {
  NEW: 'New', IN_REVIEW: 'In Review', IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved', CLOSED: 'Closed', REJECTED: 'Rejected',
  ACTIVE: 'Active', INACTIVE: 'Inactive', MAINTENANCE: 'Maintenance',
};
function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center px-1.5 py-px rounded text-[10px] font-medium leading-none ${STATUS_COLOR[status] ?? 'bg-zinc-100 text-zinc-500'}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

/* ── Notifications hook (unchanged logic) ───────────────────────── */
function useNotifications(user, isPrivileged) {
  const storageKey = `acm:notif-read:${user?.employeeId}`;
  const [complaints, setComplaints] = useState(() => _notifCache.data ?? []);

  useEffect(() => {
    const now = Date.now();
    if (_notifCache.data && now - _notifCache.ts < CACHE_TTL) return;
    api.get('/complaints').then(r => {
      const data = r.data?.items ?? r.data ?? [];
      _notifCache = { data, ts: Date.now() };
      setComplaints(data);
    }).catch(() => {});
  }, []);

  const notifs = isPrivileged
    ? complaints.filter(c => c.status === 'NEW' || c.priority === 'CRITICAL')
    : complaints.filter(c => c.submittedById === user?.employeeId && !['CLOSED', 'RESOLVED', 'REJECTED'].includes(c.status));

  const [readIds, setReadIds] = useState(() => {
    try { return new Set(JSON.parse(sessionStorage.getItem(storageKey) || '[]')); }
    catch { return new Set(); }
  });

  const markAllRead = () => {
    const all = new Set(notifs.map(n => n.complaintId));
    setReadIds(all);
    sessionStorage.setItem(storageKey, JSON.stringify([...all]));
  };

  const unreadCount = notifs.filter(n => !readIds.has(n.complaintId)).length;
  return { notifs, readIds, unreadCount, markAllRead };
}

/* ── timeAgo helper ─────────────────────────────────────────────── */
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/* ── Notification bell ──────────────────────────────────────────── */
function NotificationsBell({ user, isPrivileged }) {
  const [open, setOpen] = useState(false);
  const { notifs, readIds, unreadCount, markAllRead } = useNotifications(user, isPrivileged);
  const wrapRef  = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const handler = e => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="bell-wrap" ref={wrapRef}>
      <button
        className={`btn ghost icon bell-btn${open ? ' is-open' : ''}`}
        onClick={() => setOpen(o => !o)}
        title="Notifications"
      >
        <Bell size={15} strokeWidth={1.5} />
        {unreadCount > 0 && (
          <span className="bell-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-panel">
          <div className="notif-head">
            <div>
              <div className="notif-title">Notifications</div>
              <div className="notif-sub">{unreadCount} unread</div>
            </div>
            {unreadCount > 0 && (
              <button className="btn ghost sm" onClick={markAllRead} title="Mark all read">
                <Check size={12} /> Mark all read
              </button>
            )}
          </div>

          <div className="notif-list">
            {notifs.length === 0 ? (
              <div className="notif-empty">
                <BellOff size={22} strokeWidth={1.4} />
                <span>No notifications</span>
              </div>
            ) : notifs.slice(0, 20).map(n => {
              const isUnread = !readIds.has(n.complaintId);
              const isCrit   = n.priority === 'CRITICAL';
              return (
                <button
                  key={n.complaintId}
                  className={`notif-item${isUnread ? ' unread' : ''}${isCrit ? ' crit' : ''}`}
                  onClick={() => { navigate(`/complaints/${n.complaintId}`); setOpen(false); }}
                >
                  <div className="notif-item-row">
                    <span className="notif-id">#{n.complaintId}</span>
                    <span className={`pill st-${n.status}`} style={{ fontSize: 9.5, padding: '1px 6px' }}>
                      <span className="dot" />{n.status?.replace('_', ' ')}
                    </span>
                    {isUnread && <span className="notif-unread-dot" />}
                  </div>
                  <div className="notif-item-title">{n.title}</div>
                  <div className="notif-item-meta">
                    <span className="notif-verb">{n.priority} priority</span>
                    <span className="notif-time">{timeAgo(n.createdAt)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="notif-foot">
            <button className="btn ghost sm" onClick={() => setOpen(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Search dropdown ────────────────────────────────────────────── */
function SearchDropdown({ query, complaints, assets, isPrivileged, onClose }) {
  const navigate = useNavigate();
  const q = query.toLowerCase().trim();

  const matchComplaint = c => {
    const base =
      c.title?.toLowerCase().includes(q) ||
      c.assetTag?.toLowerCase().includes(q) ||
      c.assetName?.toLowerCase().includes(q);
    if (!isPrivileged) return base;
    return (
      base ||
      c.submittedByName?.toLowerCase().includes(q) ||
      c.departmentName?.toLowerCase().includes(q)
    );
  };

  const matchAsset = a =>
    a.name?.toLowerCase().includes(q) ||
    a.assetTag?.toLowerCase().includes(q) ||
    a.type?.toLowerCase().includes(q) ||
    a.assignedToName?.toLowerCase().includes(q);

  const filteredComplaints = complaints.filter(matchComplaint).slice(0, 5);
  const filteredAssets     = assets.filter(matchAsset).slice(0, 4);
  const hasResults = filteredComplaints.length > 0 || filteredAssets.length > 0;

  const go = path => {
    navigate(path);
    onClose();
  };

  return (
    <div className="search-dropdown">
      {!hasResults ? (
        <div className="search-empty">
          <FileText size={16} strokeWidth={1.4} />
          <span>No results for "<strong>{query}</strong>"</span>
        </div>
      ) : (
        <>
          {filteredComplaints.length > 0 && (
            <div className="search-group">
              <div className="search-group-label">Complaints</div>
              {filteredComplaints.map(c => (
                <button
                  key={c.complaintId}
                  className="search-item"
                  onClick={() => go(`/complaints/${c.complaintId}`)}
                >
                  <div className="search-item-main">
                    <span className="search-item-title">{c.title}</span>
                    <div className="search-item-meta">
                      <StatusBadge status={c.status} />
                      <span className="search-item-tag">{c.assetTag}</span>
                      {isPrivileged && c.submittedByName && (
                        <span className="search-item-by">{c.submittedByName}</span>
                      )}
                    </div>
                  </div>
                  <span className="search-item-id">#{c.complaintId}</span>
                </button>
              ))}
            </div>
          )}

          {filteredAssets.length > 0 && (
            <div className="search-group">
              <div className="search-group-label">Assets</div>
              {filteredAssets.map(a => (
                <button
                  key={a.assetId}
                  className="search-item"
                  onClick={() => go(isPrivileged ? '/admin/directory' : '/assets')}
                >
                  <AssetIcon type={a.type} />
                  <div className="search-item-main">
                    <span className="search-item-title">{a.name}</span>
                    <div className="search-item-meta">
                      <StatusBadge status={a.status} />
                      <span className="search-item-tag">{a.assetTag}</span>
                      {a.assignedToName && (
                        <span className="search-item-by">{a.assignedToName}</span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ── Main Topbar ────────────────────────────────────────────────── */
export default function Topbar({ search, setSearch }) {
  const { pathname } = useLocation();
  const { user, isPrivileged } = useAuth();

  const rawCrumb = CRUMBS[pathname] ?? (pathname.startsWith('/complaints/') ? ['Workspace', 'Complaint Detail'] : ['—']);
  const crumb = (pathname === '/complaints' && isPrivileged)
    ? [rawCrumb[0], 'All Complaints']
    : rawCrumb;

  /* ── Search data (complaints + assets) ─── */
  const [searchComplaints, setSearchComplaints] = useState(() => _notifCache.data ?? []);
  const [searchAssets,     setSearchAssets]     = useState(() => _assetCache.data ?? []);

  useEffect(() => {
    const now = Date.now();
    if (!_notifCache.data || now - _notifCache.ts >= CACHE_TTL) {
      api.get('/complaints').then(r => {
        const data = r.data?.items ?? r.data ?? [];
        _notifCache = { data, ts: Date.now() };
        setSearchComplaints(data);
      }).catch(() => {});
    }
    if (!_assetCache.data || now - _assetCache.ts >= CACHE_TTL) {
      api.get('/assets').then(r => {
        const data = r.data?.items ?? r.data ?? [];
        _assetCache = { data, ts: Date.now() };
        setSearchAssets(data);
      }).catch(() => {});
    }
  }, []);

  /* ── Click-outside + Escape to close search ─── */
  const searchRef = useRef(null);
  const inputRef  = useRef(null);
  const showDropdown = search.trim().length >= 1;

  useEffect(() => {
    if (!showDropdown) return;
    const onKey = e => { if (e.key === 'Escape') { setSearch(''); inputRef.current?.blur(); } };
    const onMouse = e => { if (searchRef.current && !searchRef.current.contains(e.target)) setSearch(''); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onMouse);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onMouse);
    };
  }, [showDropdown, setSearch]);

  return (
    <div className="topbar">
      <div className="crumbs">
        {crumb.map((part, i) => (
          <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {i > 0 && <span className="sep">/</span>}
            <span className={i === crumb.length - 1 ? 'here' : ''}>{part}</span>
          </span>
        ))}
        <span style={{ marginLeft: 16, display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: 10.5, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)' }}>
          <span className="live-dot" />
          Live
        </span>
      </div>

      <div className="topbar-right">
        {/* Search */}
        <div className="search-wrap" ref={searchRef}>
          <Search size={13} />
          <input
            ref={inputRef}
            className="search-input"
            placeholder={isPrivileged ? 'Search all complaints, assets…' : 'Search my complaints, assets…'}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search.length > 0 && (
            <button
              className="search-clear"
              onClick={() => { setSearch(''); inputRef.current?.focus(); }}
              title="Clear"
            >
              <X size={11} strokeWidth={2} />
            </button>
          )}
          {showDropdown && (
            <SearchDropdown
              query={search}
              complaints={searchComplaints}
              assets={searchAssets}
              isPrivileged={isPrivileged}
              onClose={() => setSearch('')}
            />
          )}
        </div>

        <NotificationsBell user={user} isPrivileged={isPrivileged} />
      </div>
    </div>
  );
}
