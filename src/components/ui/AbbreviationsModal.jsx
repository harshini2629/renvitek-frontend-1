import React, { useEffect, useState } from 'react';
import { useAbbreviations } from '../../context/AbbreviationsContext';
import './AbbreviationsModal.css';

export default function AbbreviationsModal({ isOpen, onClose }) {
  const [search, setSearch] = useState('');
  const { abbreviations, loadAbbreviations, loading, error } = useAbbreviations();

  useEffect(() => {
    if (isOpen) {
      loadAbbreviations();
    }
  }, [isOpen, loadAbbreviations]);

  if (!isOpen) return null;

  const list = Array.isArray(abbreviations) ? abbreviations : [];
  const filtered = list.filter(item =>
    item.abbreviation?.toLowerCase().includes(search.toLowerCase()) ||
    item.meaning?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="abbr-modal-overlay" onClick={onClose}>
      <div className="abbr-modal-content glass-card" onClick={e => e.stopPropagation()}>
        <div className="abbr-modal-header">
          <div className="abbr-modal-header-info">
            <h2 className="abbr-modal-title">Plant Terminology</h2>
            <p className="abbr-modal-subtitle">Quick reference for Renvitek abbreviations</p>
          </div>
          <button className="abbr-modal-close" onClick={onClose} aria-label="Close modal">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="abbr-modal-search-wrapper">
          <div className="abbr-modal-search-box">
            <svg className="abbr-modal-search-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search term or meaning..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="abbr-modal-search-input"
              autoFocus
            />
          </div>
        </div>

        <div className="abbr-modal-body">
          <div className="abbr-modal-list">
            {loading ? (
              <div className="abbr-status">Loading terminology data...</div>
            ) : error ? (
              <div className="abbr-status error">{error}</div>
            ) : filtered.length === 0 ? (
              <div className="abbr-status">No terminology found for "{search}"</div>
            ) : (
              filtered.map((item, idx) => (
                <div key={item.id ?? idx} className="abbr-modal-row">
                  <div className="abbr-modal-code-cell">
                    <span className="abbr-modal-badge">{item.abbreviation}</span>
                  </div>
                  <div className="abbr-modal-meaning-cell">
                    <span className="abbr-modal-meaning">{item.meaning}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="abbr-modal-footer">
          <span className="abbr-footer-count">{filtered.length} entries matching</span>
        </div>
      </div>
    </div>
  );
}
