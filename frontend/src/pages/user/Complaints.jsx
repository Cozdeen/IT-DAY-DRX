import { Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { onComplaintsChanged } from '../../api/dataSync';
import { useAuth } from '../../contexts/AuthContext';

const STATUS_DOT = {
  NEW: 'bg-zinc-400', IN_REVIEW: 'bg-amber-400', IN_PROGRESS: 'bg-blue-400',
  RESOLVED: 'bg-emerald-400', CLOSED: 'bg-zinc-200 dark:bg-zinc-700', REJECTED: 'bg-red-400',
};
const STATUS_LABEL = {
  NEW: 'New', IN_REVIEW: 'In Review', IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved', CLOSED: 'Closed', REJECTED: 'Rejected',
};
const PRIORITY_BORDER = {
  LOW: 'border-l-emerald-300', MEDIUM: 'border-l-amber-300',
  HIGH: 'border-l-orange-400', CRITICAL: 'border-l-red-500',
};

export default function Complaints() {
  const { isPrivileged } = useAuth();
  const [complaints,   setComplaints]   = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState('');
  const [status,       setStatus]       = useState('');
  const [priority,     setPriority]     = useState('');
  const [departments,  setDepartments]  = useState([]);
  const [departmentId, setDepartmentId] = useState('');

  useEffect(() => {
    if (!isPrivileged) return;
    api.get('/departments').then(r => setDepartments(r.data)).catch(() => {});
  }, [isPrivileged]);

  const serverStatus = isPrivileged ? status       : '';
  const serverDeptId = isPrivileged ? departmentId : '';

  const fetchComplaints = (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const params = {};
    if (serverStatus) params.status       = serverStatus;
    if (serverDeptId) params.departmentId = serverDeptId;
    api.get('/complaints', { params })
      .then(r => setComplaints(Array.isArray(r.data) ? r.data : (r.data?.items ?? [])))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchComplaints();
    const unsubscribe = onComplaintsChanged(() => fetchComplaints(false));
    return unsubscribe;
  }, [serverStatus, serverDeptId]);

  const filtered = complaints.filter(c => {
    const q = search.toLowerCase();
    if (isPrivileged) {
      return !q
        || (c.title ?? '').toLowerCase().includes(q)
        || (c.assetTag ?? '').toLowerCase().includes(q)
        || (c.submittedByName ?? '').toLowerCase().includes(q)
        || (c.departmentName ?? '').toLowerCase().includes(q);
    }
    return (!q || (c.title ?? '').toLowerCase().includes(q) || (c.assetTag ?? '').toLowerCase().includes(q))
        && (!status   || c.status   === status)
        && (!priority || c.priority === priority);
  });

  return (
    <div className="space-y-6">

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
            {isPrivileged ? 'All Complaints' : 'My Complaints'}
          </h1>
          <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-1">{complaints.length} total</p>
        </div>
        <Link to="/complaints/new" className="btn-primary flex-shrink-0">
          <Plus size={14} strokeWidth={1.5} /> New Complaint
        </Link>
      </div>

      {isPrivileged ? (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={14} strokeWidth={1.5}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by title, asset tag, user or department…"
              className="input" style={{ paddingLeft: '2.25rem' }} />
          </div>
          <select value={status} onChange={e => setStatus(e.target.value)} className="input sm:w-40">
            <option value="">All statuses</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={departmentId} onChange={e => setDepartmentId(e.target.value)} className="input sm:w-44">
            <option value="">All departments</option>
            {departments.map(d => <option key={d.departmentId} value={d.departmentId}>{d.name}</option>)}
          </select>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={14} strokeWidth={1.5}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by title or asset tag…"
              className="input" style={{ paddingLeft: '2.25rem' }} />
          </div>
          <select value={status} onChange={e => setStatus(e.target.value)} className="input sm:w-40">
            <option value="">All statuses</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={priority} onChange={e => setPriority(e.target.value)} className="input sm:w-36">
            <option value="">All priorities</option>
            {['LOW','MEDIUM','HIGH','CRITICAL'].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) =>
            <div key={i} className="h-16 rounded-xl bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(c => (
            <Link key={c.complaintId} to={`/complaints/${c.complaintId}`}
              className={`card border-l-4 ${PRIORITY_BORDER[c.priority] ?? 'border-l-zinc-200'}
                          flex items-center gap-4 px-4 py-3.5
                          hover:shadow-md transition-all duration-150 group block`}>

              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_DOT[c.status] ?? 'bg-zinc-300'}`} />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                    #{c.complaintId}
                  </span>
                  <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 truncate
                                group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
                    {c.title}
                  </p>
                </div>
                <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                  {c.assetName} · {c.departmentName}
                  {isPrivileged && c.submittedByName && <> · {c.submittedByName}</>}
                </p>
              </div>

              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                  {STATUS_LABEL[c.status]}
                </span>
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  {c.priority}
                </span>
                <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
                  {new Date(c.createdAt).toLocaleDateString('en-GB')}
                </span>
              </div>
            </Link>
          ))}

          {filtered.length === 0 && (
            <div className="card text-center py-20">
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">No complaints found</p>
              <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">Adjust filters or create a new complaint</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
