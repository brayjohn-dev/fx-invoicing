import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  FileText,
  Receipt,
  FileCheck2,
  Users,
  BarChart3,
  UserCog,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export type NavTab =
  | 'dashboard'
  | 'quotations'
  | 'invoices'
  | 'payments'
  | 'clients'
  | 'reports'
  | 'users'
  | 'settings';

interface LayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  pageTitle: string;
  children: ReactNode;
}

export function Layout({ activeTab, onSelectTab, pageTitle, children }: LayoutProps) {
  const { profile, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems: { id: NavTab; label: string; icon: ReactNode; section?: string; adminOnly?: boolean }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { id: 'quotations', label: 'Quotations', icon: <FileCheck2 size={18} />, section: 'Sales & Billing' },
    { id: 'invoices', label: 'Invoices', icon: <FileText size={18} /> },
    { id: 'payments', label: 'Payment Receipts', icon: <Receipt size={18} /> },
    { id: 'clients', label: 'Clients', icon: <Users size={18} /> },
    { id: 'reports', label: 'Simple Reporting', icon: <BarChart3 size={18} />, section: 'Analytics & Admin' },
    { id: 'users', label: 'User Management', icon: <UserCog size={18} />, adminOnly: true },
    { id: 'settings', label: 'Company Settings', icon: <Settings size={18} />, adminOnly: true },
  ];

  const handleNav = (id: NavTab) => {
    onSelectTab(id);
    setSidebarOpen(false);
  };

  const initials = (profile?.full_name || profile?.email || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">FX</div>
          <div>
            <div className="brand-title">FX Invoicing</div>
            <div className="brand-sub">Billing &amp; Receipts</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems
            .filter((item) => !item.adminOnly || profile?.role === 'admin')
            .map((item) => (
              <div key={item.id}>
                {item.section && <div className="nav-section-label">{item.section}</div>}
                <button
                  type="button"
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => handleNav(item.id)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              </div>
            ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-name">{profile?.full_name || 'User'}</div>
              <div className="user-role">{profile?.role || 'staff'}</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={signOut}
            title="Sign Out"
            style={{ color: '#94a3b8' }}
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle Menu"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <h1 style={{ fontSize: '18px', fontWeight: 700 }}>{pageTitle}</h1>
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Signed in as <strong>{profile?.email}</strong>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
