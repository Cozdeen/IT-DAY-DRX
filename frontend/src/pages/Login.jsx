import { AlertCircle, ArrowRight, Laptop, Phone, Shield } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const DEMO = [
  { label: 'Admin',       email: 'admin@demo.com',   role: 'ADMIN',            tag: 'Admin'    },
  { label: 'IT Lead',     email: 'resp.it@demo.com', role: 'DEPT_RESPONSIBLE', tag: 'Dept. Lead' },
  { label: 'Employee',    email: 'user1@demo.com',   role: 'USER',             tag: 'Employee' },
];

function MiniPill({ status }) {
  const map = {
    IN_PROGRESS: { label: 'In Progress', color: 'var(--st-progress)',  bg: 'var(--st-progress-soft)' },
    NEW:         { label: 'New',         color: 'var(--st-new)',       bg: 'var(--st-new-soft)'      },
    RESOLVED:    { label: 'Resolved',    color: 'var(--st-resolved)',  bg: 'var(--st-resolved-soft)' },
  };
  const s = map[status] || map.NEW;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 8px', borderRadius: 99, fontSize: 10, fontFamily: 'var(--font-mono)', letterSpacing: '0.05em', textTransform: 'uppercase', fontWeight: 500, background: s.bg, color: s.color }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor', flexShrink: 0 }} />
      {s.label}
    </span>
  );
}

function MiniPriority({ level }) {
  const colors = { HIGH: 'var(--p-high)', CRITICAL: 'var(--p-critical)', MEDIUM: 'var(--p-medium)' };
  const filled = { HIGH: 3, CRITICAL: 4, MEDIUM: 2 };
  const n = filled[level] || 2;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-mono)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.02em', color: colors[level] || colors.MEDIUM }}>
      <span style={{ display: 'inline-flex', gap: 2 }}>
        {[0,1,2,3].map(i => (
          <span key={i} style={{ width: 3, height: 10, borderRadius: 1, background: i < n ? 'currentColor' : 'var(--surface-3)' }} />
        ))}
      </span>
      {level}
    </span>
  );
}

export default function Login() {
  const { login }  = useAuth();
  const navigate   = useNavigate();

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const submit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'USER' ? '/dashboard' : '/admin');
    } catch {
      setError('Email or password is incorrect.');
    } finally {
      setLoading(false);
    }
  };

  const fill = acc => { setEmail(acc.email); setPassword('Admin@123'); setError(''); };

  return (
    <div className="login-shell">

      {/* Floating preview cards */}
      <div className="login-floats">
        {/* Card C — complaint card */}
        <div className="float-card float-c">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--muted)' }}>#142</span>
            <MiniPriority level="HIGH" />
          </div>
          <div className="row" style={{ alignItems: 'flex-start', marginTop: 6 }}>
            <div className="glyph"><Laptop size={17} strokeWidth={1.4} /></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="ttl">Battery drains in under 2 hours</div>
              <div className="meta">LP-00421 · ThinkPad X1</div>
            </div>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--line)' }}>
            <MiniPill status="IN_PROGRESS" />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)' }}>3h ago</span>
          </div>
        </div>

        {/* Card B — mini bar chart */}
        <div className="float-card float-b" style={{ padding: '16px 18px' }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--muted)' }}>This week</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--st-resolved)' }}>↗ +12%</span>
          </div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 40, letterSpacing: '-0.03em', lineHeight: 1, fontWeight: 300, color: 'var(--ink)' }}>
            23 <span style={{ fontSize: 16, color: 'var(--muted)' }}>resolved</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, marginTop: 14, height: 32 }}>
            {[14, 18, 11, 22, 19, 27, 23].map((v, i) => (
              <div key={i} style={{ flex: 1, background: i === 6 ? 'var(--ink)' : 'var(--surface-3)', borderRadius: 2, height: `${(v/30)*100}%` }} />
            ))}
          </div>
        </div>

        {/* Card A — new complaint */}
        <div className="float-card float-a">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 6, height: 6, borderRadius: 99, background: 'var(--st-new)', display: 'inline-block' }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)' }}>New</span>
            <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--muted)' }}>3</span>
          </div>
          <div className="row" style={{ alignItems: 'flex-start', marginTop: 12 }}>
            <div className="glyph"><Phone size={16} strokeWidth={1.4} /></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="ttl">iPhone refuses to charge with provided cable</div>
              <div className="meta">PH-01177 · iPhone 15 Pro</div>
            </div>
          </div>
          <div className="row" style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--line)', justifyContent: 'space-between' }}>
            <MiniPill status="NEW" />
            <MiniPriority level="CRITICAL" />
          </div>
        </div>
      </div>

      {/* Left hero */}
      <div className="login-stage">
        <div className="brand-line">
          <div className="brand-mark"><span>A</span></div>
          <div>
            <div className="name">Asset Complaint Hub</div>
            <div className="sub" style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 1 }}>v1.0 · Internal</div>
          </div>
        </div>

        <div className="login-hero">
          <div className="kicker">An IT operations platform</div>
          <h1>
            Every complaint,<br />
            <span className="serif">accounted</span> for<span className="dotline" />
          </h1>
        </div>

        <div className="login-meta">
          {[
            { val: '14', lbl: 'Open complaints' },
            { val: '4.2d', lbl: 'Avg resolve' },
            { val: '96%', lbl: 'SLA met' },
          ].map(({ val, lbl }) => (
            <div className="item" key={lbl}>
              <span className="val">{val}</span>
              <span className="lbl">{lbl}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right — glass card form */}
      <div className="login-form">
        <div className="login-card">
          <form className="login-form-inner" onSubmit={submit}>

            {/* Header */}
            <div>
              <div className="eyebrow" style={{ marginBottom: 14 }}>Sign in</div>
              <h2>Welcome <span className="serif">back</span>.</h2>
              <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 10, lineHeight: 1.5 }}>
                Use your institutional email to continue.
              </p>
            </div>

            {/* Error */}
            {error && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 10, background: 'var(--st-rejected-soft)', color: 'var(--st-rejected)', fontSize: 13 }}>
                <AlertCircle size={14} strokeWidth={1.5} />
                {error}
              </div>
            )}

            {/* Fields */}
            <div className="field">
              <label className="label">Email</label>
              <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} autoFocus required />
            </div>
            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="label">Password</label>
                <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.02em' }}>Admin@123</span>
              </div>
              <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>

            {/* Submit */}
            <button type="submit" disabled={loading} className="btn primary lg" style={{ width: '100%', justifyContent: 'center' }}>
              {loading ? 'Signing in…' : 'Sign in'}
              {!loading && <span className="arrow-shift"><ArrowRight size={14} /></span>}
            </button>

            {/* Demo accounts */}
            <div className="demo-divider">
              <span className="line" />
              <span className="text">Or try a demo</span>
              <span className="line" />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {DEMO.map(d => (
                <div key={d.email} className="demo-account" data-role={d.role} onClick={() => fill(d)}>
                  <div className="avatar sm" style={{ background: 'var(--ink)' }}>{d.label[0]}</div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 12.5, lineHeight: 1.2 }}>{d.label}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--muted)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>{d.email}</div>
                  </div>
                  <span className="role-tag">{d.tag}</span>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="login-footer">
              <span className="lock-line">
                <Shield size={11} strokeWidth={2} style={{ color: 'var(--st-resolved)' }} />
                Encrypted · SSO ready
              </span>
              <span className="lock-line">
                <span className="pulse" />
                All systems normal
              </span>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}
