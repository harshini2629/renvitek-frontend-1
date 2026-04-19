import { useState, useEffect, useRef } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { useAuth } from '../../../context/AuthContext';
import { useDate } from '../../../context/DateContext';
import './Navbar.css';

export default function Navbar({ onToggleSidebar, onOpenAbbreviations, isSidebarOpen }) {
  const { user, logout, changePin } = useAuth();
  const { selectedDate, setSelectedDate } = useDate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);

  // PIN Visibility states
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDropdown]);

  const [pinForm, setPinForm] = useState({ current_pin: '', new_pin: '', confirm_pin: '' });
  const [pinError, setPinError] = useState('');
  const [pinSuccess, setPinSuccess] = useState('');
  const [pinLoading, setPinLoading] = useState(false);

  const plant = user?.plant || {};
  const clientName = plant.client_name || 'Client';
  const plantName = plant.ad_name || plant.plant_name || clientName;

  const handleChangePin = async (e) => {
    e.preventDefault();
    setPinError('');
    setPinSuccess('');

    if (!pinForm.current_pin || !pinForm.new_pin) {
      setPinError('Both fields are required');
      return;
    }
    if (pinForm.new_pin !== pinForm.confirm_pin) {
      setPinError('New PIN and confirmation do not match');
      return;
    }
    if (pinForm.new_pin.length < 4) {
      setPinError('PIN must be at least 4 characters');
      return;
    }

    setPinLoading(true);
    try {
      await changePin(pinForm.current_pin, pinForm.new_pin);
      setPinSuccess('PIN changed successfully!');
      setPinForm({ current_pin: '', new_pin: '', confirm_pin: '' });
      setTimeout(() => {
        setShowPinModal(false);
        setPinSuccess('');
      }, 2000);
    } catch (err) {
      setPinError(err.response?.data?.message || 'Failed to change PIN');
    } finally {
      setPinLoading(false);
    }
  };

  const formatLabel = (key) => {
    const overrides = {
      ad_name: 'AD Name',
      cbg_capacity_kg_day: 'CBG Capacity (kg/d)',
      feedstock_capacity_kg_d: 'Feedstock Capacity (kg/d)',
      feedstock_capacity_tpd: 'Feedstock Capacity (tpd)',
      raw_biogas_capcity_m3_d: 'Raw Biogas Capacity (m³/d)',
      equivalent_kg_lpg_day: 'Equivalent LPG (kg/d)',
      data_eneterd_by: 'Data Entered By',
    };
    if (overrides[key]) return overrides[key];
    return key.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const detailEntries = Object.entries(plant).filter(
    ([key, value]) => value !== null && value !== undefined && typeof value !== 'object' && key !== 'id' && key !== 'plant_id'
  );

  return (
    <>
      <header 
        className="navbar" 
        id="main-navbar"
        style={{ left: isSidebarOpen ? 'var(--sidebar-width)' : '0' }}
      >
        <div className="navbar__left">
          <button className="navbar__hamburger" onClick={onToggleSidebar} aria-label="Toggle menu">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="navbar__plant">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            <span className="navbar__plant-name">{clientName}</span>
            {plant.plant_location && (
              <span className="navbar__plant-location">• {plant.plant_location}</span>
            )}
          </div>
        </div>

        <div className="navbar__right">
          <div className="navbar__date-filter">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <DatePicker
              selected={selectedDate ? new Date(selectedDate) : new Date()}
              onChange={(date) => {
                if (date) {
                  // Must correct for local timezone shift before casting to string
                  const offset = date.getTimezoneOffset() * 60000;
                  const localDate = new Date(date.getTime() - offset);
                  setSelectedDate(localDate.toISOString().split('T')[0]);
                }
              }}
              dateFormat="dd-MM-yyyy"
              className="navbar__date-input"
              id="navbar-date-filter"
              todayButton="Today"
              popperPlacement="bottom-end"
            />
          </div>

          <button
            className="navbar__action-btn"
            onClick={onOpenAbbreviations}
            title="Abbreviations"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span className="navbar__action-label">Abbreviations</span>
          </button>

          <div className="navbar__profile-wrapper" ref={dropdownRef}>
            <button
              className="navbar__profile-btn"
              onClick={() => { setShowDropdown(!showDropdown); setShowPinModal(false); }}
            >
              <div className="navbar__avatar">
                {clientName.charAt(0).toUpperCase()}
              </div>
            </button>

            {showDropdown && (
              <div className="navbar__profile-dropdown">
                <div className="navbar__profile-header">
                  <span className="navbar__profile-name">{plantName}</span>
                  <div className="navbar__profile-access">
                    {user?.access?.rrr && <span className="navbar__access-badge">RRR</span>}
                    {user?.access?.cbg && <span className="navbar__access-badge">CBG</span>}
                    {user?.access?.cbg_critical && <span className="navbar__access-badge navbar__access-badge--warn">CBG Critical</span>}
                  </div>
                </div>

                <div className="navbar__profile-divider" />

                {/* Profile Option */}
                <button
                  className="navbar__profile-action"
                  onClick={() => {
                    setShowProfileModal(true);
                    setShowDropdown(false);
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  Profile
                </button>

                {/* Change PIN Option */}
                <button
                  className="navbar__profile-action"
                  onClick={() => {
                    setShowPinModal(true);
                    setShowDropdown(false);
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  Change PIN
                </button>


                <div className="navbar__profile-divider" />

                <button className="navbar__profile-logout" onClick={logout}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Profile Modal */}
      {showProfileModal && (
        <div className="navbar__modal-overlay" onClick={() => setShowProfileModal(false)}>
          <div className="navbar__modal" onClick={(e) => e.stopPropagation()}>
            <div className="navbar__modal-header">
              <h2 className="navbar__modal-title">Plant Profile Details</h2>
              <button className="navbar__modal-close" onClick={() => setShowProfileModal(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="navbar__modal-content">
              <div className="navbar__profile-card">
                <div className="navbar__profile-card-header">
                  <div className="navbar__profile-card-avatar">
                    {clientName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3>{plantName}</h3>
                    <p>{clientName}</p>
                  </div>
                </div>
                <div className="navbar__profile-grid">
                  {detailEntries.map(([key, value]) => (
                    <div className="navbar__profile-grid-item" key={key}>
                      <span className="navbar__profile-grid-label">{formatLabel(key)}</span>
                      <span className="navbar__profile-grid-value">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Change PIN Modal */}
      {showPinModal && (
        <div className="navbar__modal-overlay" onClick={() => setShowPinModal(false)}>
          <div className="navbar__modal navbar__modal--pin-refined" onClick={(e) => e.stopPropagation()}>
            <div className="navbar__modal-header">
              <h2 className="navbar__modal-title">Account Security</h2>
              <button className="navbar__modal-close" onClick={() => setShowPinModal(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="navbar__modal-content">
              {/* Tab Header */}
              <div className="navbar__modal-tabs-header">
                <div className="navbar__modal-tab navbar__modal-tab--active">
                  CHANGE PASSWORD
                </div>
              </div>

              <form className="navbar__refined-pin-form" onSubmit={handleChangePin}>
                {/* Current PIN */}
                <div className="navbar__input-group">
                  <label className="navbar__input-label">Current Password</label>
                  <div className="navbar__input-wrapper">
                    <div className="navbar__input-icon--left">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </div>
                    <input
                      type={showCurrent ? "text" : "password"}
                      placeholder="••••••••"
                      value={pinForm.current_pin}
                      onChange={(e) => setPinForm({ ...pinForm, current_pin: e.target.value })}
                      className="navbar__modal-input--refined"
                    />
                    <button type="button" className="navbar__input-icon--right" onClick={() => setShowCurrent(!showCurrent)}>
                      {showCurrent ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* New PIN */}
                <div className="navbar__input-group">
                  <label className="navbar__input-label">New Password</label>
                  <div className="navbar__input-wrapper">
                    <div className="navbar__input-icon--left">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </div>
                    <input
                      type={showNew ? "text" : "password"}
                      placeholder="••••••••"
                      value={pinForm.new_pin}
                      onChange={(e) => setPinForm({ ...pinForm, new_pin: e.target.value })}
                      className="navbar__modal-input--refined"
                    />
                    <button type="button" className="navbar__input-icon--right" onClick={() => setShowNew(!showNew)}>
                      {showNew ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Confirm PIN */}
                <div className="navbar__input-group">
                  <label className="navbar__input-label">Confirm New Password</label>
                  <div className="navbar__input-wrapper">
                    <div className="navbar__input-icon--left">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </div>
                    <input
                      type={showConfirm ? "text" : "password"}
                      placeholder="••••••••"
                      value={pinForm.confirm_pin}
                      onChange={(e) => setPinForm({ ...pinForm, confirm_pin: e.target.value })}
                      className="navbar__modal-input--refined"
                    />
                    <button type="button" className="navbar__input-icon--right" onClick={() => setShowConfirm(!showConfirm)}>
                      {showConfirm ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      )}
                    </button>
                  </div>
                </div>

                {pinError && <div className="navbar__pin-banner-error">{pinError}</div>}
                {pinSuccess && <div className="navbar__pin-banner-success">{pinSuccess}</div>}

                <button
                  type="submit"
                  className="navbar__pin-update-btn-refined"
                  disabled={pinLoading}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  {pinLoading ? 'UPDATING...' : 'UPDATE PASSWORD'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
