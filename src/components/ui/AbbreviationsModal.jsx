import React, { useState } from 'react';
import { useAbbreviations } from '../../context/AbbreviationsContext';
import './AbbreviationsModal.css';

export default function AbbreviationsModal({ isOpen, onClose }) {
  const [search, setSearch] = useState('');
  const { abbreviations } = useAbbreviations();

  if (!isOpen) return null;

  const list = Array.isArray(abbreviations) ? abbreviations : [];
  const filtered = list.filter(item =>
    item.abbreviation?.toLowerCase().includes(search.toLowerCase()) ||
    item.meaning?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="abbr-modal-overlay" onClick={onClose}>
      <div className="abbr-modal-content glass-panel" onClick={e => e.stopPropagation()}>
        <div className="abbr-modal-header">
          <div>
            <h2 className="abbr-modal-title">Glossary of Abbreviations</h2>
            <p className="abbr-modal-subtitle">Quick reference for plant terminology</p>
          </div>
          <button className="abbr-modal-close" onClick={onClose} aria-label="Close modal">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="abbr-modal-search">
          <svg className="abbr-modal-search-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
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

        <div className="abbr-modal-list-container">
          <table className="abbr-modal-table">
            <thead>
              <tr>
                <th className="abbr-col-code">Abbr</th>
                <th className="abbr-col-meaning">Description</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={2} className="abbr-no-results">
                    No results found for "{search}"
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => (
                  <tr key={item.id ?? idx}>
                    <td><span className="abbr-modal-badge">{item.abbreviation}</span></td>
                    <td className="abbr-modal-meaning">{item.meaning}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="abbr-modal-footer">
          {filtered.length} entries found
        </div>
      </div>
    </div>
  );
}
