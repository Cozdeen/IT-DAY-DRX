import { Building2, HardDrive, Loader2, Pencil, Plus, Shield, Users, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';

/* ── helpers ─────────────────────────────────────────────────────── */
function initials(name) {
  if (!name) return '?';
  return name.trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

/* ── sub-components ──────────────────────────────────────────────── */
function RolePill({ role }) {
  const label = role === 'ADMIN' ? 'Admin'
    : role === 'DEPT_RESPONSIBLE' ? 'Dept. Lead'
    : 'Employee';
  const style = role === 'ADMIN'
    ? { background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: 600 }
    : { background: 'var(--surface-2)', color: 'var(--ink-2)' };
  return (
    <span className="pill" style={{ fontSize: 10.5, ...style }}>
      {role === 'ADMIN' && <Shield size={9} strokeWidth={2} style={{ marginRight: 3 }} />}
      {label}
    </span>
  );
}

function StatusDot({ active }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontFamily: 'var(--font-mono)', color: active ? 'var(--st-resolved)' : 'var(--muted)' }}>
      <span style={{ width: 6, height: 6, borderRadius: 99, background: 'currentColor', display: 'inline-block' }} />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function AssetStatusDot({ status }) {
  const color = status === 'ACTIVE' ? 'var(--st-resolved)'
    : status === 'MAINTENANCE' ? 'var(--st-review)'
    : 'var(--muted)';
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontFamily: 'var(--font-mono)', color }}>
      <span style={{ width: 6, height: 6, borderRadius: 99, background: 'currentColor', display: 'inline-block' }} />
      {status}
    </span>
  );
}

/* ── Employee modal ──────────────────────────────────────────────── */
const EMPTY_FORM = { firstName: '', lastName: '', email: '', password: '', role: 'USER', departmentId: '', isActive: true };

function EmployeeModal({ editing, departments, currentUserIsAdmin, onClose, onSaved }) {
  const [form, setForm]     = useState(editing
    ? { firstName: editing.firstName, lastName: editing.lastName, email: editing.email,
        password: '', role: editing.role, departmentId: String(editing.departmentId), isActive: editing.isActive }
    : { ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');
  const backdropRef         = useRef(null);

  const roleOptions = [
    { value: 'USER',             label: 'Employee' },
    { value: 'DEPT_RESPONSIBLE', label: 'Department Lead' },
    ...(currentUserIsAdmin ? [{ value: 'ADMIN', label: 'Admin' }] : []),
  ];

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async e => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/employees/${editing.employeeId}`, {
          firstName:    form.firstName,
          lastName:     form.lastName,
          role:         form.role,
          departmentId: Number(form.departmentId),
          isActive:     form.isActive,
        });
      } else {
        await api.post('/employees', {
          firstName:    form.firstName,
          lastName:     form.lastName,
          email:        form.email,
          password:     form.password,
          role:         form.role,
          departmentId: Number(form.departmentId),
        });
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message ?? 'An error occurred.');
    } finally {
      setSaving(false);
    }
  };

  const onBackdrop = e => { if (e.target === backdropRef.current) onClose(); };

  return (
    <div
      ref={backdropRef}
      onClick={onBackdrop}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.35)',
        backdropFilter: 'blur(2px)',
        zIndex: 300,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 20,
      }}
    >
      <div style={{
        background: 'var(--paper)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        width: '100%', maxWidth: 480,
        boxShadow: '0 24px 64px rgba(0,0,0,0.16)',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 20px 16px',
          borderBottom: '1px solid var(--line)',
        }}>
          <div>
            <h2 style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
              {editing ? 'Edit employee' : 'New employee'}
            </h2>
            <p style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
              {editing ? `Editing ${editing.fullName}` : 'Add a new member to the directory'}
            </p>
          </div>
          <button onClick={onClose} className="btn ghost icon"><X size={15} strokeWidth={1.5} /></button>
        </div>

        {/* Form */}
        <form onSubmit={submit} style={{ padding: 20 }}>
          {error && (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: 8, marginBottom: 16,
              padding: '8px 12px', borderRadius: 8,
              background: 'var(--st-rejected-soft)', color: 'var(--st-rejected)',
              border: '1px solid color-mix(in srgb, var(--st-rejected) 20%, transparent)',
              fontSize: 12.5,
            }}>
              <span>{error}</span>
              <button type="button" onClick={() => setError('')}><X size={12} /></button>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {/* First name */}
            <div>
              <label className="label" style={{ display: 'block', marginBottom: 4 }}>First name</label>
              <input required className="input" value={form.firstName}
                onChange={e => set('firstName', e.target.value)} placeholder="Ion" />
            </div>

            {/* Last name */}
            <div>
              <label className="label" style={{ display: 'block', marginBottom: 4 }}>Last name</label>
              <input required className="input" value={form.lastName}
                onChange={e => set('lastName', e.target.value)} placeholder="Popescu" />
            </div>

            {/* Email — create only */}
            {!editing && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="label" style={{ display: 'block', marginBottom: 4 }}>Email</label>
                <input required type="email" className="input" value={form.email}
                  onChange={e => set('email', e.target.value)} placeholder="ion.popescu@company.com" />
              </div>
            )}

            {/* Password — create only */}
            {!editing && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="label" style={{ display: 'block', marginBottom: 4 }}>Password</label>
                <input required type="password" className="input" value={form.password}
                  onChange={e => set('password', e.target.value)} placeholder="Min. 6 characters" minLength={6} />
              </div>
            )}

            {/* Role */}
            <div>
              <label className="label" style={{ display: 'block', marginBottom: 4 }}>
                Role
                {!currentUserIsAdmin && (
                  <span style={{ marginLeft: 6, fontSize: 9.5, color: 'var(--muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    · Admin role restricted
                  </span>
                )}
              </label>
              <select required className="input" value={form.role}
                onChange={e => set('role', e.target.value)}>
                {roleOptions.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            {/* Department */}
            <div>
              <label className="label" style={{ display: 'block', marginBottom: 4 }}>Department</label>
              <select required className="input" value={form.departmentId}
                onChange={e => set('departmentId', e.target.value)}>
                <option value="">Select…</option>
                {departments.map(d => (
                  <option key={d.departmentId} value={d.departmentId}>{d.name}</option>
                ))}
              </select>
            </div>

            {/* Active — edit only */}
            {editing && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.isActive}
                    onChange={e => set('isActive', e.target.checked)}
                    className="rounded border-zinc-300" />
                  <span style={{ fontSize: 13, color: 'var(--ink-2)' }}>Account active</span>
                </label>
              </div>
            )}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
            <button type="button" onClick={onClose} className="btn-secondary" style={{ fontSize: 13 }}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary" style={{ fontSize: 13 }}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Main page ───────────────────────────────────────────────────── */
export default function Directory() {
  const { user, isAdmin, isPrivileged } = useAuth();
  const currentUserIsAdmin = isAdmin || user?.role === 'ADMIN';

  const [tab,         setTab]         = useState('employees');
  const [employees,   setEmployees]   = useState([]);
  const [departments, setDepartments] = useState([]);
  const [assets,      setAssets]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [modal,       setModal]       = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [empRes, deptRes, assetRes] = await Promise.all([
        api.get('/employees'),
        api.get('/departments'),
        api.get('/assets'),
      ]);
      setEmployees(empRes.data ?? []);
      setDepartments(deptRes.data ?? []);
      setAssets(assetRes.data ?? []);
    } catch (err) {
      console.error('Directory load error', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const tabs = [
    { id: 'employees',   label: 'Employees',   count: employees.length,   Icon: Users },
    { id: 'departments', label: 'Departments', count: departments.length, Icon: Building2 },
    { id: 'assets',      label: 'Assets',      count: assets.length,      Icon: HardDrive },
  ];

  const canEdit = emp => {
    if (currentUserIsAdmin) return true;
    if (emp.role === 'ADMIN') return false;
    return isPrivileged;
  };

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <h1 className="page-title">
            Directory <span className="accent-italic">& assets</span>
          </h1>
          <p className="page-sub">Browse employees, departments, and the IT inventory.</p>
        </div>

        {/* New employee — visible to privileged users */}
        {isPrivileged && tab === 'employees' && (
          <button className="btn-primary" style={{ fontSize: 13 }} onClick={() => setModal('create')}>
            <Plus size={14} strokeWidth={1.5} />
            New employee
          </button>
        )}
      </div>

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 2, marginBottom: 16, borderBottom: '1px solid var(--line)' }}>
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              padding: '10px 16px',
              fontSize: 13,
              borderBottom: `2px solid ${tab === t.id ? 'var(--ink)' : 'transparent'}`,
              color: tab === t.id ? 'var(--ink)' : 'var(--muted)',
              fontWeight: tab === t.id ? 500 : 400,
              marginBottom: -1,
              transition: 'color 0.15s ease',
            }}
          >
            <t.Icon size={13} strokeWidth={1.5} />
            {t.label}
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.55, marginLeft: 2 }}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '80px 0', color: 'var(--muted)' }}>
          <Loader2 size={24} className="animate-spin" />
        </div>
      ) : (
        <>
          {/* Employees table */}
          {tab === 'employees' && (
            <div className="card flush">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th style={{ width: 240 }}>Email</th>
                    <th style={{ width: 180 }}>Department</th>
                    <th style={{ width: 140 }}>Role</th>
                    <th style={{ width: 100 }}>Status</th>
                    {isPrivileged && <th style={{ width: 60 }} />}
                  </tr>
                </thead>
                <tbody>
                  {employees.map(e => (
                    <tr key={e.employeeId}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="avatar sm">{initials(e.fullName)}</div>
                          <span style={{ fontWeight: 500, fontSize: 13 }}>{e.fullName}</span>
                        </div>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>{e.email}</td>
                      <td style={{ color: 'var(--ink-2)', fontSize: 13 }}>{e.departmentName}</td>
                      <td><RolePill role={e.role} /></td>
                      <td><StatusDot active={e.isActive} /></td>
                      {isPrivileged && (
                        <td style={{ textAlign: 'right' }}>
                          {canEdit(e) && (
                            <button
                              onClick={() => setModal(e)}
                              className="btn ghost icon"
                              title="Edit employee"
                              style={{ opacity: 0.6 }}
                            >
                              <Pencil size={13} strokeWidth={1.5} />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                  {employees.length === 0 && (
                    <tr>
                      <td colSpan={isPrivileged ? 6 : 5} style={{ textAlign: 'center', color: 'var(--muted)', padding: '40px 14px' }}>
                        No employees found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Departments grid */}
          {tab === 'departments' && (
            <div className="grid-3 stagger">
              {departments.map(d => (
                <div key={d.departmentId} className="card hoverable">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                        {d.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div style={{ fontWeight: 500, fontSize: 16, letterSpacing: '-0.01em' }}>{d.name}</div>
                    </div>
                    {d.description && (
                      <span style={{ fontSize: 11.5, color: 'var(--muted)', maxWidth: 120, textAlign: 'right', lineHeight: 1.4 }}>
                        {d.description}
                      </span>
                    )}
                  </div>

                  {d.responsibleName && (
                    <>
                      <div className="hr" />
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar sm">{initials(d.responsibleName)}</div>
                        <div>
                          <div style={{ fontSize: 12.5, fontWeight: 500 }}>{d.responsibleName}</div>
                          <div style={{ fontSize: 10.5, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>Department lead</div>
                        </div>
                      </div>
                    </>
                  )}

                  <div className="hr" />
                  <div style={{ display: 'flex', gap: 28 }}>
                    <div>
                      <div className="label" style={{ marginBottom: 4 }}>Employees</div>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: 24, letterSpacing: '-0.02em', lineHeight: 1 }}>{d.employeeCount}</div>
                    </div>
                    <div>
                      <div className="label" style={{ marginBottom: 4 }}>Assets</div>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: 24, letterSpacing: '-0.02em', lineHeight: 1 }}>{d.assetCount}</div>
                    </div>
                  </div>
                </div>
              ))}
              {departments.length === 0 && (
                <div style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--muted)', padding: '60px 0' }}>No departments found.</div>
              )}
            </div>
          )}

          {/* Assets table */}
          {tab === 'assets' && (
            <div className="card flush">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: 130 }}>Tag</th>
                    <th>Asset name</th>
                    <th style={{ width: 130 }}>Type</th>
                    <th style={{ width: 200 }}>Assigned to</th>
                    <th style={{ width: 150 }}>Department</th>
                    <th style={{ width: 130 }}>Status</th>
                    <th style={{ width: 110 }}>Complaints</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map(a => (
                    <tr key={a.assetId}>
                      <td className="mono" style={{ fontSize: 11.5 }}>{a.assetTag}</td>
                      <td style={{ fontWeight: 500 }}>{a.name}</td>
                      <td style={{ fontSize: 12, color: 'var(--ink-2)', fontFamily: 'var(--font-mono)' }}>{a.type}</td>
                      <td style={{ fontSize: 13, color: a.assignedToName ? 'var(--ink)' : 'var(--muted)' }}>
                        {a.assignedToName ?? <span className="mono">unassigned</span>}
                      </td>
                      <td style={{ fontSize: 12.5, color: 'var(--ink-2)' }}>{a.departmentName ?? '—'}</td>
                      <td><AssetStatusDot status={a.status} /></td>
                      <td className="mono" style={{ fontSize: 12, color: a.activeComplaintsCount > 0 ? 'var(--st-rejected)' : 'var(--muted)' }}>
                        {a.activeComplaintsCount}
                      </td>
                    </tr>
                  ))}
                  {assets.length === 0 && (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: '40px 14px' }}>No assets found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Employee create / edit modal */}
      {modal && (
        <EmployeeModal
          editing={modal === 'create' ? null : modal}
          departments={departments}
          currentUserIsAdmin={currentUserIsAdmin}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load(); }}
        />
      )}
    </div>
  );
}
