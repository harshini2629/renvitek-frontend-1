import React, { useState } from 'react';
import API from '../../api/axios';
import Sidebar from '../../components/Sidebar';
import "./ChangePinPage.css";

const EyeIcon = ({ show }) => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    {show ? (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    ) : (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
      </>
    )}
  </svg>
);

export default function ChangePinPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [form, setForm] = useState({ current_pin: '', new_pin: '', confirm_pin: '' });
  const [show, setShow] = useState({ current: false, new: false, confirm: false });
  const [status, setStatus] = useState(null); // { type: 'success'|'error', msg: '' }
  const [loading, setLoading] = useState(false);
  
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);

    if (form.new_pin !== form.confirm_pin) {
      setStatus({ type: 'error', msg: 'New PIN and Confirm PIN do not match.' });
      return;
    }
    if (form.new_pin.length < 4) {
      setStatus({ type: 'error', msg: 'New PIN must be at least 4 digits.' });
      return;
    }

    setLoading(true);
    try {
      const res = await API.post('/api/auth/change-pin', {
        current_pin: form.current_pin,
        new_pin: form.new_pin,
      });
      if (res.data.success) {
        setStatus({ type: 'success', msg: 'PIN changed successfully! You can now log in with your new PIN.' });
        setForm({ current_pin: '', new_pin: '', confirm_pin: '' });
      } else {
        setStatus({ type: 'error', msg: res.data.message || 'Failed to change PIN.' });
      }
    } catch (err) {
      setStatus({ type: 'error', msg: err.response?.data?.message || 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen changepin-wrapper">
      <Sidebar
        isOpen={sidebarOpen}
        onMouseEnter={() => setSidebarOpen(true)}
        onMouseLeave={() => setSidebarOpen(false)}
      />
      <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-16'} flex items-center justify-center p-8`}>
        <div className="w-full max-w-md">
          <div className="changepin-header">
            <h1 className="text-3xl font-bold mb-2 changepin-title">Change Security PIN</h1>
            <p className="changepin-subtitle">Protect your account with a strong, updated PIN</p>
          </div>

          <div className="glass-panel changepin-card">
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">

              {/* Current PIN */}
              <div className="pin-field-group">
                <label className="pin-label">Current Security PIN</label>
                <div className="relative">
                  <input
                    type={show.current ? 'text' : 'password'}
                    name="current_pin"
                    value={form.current_pin}
                    onChange={handleChange}
                    placeholder="••••"
                    required
                    className={`pin-input ${!show.current ? 'masked' : ''}`}
                  />
                  <button type="button" onClick={() => setShow(s => ({ ...s, current: !s.current }))}
                    className="pin-toggle-btn">
                    <EyeIcon show={show.current} />
                  </button>
                </div>
              </div>

              {/* New PIN */}
              <div className="pin-field-group">
                <label className="pin-label">New Security PIN</label>
                <div className="relative">
                  <input
                    type={show.new ? 'text' : 'password'}
                    name="new_pin"
                    value={form.new_pin}
                    onChange={handleChange}
                    placeholder="••••"
                    required
                    className={`pin-input ${!show.new ? 'masked' : ''}`}
                  />
                  <button type="button" onClick={() => setShow(s => ({ ...s, new: !s.new }))}
                    className="pin-toggle-btn">
                    <EyeIcon show={show.new} />
                  </button>
                </div>
              </div>

              {/* Confirm PIN */}
              <div className="pin-field-group">
                <label className="pin-label">Confirm New PIN</label>
                <div className="relative">
                  <input
                    type={show.confirm ? 'text' : 'password'}
                    name="confirm_pin"
                    value={form.confirm_pin}
                    onChange={handleChange}
                    placeholder="••••"
                    required
                    className={`pin-input ${!show.confirm ? 'masked' : ''}`}
                  />
                  <button type="button" onClick={() => setShow(s => ({ ...s, confirm: !s.confirm }))}
                    className="pin-toggle-btn">
                    <EyeIcon show={show.confirm} />
                  </button>
                </div>
              </div>

              {/* Status Message */}
              {status && (
                <div className={`pin-status-msg ${status.type}`}>
                  {status.msg}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="button btn-update-pin"
              >
                {loading ? 'PROCESSING...' : 'UPDATE SECURITY PIN'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
