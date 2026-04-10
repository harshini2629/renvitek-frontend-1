import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../renvitek-logo.png';

const HomeIcon = () => (
  <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

const UserIcon = () => (
  <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const DocumentIcon = () => (
  <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

const LogoutIcon = () => (
  <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
  </svg>
);

const ReportsIcon = () => (
  <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
  </svg>
);

const VisualsIcon = () => (
  <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m0 0a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2h-2a2 2 0 00-2 2v14" />
  </svg>
);



const SettingsIcon = () => (
  <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
  </svg>
);

const KeyIcon = () => (
  <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
  </svg>
);

const BookIcon = () => (
  <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
);

const ChevronIcon = ({ open }) => (
  <svg
    className={`w-4 h-4 shrink-0 ml-auto transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
    fill="none" viewBox="0 0 24 24" stroke="currentColor"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const allNavItems = [
    { name: 'Dashboard', path: '/', icon: <HomeIcon /> },
    { name: 'RRR Entry', path: '/module/rrr', icon: <DocumentIcon />, key: 'rrr' },
    { name: 'CBG Entry', path: '/module/cbg', icon: <DocumentIcon />, key: 'cbg' },
    { name: 'CBG-Critical Entry', path: '/module/cbg-critical', icon: <DocumentIcon />, key: 'cbg_critical' },
    { name: 'Reports', path: '/reports', icon: <ReportsIcon />, key: 'rrr' },
    { name: 'Visuals', path: '/visuals', icon: <VisualsIcon /> },
  ];

  // RBAC: Show only authorized modules. Admin sees all.
  const navItems = allNavItems.filter(item => {
    if (!item.key) return true;
    if (user?.is_admin === true) return true;
    return user?.access?.[item.key] === true;
  });

  return (
    <div
      className="h-screen bg-[#052e2b] border-r border-[#065f46] text-[#a7f3d0] transition-all duration-300 flex flex-col pt-6 z-50 fixed left-0 top-0 cursor-default w-64"
    >
      <div className="flex items-center justify-center mb-8 px-2 overflow-hidden">
        <img
          src={logo}
          alt="Renvitek Logo"
          className="transition-all duration-300 object-contain h-12"
        />
      </div>
      <nav className="flex-1 flex flex-col gap-1 px-2 overflow-x-hidden">
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) => `flex items-center gap-4 px-3 py-3 rounded-lg transition-all duration-200 ${isActive ? 'bg-[#10b981] text-white shadow-md' : 'text-[#a7f3d0] hover:bg-[#064e3b] hover:text-white'}`}
          >
            {item.icon}
            <span className="whitespace-nowrap transition-opacity duration-300 font-medium opacity-100">
              {item.name}
            </span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-[#065f46] flex flex-col gap-1">

        {/* SETTINGS — collapsible */}
        <button
          onClick={() => setSettingsOpen(prev => !prev)}
          className="flex items-center gap-4 w-full text-left transition-all duration-200 px-3 py-3 rounded-lg text-[#a7f3d0] hover:bg-[#064e3b] hover:text-white"
        >
          <SettingsIcon />
          <span className="whitespace-nowrap transition-opacity duration-300 opacity-100">
            Settings
          </span>
          <ChevronIcon open={settingsOpen} />
        </button>

        {/* SUB-ITEMS — only when settings expanded */}
        {settingsOpen && (
          <div className="flex flex-col gap-1 pl-4 overflow-hidden">
            {/* Future settings items will be added here */}
          </div>
        )}


      </div>
    </div>
  );
};

export default Sidebar;
