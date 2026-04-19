import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getFeeds } from "../../services/feedPreparationApi";
import "./FeedPreparation.css";

const FeedPreparationHistoryPage = () => {
  const [data, setData] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    fetchData();
  }, []);

  // Handle auto-opening detail modal from navigation state
  useEffect(() => {
    if (location.state?.autoShowId && data.length > 0) {
      const item = data.find(d => d.id === Number(location.state.autoShowId));
      if (item) {
        setSelectedItem(item);
        // Clear state to avoid opening on every refresh/re-render if data changes
        navigate(location.pathname, { replace: true, state: {} });
      }
    }
  }, [data, location.state, navigate, location.pathname]);

  const fetchData = async () => {
    try {
      const res = await getFeeds();
      setData(res?.data?.data || []);
    } catch (err) {
      console.error("Error fetching history:", err);
    }
  };

  // Group entries by date
  const groupedData = data.reduce((acc, item) => {
    const d = item.entry_date;
    if (!acc[d]) acc[d] = [];
    acc[d].push(item);
    return acc;
  }, {});

  // Sort dates descending
  const sortedDates = Object.keys(groupedData).sort((a, b) => b.localeCompare(a));

  return (
    <div className="fp-page">
      <div className="fp-form-wrapper">

        {/* HEADER */}
        <div className="fp-header">
          <h2 className="fp-title">Feed Preparation History</h2>

          <button
            className="fp-btn-primary"
            onClick={() => navigate("/feed-prep")}
          >
            + New Entry
          </button>
        </div>

        {/* GRID */}
        <div className="fp-history-grid">
          {sortedDates.length === 0 ? (
            <div className="fp-empty-state">
              <p className="black bold">No history records found.</p>
            </div>
          ) : (
            sortedDates.map(date => {
              const items = groupedData[date];
              return (
                <div key={date} className="fp-history-card">
                  {/* DATE HEADER */}
                  <div className="fp-history-date-header">
                    <h3 className="fp-date">{date}</h3>
                    <span className="fp-entry-count">
                      {items.length} {items.length === 1 ? "Entry" : "Entries"}
                    </span>
                  </div>

                  {/* LIST OF ENTRIES FOR THIS DATE */}
                  <div className="fp-day-entries">
                    {(() => {
                      const item = items[0]; // only one per date

                      return (
                        <div className="fp-entry-block card-style">

                          {/* HEADER */}
                          <div className="fp-entry-header">
                            <h4 className="fp-section-title uppercase">Mass Balance</h4>
                            <button
                              className="fp-view-btn"
                              onClick={() => setSelectedItem(item)}
                            >
                              View Details
                            </button>
                          </div>

                          {/* 🔹 BLOCK 1: MASS BALANCE (COMPACT GRID) */}
                          <div className="fp-result-grid small">
                            <div className="fp-result-card blue">
                              <span className="fp-label">RAW</span>
                              <h4>{item.total_feed_stock_kg} <small>kg</small></h4>
                            </div>

                            <div className="fp-result-card blue">
                              <span className="fp-label">SOLIDS</span>
                              <h4>{item.total_solids_kg} <small>kg</small></h4>
                            </div>

                            <div className="fp-result-card green">
                              <span className="fp-label">TS %</span>
                              <h4>{item.current_slurry_ts_percent}%</h4>
                            </div>

                            <div className="fp-result-card green">
                              <span className="fp-label">FINAL</span>
                              <h4>{item.final_feed_slurry_quantity_kg} <small>kg</small></h4>
                            </div>
                          </div>

                          {/* 🔹 BLOCK 2: WATER (COMPACT) */}
                          <div className="fp-water-section">
                            <div className="fp-water-cards">
                              <div className="fp-water-card blue">
                                <span className="fp-water-title">Fresh Water</span>
                                <h3>{item.fresh_water_to_add_l} <small>L</small></h3>
                              </div>

                              <div className="fp-water-card green">
                                <span className="fp-water-title">MAC Water</span>
                                <h3>{item.mac_water_to_add_l} <small>L</small></h3>
                              </div>
                            </div>

                            <div className="fp-water-composition">
                              <div className="fp-water-bar">
                                <div
                                  className="fp-water-fresh"
                                  style={{
                                    width: `${(item.fresh_water_to_add_l / (item.fresh_water_to_add_l + item.mac_water_to_add_l)) * 100}%`
                                  }}
                                />
                                <div
                                  className="fp-water-mac"
                                  style={{
                                    width: `${(item.mac_water_to_add_l / (item.fresh_water_to_add_l + item.mac_water_to_add_l)) * 100}%`
                                  }}
                                />
                              </div>
                              <div className="fp-water-legend">
                                <span className="fresh font-bold">Fresh Water</span>
                                <span className="mac font-bold">MAC Water</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* DETAILS MODAL (Premium Revamp) */}
        {selectedItem && (
          <div className="fp-modal-overlay" onClick={() => setSelectedItem(null)}>
            <div className="fp-modal" onClick={e => e.stopPropagation()}>
              <button
                className="fp-modal-close"
                onClick={() => setSelectedItem(null)}
              >
                ✕
              </button>

              <div className="fp-modal-header-actions">
                <div>
                  <h2 className="fp-modal-title">Results Breakdown</h2>
                  <p className="fp-subtitle">
                    {selectedItem.entry_date} • Target TS {selectedItem.target_ts_percent}%
                  </p>
                </div>
                <button
                  className="fp-btn-primary"
                  onClick={() => navigate(`/feed-prep/edit/${selectedItem.id}`)}
                >
                  Edit Entry
                </button>
              </div>

              <div style={{ padding: '0 32px 32px 32px', overflowY: 'auto' }}>
                {/* BREAKDOWN TABLE */}
                <div className="fp-section no-shadow" style={{ border: 'none', padding: '24px 0' }}>
                  <h3 className="fp-section-title uppercase bold mb-8">Raw Material Intake</h3>
                  <div className="fp-feedstock-table">
                    <div className="fp-feedstock-row header">
                      <span>No</span>
                      <span>Feedstock</span>
                      <span>TS %</span>
                      <span>Quantity (kg)</span>
                      <span>Solids (kg)</span>
                    </div>
                    {selectedItem.feedstocks?.map((fs, i) => {
                      const solids = (Number(fs.ts_percent) / 100) * Number(fs.quantity_kg);
                      return (
                        <div key={i} className="fp-feedstock-row">
                          <span className="black">{fs.feedstock_no}</span>
                          <span className="black">{fs.name_of_the_feedstock}</span>
                          <span className="black">{fs.ts_percent}</span>
                          <span className="black">{fs.quantity_kg}</span>
                          <span className="black">{solids.toFixed(2)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* MASS BALANCE SUMMARY */}
                <div className="fp-section no-shadow" style={{ background: 'var(--green-mint)', padding: '20px', border: '1px solid var(--accent-border)' }}>
                  <h3 className="fp-section-title uppercase bold mb-8">Mass Balance Summary</h3>
                  <div className="fp-result-grid small">
                    <div className="fp-result-card blue">
                      <span className="fp-label">Total Raw</span>
                      <h4>{selectedItem.total_feed_stock_kg} <small>kg</small></h4>
                    </div>
                    <div className="fp-result-card blue">
                      <span className="fp-label">Total Solids</span>
                      <h4>{selectedItem.total_solids_kg} <small>kg</small></h4>
                    </div>
                    <div className="fp-result-card green">
                      <span className="fp-label">Initial TS %</span>
                      <h4>{selectedItem.current_slurry_ts_percent}%</h4>
                    </div>
                    <div className="fp-result-card green">
                      <span className="fp-label">Final Slurry</span>
                      <h4>{selectedItem.final_feed_slurry_quantity_kg} <small>kg</small></h4>
                    </div>
                  </div>
                </div>

                {/* PROCESS PARAMETERS */}
                <div className="fp-section no-shadow" style={{ border: 'none', padding: '24px 0 0 0' }}>
                  <h3 className="fp-section-title uppercase bold mb-8">Process Parameters</h3>
                  <div className="fp-result-grid small">
                    <div className="fp-result-card gray">
                      <span className="fp-label">Dilution Factor</span>
                      <h4>{selectedItem.dilution_factor}</h4>
                    </div>
                    <div className="fp-result-card gray">
                      <span className="fp-label">Total Water</span>
                      <h4>{selectedItem.total_process_water_requirement} <small>L</small></h4>
                    </div>
                    <div className="fp-result-card gray">
                      <span className="fp-label">MAC Select %</span>
                      <h4>{selectedItem.mac_water_to_add_percent}%</h4>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedPreparationHistoryPage;