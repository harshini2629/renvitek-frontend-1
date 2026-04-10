import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../../api/axios";
import { useAuth } from "../../../context/AuthContext";
import { ArrowLeft, Printer } from "lucide-react";
import "../cbg-f-h/CBGHistoryPage.css";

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

const CBGHistoryPage = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const navigate = useNavigate();
  const { user } = useAuth();

  /* ────────── Dropdown Data ────────── */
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
    return {
      label: year.toString(),
      value: year,
    };
  });

  const handleViewMonthlyReport = () => {
    const monthStr = selectedMonth.toString().padStart(2, "0");
    const targetMonthYear = `${selectedYear}-${monthStr}`;

    const monthEntries = data.filter(item => item.entry_date.startsWith(targetMonthYear));

    if (monthEntries.length < 30) {
      alert(`Cannot view monthly report. You only have ${monthEntries.length}/30 entries for this month.`);
      return;
    }

    navigate(`/module/cbg/monthly-report/${selectedYear}/${selectedMonth}`);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await API.get("/api/cbg");

      let responseData = [];
      if (res.data && Array.isArray(res.data)) {
        responseData = res.data;
      } else if (res.data && Array.isArray(res.data.data)) {
        responseData = res.data.data;
      } else if (res.data && res.data.data && Array.isArray(res.data.data.data)) {
        responseData = res.data.data.data;
      }

      setData(responseData);
    } catch (err) {
      console.error(err);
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
        year: "numeric"
      });
    } catch {
      return dateStr;
    }
  };

  const monthStr = selectedMonth.toString().padStart(2, "0");
  const targetPrefix = `${selectedYear}-${monthStr}`;

  const filteredByMonth = data.filter(item =>
    item.entry_date && item.entry_date.startsWith(targetPrefix)
  );

  // Filter by user entered name (ignoring admin who sees all)
  const filteredData = filteredByMonth.filter(item => {
    if (user?.is_admin) return true;
    const enteredBy = (item.data_entered_by || "").trim().toLowerCase();
    const currentUser = (user?.client_name || "").trim().toLowerCase();
    return enteredBy === currentUser;
  });

  const grouped = filteredData.reduce((acc, item) => {
    const d = item.entry_date;
    if (!acc[d]) acc[d] = [];
    acc[d].push(item);
    return acc;
  }, {});

  return (
    <div className="page cbghistory-page">
      <div className="no-print glass-panel cbghistory-top-bar">
        <button className="button cbghistory-top-btn" onClick={() => navigate("/module/cbg")}>
          <ArrowLeft size={18} style={{ marginRight: 8 }} /> BACK TO FORM
        </button>
        <button className="button cbghistory-top-btn" onClick={() => window.print()}>
          <Printer size={18} style={{ marginRight: 8 }} /> PRINT HISTORY
        </button>
      </div>

      <div className="cbghistory-header">
        <div>
          <h1 className="cbghistory-title">CBG History</h1>
          <p className="cbghistory-subtitle">Review and manage past CBG production data</p>
        </div>

        <div className="cbghistory-controls">
          <div className="cbghistory-dropdowns">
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
            className="button cbghistory-monthly-btn"
            onClick={handleViewMonthlyReport}
          >
            📊 View Monthly Report
          </button>
        </div>
      </div>

      {/* CONTENT */}
      {loading ? (
        <div className="cbghistory-loading">⏳ Loading history...</div>
      ) : data.length === 0 ? (
        <div className="cbghistory-empty-card">
          <p className="cbghistory-empty-icon">📭</p>
          <p className="cbghistory-empty-title">No Reports Found</p>
          <p className="cbghistory-empty-text">
            You haven't submitted any CBG entries yet.
          </p>
          <button className="button" onClick={() => navigate("/module/cbg")}>
            + Create Entry
          </button>
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="glass-panel cbghistory-empty-card">
          <div className="cbghistory-empty-icon-lg">📅</div>
          <h3 className="cbghistory-empty-title-lg">
            No Data for {months.find(m => m.value === selectedMonth)?.label} {selectedYear}
          </h3>
          <p className="cbghistory-empty-text-lg">
            No entries found for this specific period. Switch to another month or create a new entry.
          </p>
          <button className="button" style={{ marginTop: '8px' }} onClick={() => navigate("/module/cbg")}>
            + CREATE NEW ENTRY
          </button>
        </div>
      ) : (
        <div className="cbghistory-grid">
          {Object.entries(grouped)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([entryDate, items]) => {
              const primaryItem = items[0];

              return (
                <div key={entryDate} className="glass-panel cbghistory-card">
                  <div className="cbghistory-card-header">
                    <h2 className="cbghistory-card-title">{formatDate(entryDate)}</h2>
                    <span className="cbghistory-badge">{items.length} ENTRIES</span>
                  </div>

                  <div className="cbghistory-entry-info">
                    <span>By: <strong>{primaryItem.data_entered_by || "—"}</strong></span>
                  </div>

                  <div className="cbghistory-entries-list">
                    {items.map(item => (
                      <div key={item.id} className="cbghistory-entry-item">
                        <div className="cbghistory-entry-row">
                          <span className="cbghistory-ch4-stat">CH4 (CBG): {item.ch4_percent_cbg ?? "—"}%</span>
                          <span className="cbghistory-production-stat">{item.cbg_production ?? 0} Kg</span>
                        </div>
                        <div className="cbghistory-entry-footer">
                          <span>Gas Prod: <b className="cbghistory-footer-bold">
                            {item.digesters ? item.digesters.reduce((acc, d) => acc + Number(d.net_gas_produced || 0), 0) : "—"}
                          </b> m³</span>
                          <span>{item.digesters?.length || 0} Digesters</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="cbghistory-actions">
                    <button className="button cbghistory-view-btn" onClick={() => navigate(`/module/cbg/report/${entryDate}`)}>VIEW REPORT</button>
                    <button className="button cbghistory-edit-btn" onClick={() => navigate(`/module/cbg/edit/${primaryItem.id}`)}>EDIT</button>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};

export default CBGHistoryPage;
