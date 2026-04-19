import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../renvitek-logo.png';

const HomeIcon = () => (
  <svg style={{ width: '24px', height: '24px' }} className="shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

const DocumentIcon = () => (
  <svg style={{ width: '24px', height: '24px' }} className="shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

const ReportsIcon = () => (
  <svg style={{ width: '24px', height: '24px' }} className="shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
  </svg>
);

const VisualsIcon = () => (
  <svg style={{ width: '24px', height: '24px' }} className="shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m0 0a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2h-2a2 2 0 00-2 2v14" />
  </svg>
);

const HistoryHubIcon = () => (
  <svg style={{ width: '24px', height: '24px' }} className="shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const FeedIcon = () => (
  <svg style={{ width: '24px', height: '24px' }} className="shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h10M4 18h6" />
  </svg>
);

const Sidebar = () => {
  const { user } = useAuth();

  const allNavItems = [
    { name: 'Dashboard', path: '/', icon: <HomeIcon /> },
    { name: 'Feed Preparation', path: '/feed-prep', icon: <FeedIcon /> },
    { name: 'RRR Entry', path: '/module/rrr', icon: <DocumentIcon />, key: 'rrr' },
    { name: 'CBG Entry', path: '/module/cbg', icon: <DocumentIcon />, key: 'cbg' },
    { name: 'CBG-Critical Entry', path: '/module/cbg-critical', icon: <DocumentIcon />, key: 'cbg_critical' },
    { name: 'Reports', path: '/reports', icon: <ReportsIcon /> },
    { name: 'Visuals', path: '/visuals', icon: <VisualsIcon /> },
    { name: 'History', path: '/history', icon: <HistoryHubIcon /> },
  ];

  const navItems = allNavItems.filter(item => {
    if (!item.key) return true;
    if (user?.is_admin === true) return true;
    return user?.access?.[item.key] === true;
  });

  return (
    <div className="h-screen border-r border-white/5 text-[var(--accent)] transition-all duration-300 flex flex-col pt-5 z-50 fixed left-0 top-0 cursor-default" style={{ background: 'linear-gradient(180deg, var(--accent-dark) 0%, var(--accent-secondary) 100%)', width: '256px' }}>
      <div className="flex items-center justify-center mb-8 px-3 overflow-hidden">
        <img src={logo} alt="Renvitek Logo" style={{ height: '48px', width: 'auto', maxWidth: '100%' }} className="transition-all duration-300 object-contain" />
      </div>

      <nav className="flex-1 flex flex-col gap-1.5 px-3 overflow-x-hidden overflow-y-auto">
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                isActive
                  ? 'bg-[var(--accent)] text-[var(--accent-dark)] shadow-[var(--shadow-radium)]'
                  : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <span className="flex-shrink-0 opacity-90 group-hover:scale-110 transition-transform duration-150">
              {item.icon}
            </span>
            <span className="whitespace-nowrap transition-opacity duration-300 font-bold text-sm tracking-wide">
              {item.name}
            </span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-white/5 flex flex-col gap-1">
      </div>
    </div>
  );
};

export default Sidebar;
