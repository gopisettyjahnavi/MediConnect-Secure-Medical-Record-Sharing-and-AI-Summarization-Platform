import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bot,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from './StatusBadge';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/records', label: 'Medical Records', icon: FileText },
  { to: '/assistant', label: 'AI RAG Assistant', icon: Bot },
  { to: '/shares', label: 'QR Share Links', icon: QrCode },
  { to: '/audit', label: 'Security Audit', icon: ShieldCheck },
];

export default function Layout({ title, subtitle, actions, children }) {
  const { user, demoMode, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Activity size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#fff' }}>
              MediConnect
            </div>
            <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
              Secure Health Vault
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="flex items-center justify-between mb-2">
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  color: '#f8fafc',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {user?.full_name}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{user?.email}</div>
            </div>
          </div>
          <div className="flex items-center justify-between mt-2">
            <RoleBadge role={user?.role} />
            <button
              onClick={handleLogout}
              className="btn btn-sm"
              style={{
                background: 'rgba(255,255,255,0.08)',
                color: '#e2e8f0',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        {demoMode && (
          <div className="demo-banner">
            <span>
              <strong>Offline Demo Preview:</strong> Using sample in-browser data. Start the
              FastAPI backend (<code>uvicorn app.main:app --reload</code>) for real PostgreSQL,
              OCR, AI &amp; QR generation.
            </span>
            <button className="btn btn-sm btn-secondary" onClick={handleLogout}>
              Switch to Live Login
            </button>
          </div>
        )}

        <header className="topbar">
          <div className="flex items-center gap-3">
            <button
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div>
              <h1 style={{ fontSize: '1.2rem', fontWeight: 700, lineHeight: 1.2 }}>
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-muted" style={{ marginTop: 2 }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 wrap">{actions}</div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
