import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';

const REPORT_DEFS = [
  {
    id: 'open',
    name: 'Open complaints report',
    desc: 'All currently unresolved complaints across all departments, grouped by status and priority.',
    params: {},
    icon: '📋',
  },
  {
    id: 'new',
    name: 'New — awaiting triage',
    desc: 'Complaints with status NEW that have not yet been reviewed or assigned.',
    params: { status: 'NEW' },
    icon: '🔵',
  },
  {
    id: 'inReview',
    name: 'In Review',
    desc: 'Complaints currently under review by a department lead or admin.',
    params: { status: 'IN_REVIEW' },
    icon: '🟡',
  },
  {
    id: 'inProgress',
    name: 'In Progress',
    desc: 'Complaints that are actively being worked on.',
    params: { status: 'IN_PROGRESS' },
    icon: '🟣',
  },
  {
    id: 'resolved',
    name: 'Resolved complaints — 30 days',
    desc: 'Complaints resolved or closed in the last 30 days with time-to-resolution context.',
    params: { status: 'RESOLVED' },
    icon: '🟢',
  },
  {
    id: 'rejected',
    name: 'Rejected / closed audit',
    desc: 'All rejected or closed complaints — useful for compliance auditing.',
    params: { status: 'REJECTED' },
    icon: '🔴',
  },
];

function PdfIcon() {
  return (
    <div style={{
      width: 44, height: 56, borderRadius: 4,
      background: 'var(--paper)', border: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column', alignItems: 'stretch',
      padding: '6px 8px', gap: 4, flexShrink: 0, position: 'relative',
    }}>
      {/* Simulated document lines */}
      <div style={{ height: 3, background: 'var(--ink)', borderRadius: 2 }} />
      <div style={{ height: 1, background: 'var(--border)' }} />
      <div style={{ height: 1, background: 'var(--border)' }} />
      <div style={{ height: 1, background: 'var(--border)' }} />
      <div style={{ position: 'absolute', bottom: 6, right: 6, fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--muted)', letterSpacing: '0.04em' }}>PDF</div>
    </div>
  );
}

function buildDownloadUrl(params) {
  const base = '/api/reports/pdf';
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v != null) qs.set(k, v); });
  const str = qs.toString();
  return str ? `${base}?${str}` : base;
}

export default function Reports() {
  const [downloading, setDownloading] = useState(null);
  const token = localStorage.getItem('token');

  const handleDownload = async (report) => {
    if (downloading) return;
    setDownloading(report.id);
    try {
      const url = buildDownloadUrl(report.params);
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `report-${report.id}-${new Date().toISOString().slice(0, 10)}.pdf`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error('Download failed', err);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <h1 className="page-title">
            PDF <span className="accent-italic">reports</span>
          </h1>
          <p className="page-sub">
            Server-rendered PDFs ready for download. All reports include an executive summary, data tables, and a corporate header.
          </p>
        </div>
      </div>

      <div className="grid-2 stagger">
        {REPORT_DEFS.map(r => (
          <div key={r.id} className="card hoverable" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <PdfIcon />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 5, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
                  {r.name}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.55 }}>
                  {r.desc}
                </div>
              </div>
            </div>

            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              borderTop: '1px solid var(--line)', paddingTop: 12, gap: 8,
            }}>
              <span style={{ fontSize: 11.5, color: 'var(--muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.02em' }}>
                {r.params.status ? `Status: ${r.params.status.replace('_', ' ')}` : 'All statuses'}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className="btn primary sm"
                  onClick={() => handleDownload(r)}
                  disabled={!!downloading}
                  style={{ minWidth: 110 }}
                >
                  {downloading === r.id ? (
                    <><Loader2 size={12} className="animate-spin" /> Generating…</>
                  ) : (
                    <><Download size={12} /> Download</>
                  )}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
