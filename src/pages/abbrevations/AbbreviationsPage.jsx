import React, { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import { useAbbreviations } from "../../context/AbbreviationsContext";
import "./AbbreviationsPage.css";

export default function AbbreviationsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { abbreviations, loadAbbreviations, loading, error } = useAbbreviations();

  useEffect(() => {
    loadAbbreviations();
  }, [loadAbbreviations]);

  const list = Array.isArray(abbreviations) ? abbreviations : [];

  const filtered = list.filter((item) =>
    item.abbreviation?.toLowerCase().includes(search.toLowerCase()) ||
    item.meaning?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-screen">
      <Sidebar
        isOpen={sidebarOpen}
        onMouseEnter={() => setSidebarOpen(true)}
        onMouseLeave={() => setSidebarOpen(false)}
      />
      <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? "ml-64" : "ml-16"} overflow-y-auto`}>
        <div className="p-8 max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2 abbr-page-title">
              Abbreviations Reference
            </h1>
            <p className="abbr-page-subtitle">Glossary of terms used across the platform</p>
          </div>

          <div className="abbr-search-container">
            <svg
              className="abbr-search-icon"
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search abbreviation or meaning..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="abbr-search-input"
            />
          </div>

          <div className="glass-panel abbr-table-card">
            {loading ? (
              <div className="loading-container">
                <div className="flex flex-col items-center gap-3 opacity-50">
                  <div className="loading-spinner"></div>
                  <span className="text-sm">Loading abbreviations...</span>
                </div>
              </div>
            ) : error ? (
              <div className="loading-container">
                <div className="flex flex-col items-center gap-3 opacity-70">
                  <span className="text-sm">{error}</span>
                </div>
              </div>
            ) : (
              <table className="abbr-table">
                <thead>
                  <tr>
                    <th className="w-16">ID</th>
                    <th className="w-48">Abbreviation</th>
                    <th>Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-16 opacity-40 text-sm">
                        No results found for "{search}"
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item, idx) => (
                      <tr key={item.id ?? idx}>
                        <td className="opacity-40 font-medium">#{item.id ?? idx + 1}</td>
                        <td>
                          <span className="abbr-badge">
                            {item.abbreviation}
                          </span>
                        </td>
                        <td className="font-medium opacity-90">{item.meaning}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>

          {list.length > 0 && (
            <p className="abbr-footer">
              {filtered.length} OF {list.length} GLOSSARY ENTRIES
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
