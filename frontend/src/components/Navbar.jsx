import {
  BarChart2, FileDown, Inbox, KanbanSquare,
  LayoutDashboard, LogOut, Moon, Package, Plus, Sun, Users,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

function initials(name) {
  if (!name) return '?';
  return name.trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const USER_NAV = [
  { to: '/dashboard',      label: 'Dashboard',        Icon: LayoutDashboard },
  { to: '/assets',         label: 'My Assets',         Icon: Package },
  { to: '/complaints',     label: 'My Complaints',     Icon: Inbox },
  { to: '/complaints/new', label: 'File a Complaint',  Icon: Plus },
];

const ADMIN_NAV = [
  { to: '/admin',              label: 'Analytics',         Icon: BarChart2 },
  { to: '/admin/kanban',       label: 'Kanban Board',      Icon: KanbanSquare },
  { to: '/admin/directory',    label: 'Directory & Assets', Icon: Users },
  { to: '/admin/reports',      label: 'PDF Reports',        Icon: FileDown },
];

export default function Navbar() {
  const { user, logout, isPrivileged, isAdmin } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = () => { logout(); navigate('/login'); };

  const isActive = to => {
    if (to === '/dashboard') return pathname === '/dashboard';
    if (to === '/admin')     return pathname === '/admin';
    return pathname.startsWith(to);
  };

  const roleLabel = isAdmin ? 'Admin'
    : user?.role === 'DEPT_RESPONSIBLE' ? 'Dept. Lead'
    : 'Employee';

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="brand">
        <div className="brand-mark">
          <span>A</span>
        </div>
        <div>
          <div className="brand-name">Asset Complaint Hub</div>
          <div className="brand-sub">v1.0 · {isPrivileged ? 'Admin' : 'Employee'}</div>
        </div>
      </div>

      {/* Workspace nav */}
      <div className="nav-section">
        <div className="nav-label">Workspace</div>
        {USER_NAV.map(({ to, label, Icon: Ic }) => (
          <Link key={to} to={to} className={`nav-item${isActive(to) ? ' active' : ''}`}>
            <span className="nav-icon"><Ic size={15} strokeWidth={1.5} /></span>
            <span className="nav-label-text">{label}</span>
          </Link>
        ))}
      </div>

      {/* Operations nav — privileged users only */}
      {isPrivileged && (
        <div className="nav-section">
          <div className="nav-label">Operations</div>
          {ADMIN_NAV.map(({ to, label, Icon: Ic }) => (
            <Link key={to} to={to} className={`nav-item${isActive(to) ? ' active' : ''}`}>
              <span className="nav-icon"><Ic size={15} strokeWidth={1.5} /></span>
              <span className="nav-label-text">{label}</span>
            </Link>
          ))}
        </div>
      )}

      {/* Account */}
      <div className="nav-section">
        <div className="nav-label">Account</div>
        <button className="nav-item" onClick={toggle}>
          <span className="nav-icon">
            {dark ? <Sun size={15} strokeWidth={1.5} /> : <Moon size={15} strokeWidth={1.5} />}
          </span>
          <span className="nav-label-text">{dark ? 'Light mode' : 'Dark mode'}</span>
        </button>
        <button className="nav-item" onClick={handleLogout}>
          <span className="nav-icon"><LogOut size={15} strokeWidth={1.5} /></span>
          <span className="nav-label-text">Sign out</span>
        </button>
      </div>

      {/* User card */}
      <div className="role-switch">
        <div className="user-row">
          <div className="avatar">{initials(user?.fullName)}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="user-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.fullName}
            </div>
            <div className="user-role">{user?.role} · {roleLabel}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
