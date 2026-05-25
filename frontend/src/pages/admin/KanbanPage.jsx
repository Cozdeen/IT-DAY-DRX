import { AlertCircle, ArrowLeft, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { notifyComplaintsChanged, onComplaintsChanged } from '../../api/dataSync';
import { useAuth } from '../../contexts/AuthContext';
import KanbanBoard from '../../components/KanbanBoard';

const VALID = {
  NEW:         ['IN_REVIEW', 'REJECTED'],
  IN_REVIEW:   ['IN_PROGRESS', 'REJECTED'],
  IN_PROGRESS: ['RESOLVED', 'REJECTED'],
  RESOLVED:    ['CLOSED'],
  CLOSED:      [],
  REJECTED:    [],
};

export default function KanbanPage() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [modal,      setModal]      = useState(null);
  const [comment,    setComment]    = useState('');
  const [processing, setProcessing] = useState(false);
  const [toast,      setToast]      = useState(null);

  const load = () => {
    setLoading(true);
    api.get('/complaints')
      .then(r => setComplaints(Array.isArray(r.data) ? r.data : (r.data?.items ?? [])))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    const unsubscribe = onComplaintsChanged(() => load());
    return unsubscribe;
  }, []);

  const showToast = (msg, type = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const onMove = (id, from, to) => {
    if (!(VALID[from] ?? []).includes(to)) {
      showToast(`Cannot move from ${from} to ${to}`, 'err');
      return;
    }
    setModal({ id, from, to });
    setComment('');
  };

  const confirm = async () => {
    setProcessing(true);
    const autoAssign = modal.from === 'NEW' && modal.to === 'IN_REVIEW';
    try {
      await api.patch(`/complaints/${modal.id}/status`, {
        newStatus:    modal.to,
        comment:      comment || null,
        assignedToId: autoAssign ? (user?.employeeId ?? null) : undefined,
        resolution:   null,
      });
      setComplaints(prev => prev.map(c =>
        c.complaintId === modal.id
          ? {
              ...c,
              status: modal.to,
              ...(autoAssign
                ? { assignedToId: user?.employeeId, assignedToName: user?.fullName ?? user?.name ?? 'You' }
                : {}),
            }
          : c,
      ));
      notifyComplaintsChanged({ complaintId: modal.id });
      showToast(
        autoAssign
          ? `Complaint #${modal.id} → In Review · assigned to you`
          : `Complaint #${modal.id} → ${modal.to.replace('_', ' ')}`,
      );
      setModal(null);
    } catch (err) {
      showToast(err.response?.data?.message ?? 'Update failed', 'err');
    } finally { setProcessing(false); }
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/admin" className="btn-secondary p-2">
            <ArrowLeft size={16} strokeWidth={1.5} />
          </Link>
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Kanban</h1>
            <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-0.5">
              Drag cards to change status
            </p>
          </div>
        </div>
        <button onClick={load} disabled={loading} className="btn-secondary">
          <RefreshCw size={14} strokeWidth={1.5} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Hint */}
      <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <AlertCircle size={12} strokeWidth={1.5} />
        Only valid workflow transitions are accepted. A confirmation modal appears before any change.
      </div>

      {/* Board */}
      {loading
        ? (
          <div className="flex gap-3 overflow-x-auto pb-4">
            {[...Array(6)].map((_, i) =>
              <div key={i} className="min-w-[252px] h-80 rounded-2xl bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
            )}
          </div>
        )
        : <KanbanBoard complaints={complaints} onStatusChange={onMove} />
      }

      {/* Confirm modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm z-50
                        flex items-center justify-center p-4">
          <div className="card w-full max-w-sm p-6 shadow-xl animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Confirm change</h3>
              <button onClick={() => setModal(null)}
                className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                <X size={14} strokeWidth={1.5} className="text-zinc-400" />
              </button>
            </div>

            {/* Transition pill */}
            <div className="flex items-center gap-2 text-xs mb-5 p-3
                            bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-100 dark:border-zinc-800">
              <span className="text-zinc-500 dark:text-zinc-400 font-mono">#{modal.id}</span>
              <span className="text-zinc-400 dark:text-zinc-500 mx-1">·</span>
              <span className="text-zinc-500 dark:text-zinc-400">{modal.from.replace('_', ' ')}</span>
              <span className="text-zinc-400 dark:text-zinc-500">→</span>
              <span className="font-medium text-zinc-800 dark:text-zinc-200">{modal.to.replace('_', ' ')}</span>
            </div>

            <div className="mb-5">
              <label className="label">Comment (optional)</label>
              <textarea value={comment} onChange={e => setComment(e.target.value)}
                className="input resize-none" rows={3}
                placeholder="Explain this status change…" />
            </div>

            <div className="flex justify-end gap-2">
              <button onClick={() => setModal(null)} className="btn-secondary" disabled={processing}>
                Cancel
              </button>
              <button onClick={confirm} disabled={processing} className="btn-primary">
                <CheckCircle2 size={14} strokeWidth={1.5} />
                {processing ? 'Updating…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2
                         px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white animate-fade-in
                         ${toast.type === 'err' ? 'bg-red-500' : 'bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900'}`}>
          {toast.type === 'err'
            ? <AlertCircle size={14} strokeWidth={1.5} />
            : <CheckCircle2 size={14} strokeWidth={1.5} />}
          {toast.msg}
        </div>
      )}
    </div>
  );
}
