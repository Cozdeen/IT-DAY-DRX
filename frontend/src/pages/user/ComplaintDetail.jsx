import { ArrowLeft, ChevronRight, FileText, Lock, Paperclip, Send, Upload, UserCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../api/client';
import { notifyComplaintsChanged } from '../../api/dataSync';
import { useAuth } from '../../contexts/AuthContext';
import ComplaintTimeline from '../../components/ComplaintTimeline';

const ALLOWED_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
]);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

function fmtSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const STATUS_DOT = {
  NEW: 'bg-zinc-400', IN_REVIEW: 'bg-amber-400', IN_PROGRESS: 'bg-blue-400',
  RESOLVED: 'bg-emerald-400', CLOSED: 'bg-zinc-300 dark:bg-zinc-600', REJECTED: 'bg-red-400',
};
const STATUS_LABEL = {
  NEW: 'New', IN_REVIEW: 'In Review', IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved', CLOSED: 'Closed', REJECTED: 'Rejected',
};
const PRIORITY_LABEL = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', CRITICAL: 'Critical' };

function MetaRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 border-b border-zinc-50 dark:border-zinc-800/60 last:border-0">
      <span className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-medium">
        {label}
      </span>
      <span className="text-sm text-zinc-800 dark:text-zinc-200">{value ?? '—'}</span>
    </div>
  );
}

export default function ComplaintDetail() {
  const { id }                   = useParams();
  const navigate                 = useNavigate();
  const { user, isPrivileged }   = useAuth();
  const [complaint, setComplaint] = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [comment,      setComment]      = useState('');
  const [internal,     setInternal]     = useState(false);
  const [sending,      setSending]      = useState(false);
  const [uploading,    setUploading]    = useState(false);
  const [uploadErr,    setUploadErr]    = useState('');
  const [assigning,    setAssigning]    = useState(false);
  const fileRef = useRef(null);

  const load = () =>
    api.get(`/complaints/${id}`).then(r => setComplaint(r.data)).finally(() => setLoading(false));

  useEffect(() => { load(); }, [id]);

  const OPEN_STATUSES = new Set(['NEW', 'IN_REVIEW', 'IN_PROGRESS']);

  const TRANSITIONS = {
    NEW:         [{ value: 'IN_REVIEW', label: 'Move to In Review' }, { value: 'REJECTED', label: 'Reject' }],
    IN_REVIEW:   [{ value: 'IN_PROGRESS', label: 'Mark In Progress' }, { value: 'REJECTED', label: 'Reject' }],
    IN_PROGRESS: [{ value: 'RESOLVED', label: 'Mark Resolved' }, { value: 'REJECTED', label: 'Reject' }],
    RESOLVED:    [{ value: 'CLOSED', label: 'Close complaint' }],
    CLOSED:      [],
    REJECTED:    [],
  };

  const [assignErr,      setAssignErr]      = useState('');
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusComment,  setStatusComment]  = useState('');
  const [resolution,     setResolution]     = useState('');
  const [statusErr,      setStatusErr]      = useState('');

  const updateStatus = async (newStatus) => {
    setStatusUpdating(true);
    setStatusErr('');
    try {
      await api.patch(`/complaints/${id}/status`, {
        newStatus,
        comment:    statusComment.trim() || undefined,
        resolution: newStatus === 'RESOLVED' ? resolution.trim() || undefined : undefined,
      });
      notifyComplaintsChanged({ complaintId: +id });
      setStatusComment('');
      setResolution('');
      load();
    } catch (err) {
      setStatusErr(err.response?.data?.message ?? 'Status update failed.');
    } finally {
      setStatusUpdating(false);
    }
  };

  const assignToMe = async () => {
    setAssigning(true);
    setAssignErr('');
    try {
      await api.patch(`/complaints/${id}/status`, {
        newStatus:    complaint.status,
        assignedToId: user?.employeeId,
        comment:      null,
        resolution:   null,
      });
      notifyComplaintsChanged({ complaintId: +id });
      await load();
    } catch (err) {
      setAssignErr(err.response?.data?.message ?? 'Assignment failed. Please try again.');
    } finally {
      setAssigning(false);
    }
  };

  const sendComment = async () => {
    if (!comment.trim()) return;
    setSending(true);
    try { await api.post(`/complaints/${id}/comments`, { content: comment, isInternal: internal }); setComment(''); load(); }
    finally { setSending(false); }
  };

  const uploadFile = async e => {
    const file = e.target.files?.[0];
    if (!fileRef.current) return;
    fileRef.current.value = '';
    if (!file) return;
    setUploadErr('');
    if (!ALLOWED_TYPES.has(file.type)) {
      setUploadErr('Type not allowed. Use images, PDF, Word, Excel, or plain text.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setUploadErr(`File too large (${fmtSize(file.size)}). Maximum is 10 MB.`);
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      await api.post(`/complaints/${id}/attachments`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      load();
    } catch (err) {
      setUploadErr(err.response?.data?.message ?? 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const downloadAttachment = attachmentId => {
    const token = localStorage.getItem('token');
    fetch(`/api/complaints/${id}/attachments/${attachmentId}/download`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.blob())
      .then(blob => {
        const url  = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href  = url;
        link.download = '';
        link.click();
        URL.revokeObjectURL(url);
      })
      .catch(() => setUploadErr('Download failed.'));
  };

  if (loading) return (
    <div className="max-w-4xl mx-auto space-y-4">
      {[...Array(3)].map((_, i) =>
        <div key={i} className="h-36 rounded-2xl bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
      )}
    </div>
  );
  if (!complaint) return <p className="text-center py-20 text-zinc-400">Not found.</p>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-start gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary p-2 mt-0.5 flex-shrink-0">
          <ArrowLeft size={16} strokeWidth={1.5} />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
              #{complaint.complaintId}
            </span>
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${STATUS_DOT[complaint.status]}`} />
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                {STATUS_LABEL[complaint.status]}
              </span>
            </div>
            <span className="text-xs text-zinc-400 dark:text-zinc-500">·</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {PRIORITY_LABEL[complaint.priority]}
            </span>
          </div>
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
            {complaint.title}
          </h1>
          <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-1">
            Submitted by {complaint.submittedByName} · {new Date(complaint.createdAt).toLocaleDateString('en-GB')}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">

        {/* Main */}
        <div className="lg:col-span-2 space-y-4">

          {/* Description */}
          <div className="card p-5">
            <h2 className="section-title mb-3">Description</h2>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
              {complaint.description}
            </p>
          </div>

          {/* Attachments */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="section-title flex items-center gap-1.5">
                <Paperclip size={13} strokeWidth={1.5} />
                Attachments
                {complaint.attachments?.length > 0 && (
                  <span className="text-zinc-400 font-normal">· {complaint.attachments.length}</span>
                )}
              </h2>
              <label className={`btn-secondary text-xs py-1 px-2.5 flex items-center gap-1.5 cursor-pointer select-none${uploading ? ' opacity-50 pointer-events-none' : ''}`}>
                <Upload size={12} strokeWidth={1.5} />
                {uploading ? 'Uploading…' : 'Attach file'}
                <input
                  ref={fileRef}
                  type="file"
                  className="sr-only"
                  onChange={uploadFile}
                  accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                />
              </label>
            </div>

            {uploadErr && (
              <div className="flex items-center justify-between gap-2 mb-3 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40 text-red-600 dark:text-red-400 text-xs">
                <span>{uploadErr}</span>
                <button onClick={() => setUploadErr('')}><X size={12} /></button>
              </div>
            )}

            {complaint.attachments?.length === 0 && !uploading && (
              <p className="text-xs text-zinc-400 dark:text-zinc-500 py-2">No attachments yet.</p>
            )}

            <div className="space-y-1.5">
              {complaint.attachments?.map(a => (
                <button
                  key={a.attachmentId}
                  onClick={() => downloadAttachment(a.attachmentId)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors text-left group"
                >
                  <FileText size={15} strokeWidth={1.5} className="flex-shrink-0 text-zinc-400 dark:text-zinc-500" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 truncate group-hover:text-zinc-900 dark:group-hover:text-zinc-100">
                      {a.fileName}
                    </p>
                    <p className="text-[10px] text-zinc-400 dark:text-zinc-500">
                      {fmtSize(a.fileSize)} · {a.uploadedByName} · {new Date(a.uploadedAt).toLocaleDateString('en-GB')}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Resolution */}
          {complaint.resolution && (
            <div className="card p-5 border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-900/10">
              <h2 className="section-title mb-3 text-emerald-600 dark:text-emerald-500">Resolution</h2>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {complaint.resolution}
              </p>
            </div>
          )}

          {/* Comments */}
          <div className="card p-5">
            <h2 className="section-title mb-4">
              Comments {complaint.comments?.length > 0 && `· ${complaint.comments.length}`}
            </h2>

            <div className="space-y-3 mb-4">
              {complaint.comments?.map(c => (
                <div key={c.commentId}
                  className={`p-3.5 rounded-xl text-sm
                    ${c.isInternal
                      ? 'bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30'
                      : 'bg-zinc-50 dark:bg-zinc-800/50'}`}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="font-medium text-zinc-800 dark:text-zinc-200 text-xs">
                      {c.authorName}
                    </span>
                    {c.isInternal && (
                      <span className="flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-500">
                        <Lock size={9} strokeWidth={1.5} /> Internal
                      </span>
                    )}
                    <span className="ml-auto text-[10px] text-zinc-400 dark:text-zinc-500">
                      {new Date(c.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">{c.content}</p>
                </div>
              ))}

              {complaint.comments?.length === 0 && (
                <p className="text-sm text-zinc-400 dark:text-zinc-500 py-3">No comments yet.</p>
              )}
            </div>

            {/* Add comment */}
            <div className="border-t border-zinc-100 dark:border-zinc-800 pt-4 space-y-3">
              <textarea value={comment} onChange={e => setComment(e.target.value)}
                className="input resize-none" rows={3} placeholder="Write a comment…" />
              <div className="flex items-center justify-between">
                {isPrivileged && (
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input type="checkbox" checked={internal}
                      onChange={e => setInternal(e.target.checked)}
                      className="rounded border-zinc-300 dark:border-zinc-600" />
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">Internal note</span>
                  </label>
                )}
                <div className="ml-auto">
                  <button onClick={sendComment}
                    disabled={sending || !comment.trim()}
                    className="btn-primary py-1.5 px-3 text-xs">
                    <Send size={12} strokeWidth={1.5} />
                    {sending ? 'Sending…' : 'Send'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Meta */}
          <div className="card p-5">
            <h2 className="section-title mb-1">Details</h2>
            <div>
              <MetaRow label="Asset"       value={`${complaint.assetName} (${complaint.assetTag})`} />
              <MetaRow label="Type"        value={complaint.assetType} />
              <MetaRow label="Department"  value={complaint.departmentName} />
              <MetaRow label="Assigned to" value={complaint.assignedToName ?? 'Unassigned'} />
            {isPrivileged && OPEN_STATUSES.has(complaint.status) && (
              <div className="pt-2 pb-1 space-y-1.5">
                {assignErr && (
                  <div className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg
                                  bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-[11px]">
                    <span>{assignErr}</span>
                    <button onClick={() => setAssignErr('')}><X size={10} /></button>
                  </div>
                )}
                {complaint.assignedToId === user?.employeeId ? (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg
                                  bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400
                                  text-xs font-medium">
                    <UserCheck size={12} strokeWidth={1.5} />
                    Assigned to you
                  </div>
                ) : complaint.assignedToId ? (
                  <div className="space-y-1.5">
                    <p className="text-[10px] text-zinc-400 dark:text-zinc-500 px-1">
                      Currently assigned to <span className="font-medium text-zinc-600 dark:text-zinc-400">{complaint.assignedToName}</span>
                    </p>
                    <button onClick={assignToMe} disabled={assigning}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg
                                 border border-amber-200 dark:border-amber-800/60
                                 hover:border-amber-500 dark:hover:border-amber-500
                                 hover:bg-amber-500 hover:text-white
                                 text-amber-600 dark:text-amber-400
                                 text-xs font-medium transition-all duration-150
                                 disabled:opacity-50 disabled:cursor-not-allowed">
                      <UserCheck size={12} strokeWidth={1.5} />
                      {assigning ? 'Reassigning…' : 'Reassign to me'}
                    </button>
                  </div>
                ) : (
                  <button onClick={assignToMe} disabled={assigning}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg
                               border border-zinc-200 dark:border-zinc-700
                               hover:border-zinc-900 dark:hover:border-zinc-400
                               hover:bg-zinc-900 dark:hover:bg-zinc-100
                               hover:text-white dark:hover:text-zinc-900
                               text-zinc-600 dark:text-zinc-400
                               text-xs font-medium transition-all duration-150
                               disabled:opacity-50 disabled:cursor-not-allowed">
                    <UserCheck size={12} strokeWidth={1.5} />
                    {assigning ? 'Assigning…' : 'Assign to me'}
                  </button>
                )}
              </div>
            )}
              <MetaRow label="Created"     value={new Date(complaint.createdAt).toLocaleDateString('en-GB')} />
              {complaint.resolvedAt && (
                <MetaRow label="Resolved"  value={new Date(complaint.resolvedAt).toLocaleDateString('en-GB')} />
              )}
            </div>
          </div>

          {/* Status update — privileged only, only when transitions exist */}
          {isPrivileged && TRANSITIONS[complaint.status]?.length > 0 && (
            <div className="card p-5">
              <h2 className="section-title mb-3">Update Status</h2>

              {statusErr && (
                <div className="flex items-center justify-between gap-2 mb-3 px-3 py-2 rounded-lg
                                bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40
                                text-red-600 dark:text-red-400 text-xs">
                  <span>{statusErr}</span>
                  <button onClick={() => setStatusErr('')}><X size={12} /></button>
                </div>
              )}

              {/* Resolution field (only when moving to RESOLVED) */}
              {complaint.status === 'IN_PROGRESS' && (
                <textarea
                  value={resolution}
                  onChange={e => setResolution(e.target.value)}
                  className="input resize-none mb-2 text-xs"
                  rows={2}
                  placeholder="Resolution summary (required when resolving)…"
                />
              )}

              <textarea
                value={statusComment}
                onChange={e => setStatusComment(e.target.value)}
                className="input resize-none mb-3 text-xs"
                rows={2}
                placeholder="Add a note for this status change…"
              />

              <div className="space-y-1.5">
                {TRANSITIONS[complaint.status].map(t => {
                  const isReject  = t.value === 'REJECTED';
                  const isResolve = t.value === 'RESOLVED';
                  return (
                    <button
                      key={t.value}
                      disabled={statusUpdating || (isResolve && !resolution.trim())}
                      onClick={() => updateStatus(t.value)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg
                                  border text-xs font-medium transition-all duration-150
                                  disabled:opacity-40 disabled:cursor-not-allowed
                                  ${isReject
                                    ? 'border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white hover:border-red-600'
                                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-900 dark:hover:bg-zinc-100 hover:text-white dark:hover:text-zinc-900 hover:border-zinc-900 dark:hover:border-zinc-100'}`}
                    >
                      <span>{statusUpdating ? 'Updating…' : t.label}</span>
                      <ChevronRight size={12} strokeWidth={1.5} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Timeline */}
          <div className="card p-5">
            <h2 className="section-title mb-5">Timeline</h2>
            <ComplaintTimeline workflows={complaint.workflows} />
          </div>
        </div>
      </div>
    </div>
  );
}
