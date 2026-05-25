import { AlertCircle, ArrowLeft, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../api/client';

const PRIORITIES = [
  { value: 'LOW',      label: 'Low',      desc: 'Minor, no urgency' },
  { value: 'MEDIUM',   label: 'Medium',   desc: 'Workaround exists' },
  { value: 'HIGH',     label: 'High',     desc: 'Impacts productivity' },
  { value: 'CRITICAL', label: 'Critical', desc: 'Work stopped' },
];

const PRIORITY_ACTIVE = {
  LOW:      'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-900/10',
  MEDIUM:   'border-amber-400   bg-amber-50/50   dark:bg-amber-900/10',
  HIGH:     'border-orange-400  bg-orange-50/50  dark:bg-orange-900/10',
  CRITICAL: 'border-red-500     bg-red-50/50     dark:bg-red-900/10',
};

export default function NewComplaint() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefilledAssetId = searchParams.get('assetId') ?? '';

  const [assets,     setAssets]     = useState([]);
  const [form,       setForm]       = useState({ title: '', description: '', priority: 'MEDIUM', assetId: prefilledAssetId });
  const [error,      setError]      = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/assets')
      .then(r => {
        const list = Array.isArray(r.data) ? r.data : (r.data?.items ?? []);
        setAssets(list.filter(a => a.status !== 'RETIRED'));
      })
      .catch(() => {});
  }, []);

  const set = field => e => setForm(f => ({ ...f, [field]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (!form.assetId) { setError('Please select an asset.'); return; }
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/complaints', { ...form, assetId: +form.assetId });
      navigate(`/complaints/${data.complaintId}`);
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to submit.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">

      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary p-2">
          <ArrowLeft size={16} strokeWidth={1.5} />
        </button>
        <div>
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">New Complaint</h1>
          <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-0.5">Report an issue with one of your assets</p>
        </div>
      </div>

      <form onSubmit={submit} className="card p-6 space-y-6">

        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20
                          border border-red-100 dark:border-red-900/40 rounded-xl
                          text-red-600 dark:text-red-400 text-sm">
            <AlertCircle size={14} strokeWidth={1.5} />
            {error}
          </div>
        )}

        {/* Asset */}
        <div>
          <label className="label">Asset</label>
          <select value={form.assetId} onChange={set('assetId')} className="input" required>
            <option value="">Select an asset…</option>
            {assets.map(a => (
              <option key={a.assetId} value={a.assetId}>
                {a.name} ({a.assetTag})
              </option>
            ))}
          </select>
        </div>

        {/* Title */}
        <div>
          <label className="label">Title</label>
          <input value={form.title} onChange={set('title')}
            className="input" placeholder="Brief description of the issue"
            required maxLength={300} />
        </div>

        {/* Description */}
        <div>
          <label className="label">Description</label>
          <textarea value={form.description} onChange={set('description')}
            className="input resize-none" rows={5}
            placeholder="When did it start? Steps to reproduce. Impact on your work…"
            required maxLength={2000} />
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 text-right mt-1">
            {form.description.length} / 2000
          </p>
        </div>

        {/* Priority */}
        <div>
          <label className="label">Priority</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PRIORITIES.map(p => (
              <label key={p.value}
                className={`cursor-pointer p-3 rounded-xl border-2 transition-all
                  ${form.priority === p.value
                    ? PRIORITY_ACTIVE[p.value]
                    : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600'}`}>
                <input type="radio" name="priority" value={p.value}
                  checked={form.priority === p.value} onChange={set('priority')}
                  className="sr-only" />
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{p.label}</p>
                <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-0.5 leading-tight">{p.desc}</p>
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            <Send size={14} strokeWidth={1.5} />
            {submitting ? 'Submitting…' : 'Submit'}
          </button>
        </div>
      </form>
    </div>
  );
}
