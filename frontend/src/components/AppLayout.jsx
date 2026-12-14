import { useState } from 'react';
import Icon from './Icon.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const navigation = [
  { label: 'Overview', route: 'dashboard', icon: 'home', section: 'TRACK' },
  { label: 'Daily activity', route: 'activities', icon: 'activity' },
  { label: 'Exercise', route: 'exercises', icon: 'dumbbell' },
  { label: 'Water', route: 'water', icon: 'drop' },
  { label: 'Sleep', route: 'sleep', icon: 'sleep' },
  { label: 'Goals', route: 'goals', icon: 'goal', section: 'INSIGHTS' },
  { label: 'Weekly progress', route: 'weekly', icon: 'chart' },
  { label: 'Activity history', route: 'history', icon: 'history' },
];

export default function AppLayout({ route, onNavigate, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const userName = user?.name || user?.fullName || 'FitTrack member';
  const initial = userName.charAt(0).toUpperCase();

  function goTo(nextRoute) {
    onNavigate(nextRoute);
    setMobileOpen(false);
  }

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#/dashboard" onClick={(event) => { event.preventDefault(); goTo('dashboard'); }}>
          <span className="brand-mark"><Icon name="activity" size={21} /></span>
          <span>fittrack<span className="brand-period">.</span></span>
        </a>
        <div className="sidebar-caption">YOUR SPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <div key={item.route}>
              {item.section && <div className="nav-section-label">{item.section}</div>}
              <button
                type="button"
                className={`nav-link ${route === item.route ? 'nav-link-active' : ''}`}
                onClick={() => goTo(item.route)}
                aria-current={route === item.route ? 'page' : undefined}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
                {route === item.route && <span className="nav-active-dot" />}
              </button>
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon"><Icon name="goal" size={18} /></div>
            <p>Small steps add up.</p>
            <span>Keep showing up for yourself.</span>
          </div>
          <button type="button" className={`nav-link ${route === 'profile' ? 'nav-link-active' : ''}`} onClick={() => goTo('profile')}>
            <Icon name="user" size={18} /><span>My profile</span>
          </button>
          <button type="button" className="nav-link logout-link" onClick={logout}>
            <span className="logout-icon">↪</span><span>Log out</span>
          </button>
          <div className="sidebar-footer">FITTRACK · YOUR WELLNESS, IN RHYTHM</div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu-button" onClick={() => setMobileOpen(true)} type="button" aria-label="Open navigation">
            <Icon name="menu" />
          </button>
          <div className="topbar-context"><span className="status-dot" /> Your personal wellness space</div>
          <div className="topbar-user">
            <div className="topbar-user-copy"><span>Welcome back,</span><strong>{user?.name?.split(' ')[0] || user?.fullName?.split(' ')[0] || 'friend'}</strong></div>
            <button type="button" className="avatar-button" onClick={() => goTo('profile')} aria-label="Open profile">{initial}</button>
          </div>
        </header>
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
