import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../../api/axios";
import { useAuth } from "../../../context/AuthContext";
import { ArrowLeft, Printer } from "lucide-react";
import "./RRRHistoryPage.css";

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

const RRRHistoryPage = () => {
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

  const years = [
    2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030,
  ].map((y) => ({
    label: y.toString(),
    value: y,
  }));

  /* ────────── Monthly Report Logic ────────── */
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

    navigate(`/module/rrr/monthly-report/${selectedYear}/${selectedMonth}`);
  };

  /* ────────── Fetch Data ────────── */
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await API.get("/api/rrr");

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
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  /* ────────── Group Data ────────── */
  const grouped = data
    .filter(item => {
      const monthStr = selectedMonth.toString().padStart(2, "0");
      const sameMonth = item.entry_date.startsWith(`${selectedYear}-${monthStr}`);
      if (!sameMonth) return false;

      // Filter by user entered name (ignoring admin who sees all)
      if (user?.is_admin) return true;
      const enteredBy = (item.data_entered_by || "").trim().toLowerCase();
      const currentUser = (user?.client_name || "").trim().toLowerCase();
      return enteredBy === currentUser;
    })
    .reduce((acc, item) => {
      const d = item.entry_date;
      if (!acc[d]) acc[d] = [];
      acc[d].push(item);
      return acc;
    }, {});

  return (
    <div className="page rrrhistory-page">
      <div className="no-print glass-panel rrrhistory-top-bar">
        <button className="button rrrhistory-top-btn" onClick={() => navigate("/module/rrr")}>
          <ArrowLeft size={18} style={{ marginRight: 8 }} /> BACK TO FORM
        </button>
        <button className="button rrrhistory-top-btn" onClick={() => window.print()}>
          <Printer size={18} style={{ marginRight: 8 }} /> PRINT HISTORY
        </button>
      </div>

      {/* HEADER */}
      <div className="rrrhistory-header">
        <div>
          <h1 className="rrrhistory-title">
            RRR History
          </h1>
          <p className="rrrhistory-subtitle">Review and manage past RRR data entries</p>
        </div>

        <div className="rrrhistory-controls">
          <div className="rrrhistory-dropdowns">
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
            className="button rrrhistory-monthly-btn"
            onClick={handleViewMonthlyReport}
          >
            📊 View Monthly Report
          </button>
        </div>
      </div>

      {/* CONTENT */}
      {loading ? (
        <div className="rrrhistory-loading">
          ⏳ Loading history...
        </div>
      ) : data.length === 0 ? (
        <div className="glass-panel rrrhistory-empty-card">
          <div className="rrrhistory-empty-icon">📭</div>
          <h3 className="rrrhistory-empty-title">No Reports Found</h3>
          <p className="rrrhistory-empty-text">
            You haven't submitted any RRR entries yet. Start by creating your first entry.
          </p>
          <button className="button" style={{ marginTop: '8px' }} onClick={() => navigate("/module/rrr")}>
            CREATE FIRST ENTRY
          </button>
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="glass-panel rrrhistory-empty-card">
          <div className="rrrhistory-empty-icon">📅</div>
          <h3 className="rrrhistory-empty-title">No Data for {months.find(m => m.value === selectedMonth)?.label} {selectedYear}</h3>
          <p className="rrrhistory-empty-text">
            No entries found for this specific period. Switch to another month or create a new entry.
          </p>
          <button className="button" style={{ marginTop: '8px' }} onClick={() => navigate("/module/rrr")}>
            + CREATE NEW ENTRY
          </button>
        </div>
      ) : (
        <div className="rrrhistory-grid">
          {Object.entries(grouped)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([entryDate, items]) => {
              return (
                <div
                  key={entryDate}
                  className="glass-panel rrrhistory-card"
                >
                  <div className="rrrhistory-card-header">
                    <h2 className="rrrhistory-card-title">{formatDate(entryDate)}</h2>
                    <span className="rrrhistory-badge">{items.length} ENTRIES</span>
                  </div>

                  <div className="rrrhistory-entries-list">
                    {items.map((i_item, i) => (
                      <div key={i_item.id} className="rrrhistory-entry-item">
                        <div className="rrrhistory-entry-info">
                          <span className="rrrhistory-entry-label">Entry {i + 1}</span>
                          <span className="rrrhistory-entry-author">By {i_item.data_entered_by || "—"}</span>
                        </div>
                        <button
                          className="button rrrhistory-edit-btn"
                          onClick={() => navigate(`/module/rrr/edit/${i_item.id}`)}
                        >
                          EDIT
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    className="button rrrhistory-view-btn"
                    onClick={() => navigate(`/module/rrr/report/${entryDate}`)}
                  >
                    VIEW FULL REPORT
                  </button>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};

export default RRRHistoryPage;