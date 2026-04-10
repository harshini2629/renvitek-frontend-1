import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../../api/axios";
import { useAuth } from "../../../context/AuthContext";
import { ArrowLeft, Printer } from "lucide-react";
import "./CBGCriticalHistoryPage.css";

/* ───────────── Custom Dropdown ───────────── */
const CustomDropdown = ({ value, options, onChange }) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} className="dropdown-container">
      <div
        onClick={() => setOpen(!open)}
        className="glass-panel dropdown-trigger"
      >
        {value}
        <span className="dropdown-arrow">▼</span>
      </div>

      {open && (
        <div className="glass-panel dropdown-menu">
          {options.map((opt) => (
            <div
              key={opt.value}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className="dropdown-item"
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ───────────── Main History Page ───────────── */
const CBGCriticalHistoryPage = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const navigate = useNavigate();
  const { user } = useAuth();

  const months = [
    { label: "Jan", value: 1 },
    { label: "Feb", value: 2 },
    { label: "Mar", value: 3 },
    { label: "Apr", value: 4 },
    { label: "May", value: 5 },
    { label: "Jun", value: 6 },
    { label: "Jul", value: 7 },
    { label: "Aug", value: 8 },
    { label: "Sep", value: 9 },
    { label: "Oct", value: 10 },
    { label: "Nov", value: 11 },
    { label: "Dec", value: 12 },
  ];

  const years = Array.from({ length: 15 }, (_, i) => {
    const year = 2020 + i;
    return { label: year.toString(), value: year };
  });

  const handleViewMonthlyReport = () => {
    const monthStr = selectedMonth.toString().padStart(2, "0");
    const targetMonthYear = `${selectedYear}-${monthStr}`;
    const monthEntries = data.filter((item) =>
      item.entry_date.startsWith(targetMonthYear)
    );
    if (monthEntries.length < 30) {
      alert(
        `Cannot view monthly report. You only have ${monthEntries.length}/30 entries for this month.`
      );
      return;
    }
    navigate(
      `/module/cbg-critical/monthly-report/${selectedYear}/${selectedMonth}`
    );
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await API.get("/api/cbg-critical");

      let responseData = [];
      if (res.data && Array.isArray(res.data)) {
        responseData = res.data;
      } else if (res.data && Array.isArray(res.data.data)) {
        responseData = res.data.data;
      } else if (
        res.data &&
        res.data.data &&
        Array.isArray(res.data.data.data)
      ) {
        responseData = res.data.data.data;
      }

      setData(responseData);
    } catch (err) {
      console.error("[CBG-Critical History] Fetch error:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr + "T00:00:00").toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const monthStr = selectedMonth.toString().padStart(2, "0");
  const targetPrefix = `${selectedYear}-${monthStr}`;

  const filteredByMonth = data.filter(
    (item) => item.entry_date && item.entry_date.startsWith(targetPrefix)
  );

  // Filter by user entered name (ignoring admin who sees all)
  // 🔧 ONLY modified parts

  // ─── FIX 3: USER FILTER (DO NOT HIDE DATA) ─────────────────────
  const filteredData = filteredByMonth.filter(item => {
    if (user?.is_admin) return true;

    const enteredBy = (item.data_entered_by || "").trim().toLowerCase();
    const currentUser = (user?.client_name || "").trim().toLowerCase();

    return enteredBy.includes(currentUser); // ✅ FIXED
  });
  const grouped = filteredData.reduce((acc, item) => {
    const d = item.entry_date;
    if (!acc[d]) acc[d] = [];
    acc[d].push(item);
    return acc;
  }, {});

  return (
    <div className="page cbgcritical-history-page">
      <div className="no-print glass-panel cbgcritical-top-bar">
        <button className="button cbgcritical-top-btn" onClick={() => navigate("/module/cbg-critical")}>
          <ArrowLeft size={18} style={{ marginRight: 8 }} /> BACK TO FORM
        </button>
        <button className="button cbgcritical-top-btn" onClick={() => window.print()}>
          <Printer size={18} style={{ marginRight: 8 }} /> PRINT HISTORY
        </button>
      </div>

      {/* ── Header ── */}
      <div className="cbgcritical-history-header">
        <div>
          <h1 className="cbgcritical-history-title">CBG Critical History</h1>
          <p className="cbgcritical-history-subtitle">
            Review and manage past CBG Critical data entries
          </p>
        </div>

        <div className="cbgcritical-history-controls">
          <div className="cbgcritical-history-dropdowns">
            <CustomDropdown
              value={months.find((m) => m.value === selectedMonth)?.label}
              options={months}
              onChange={setSelectedMonth}
            />
            <CustomDropdown
              value={selectedYear}
              options={years}
              onChange={setSelectedYear}
            />
          </div>

          <button
            className="button cbgcritical-monthly-btn"
            onClick={handleViewMonthlyReport}
          >
            📊 View Monthly Report
          </button>
        </div>
      </div>

      {/* ── Content ── */}
      {loading ? (
        <div className="cbgcritical-history-loading">⏳ Loading history...</div>
      ) : data.length === 0 ? (
        <div className="cbgcritical-history-empty-card">
          <p className="cbgcritical-empty-icon">📭</p>
          <p className="cbgcritical-empty-title">No Reports Found</p>
          <p className="cbgcritical-empty-text">
            You haven't submitted any CBG Critical entries yet.
          </p>
          <button
            className="button"
            onClick={() => navigate("/module/cbg-critical")}
          >
            + Create Entry
          </button>
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="glass-panel cbgcritical-history-empty-card">
          <div className="cbgcritical-empty-icon-lg">📅</div>
          <h3 className="cbgcritical-empty-title-lg">
            No Data for{" "}
            {months.find((m) => m.value === selectedMonth)?.label}{" "}
            {selectedYear}
          </h3>
          <p className="cbgcritical-empty-text-lg">
            No entries found for this period. Switch to another month or create
            a new entry.
          </p>
          <button
            className="button"
            style={{ marginTop: "8px" }}
            onClick={() => navigate("/module/cbg-critical")}
          >
            + CREATE NEW ENTRY
          </button>
        </div>
      ) : (
        <div className="cbgcritical-history-grid">
          {Object.entries(grouped)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([entryDate, items]) => {
              const primaryItem = items[0];

              return (
                <div
                  key={entryDate}
                  className="glass-panel cbgcritical-history-card"
                >
                  <div className="cbgcritical-card-header">
                    <h2 className="cbgcritical-card-title">
                      {formatDate(entryDate)}
                    </h2>
                    <span className="cbgcritical-badge">
                      {items.length} ENTRIES
                    </span>
                  </div>

                  <div className="cbgcritical-entry-info">
                    <span>
                      By:{" "}
                      <strong>
                        {primaryItem.data_entered_by || "—"}
                      </strong>
                    </span>
                  </div>

                  <div className="cbgcritical-entries-list">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="cbgcritical-entry-item"
                      >
                        <div className="cbgcritical-entry-row">
                          <span className="cbgcritical-ch4-stat">
                            CH4 (CBG): {item.ch4_percent_cbg ?? "—"}%
                          </span>
                          <span className="cbgcritical-production-stat">
                            {item.cbg_production ?? 0} Kg
                          </span>
                        </div>
                        <div className="cbgcritical-entry-footer">
                          <span>
                            Net Gas:{" "}
                            <b className="cbgcritical-footer-bold">
                              {item.net_gas_produced ?? "—"}
                            </b>{" "}
                            m³
                          </span>
                          <span>
                            {
                              Array.isArray(item.digesters)
                                ? item.digesters.length
                                : (typeof item.digesters === "string"
                                  ? JSON.parse(item.digesters || "[]").length
                                  : 0)
                            } Digesters
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="cbgcritical-actions">
                    <button
                      className="button cbgcritical-view-btn"
                      onClick={() =>
                        navigate(
                          `/module/cbg-critical/report/${entryDate}`
                        )
                      }
                    >
                      VIEW REPORT
                    </button>
                    <button
                      className="button cbgcritical-edit-btn"
                      onClick={() =>
                        navigate(
                          `/module/cbg-critical/edit/${primaryItem.id}`
                        )
                      }
                    >
                      EDIT
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};

export default CBGCriticalHistoryPage;
