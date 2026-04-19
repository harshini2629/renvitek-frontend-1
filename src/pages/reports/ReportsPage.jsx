/* ══════════════════════════════════════════════════════
   ReportsPage.jsx — Integrated Industrial Report Hub
   ══════════════════════════════════════════════════════ */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Download, Calendar, AlertCircle, Printer, FileText } from 'lucide-react';
import './ReportsPage.css';
import { exportReportToPDF, printReport } from '../../utils/pdfExport';
import {
  getDailyRRRReport,
  getMonthlyRRRReport,
  getDailyCBGReport,
  getMonthlyCBGReport,
  getDailyCBGCriticalReport
} from '../../services/reportService';

/* ─────────────────────── Config ─────────────────────── */
const REPORT_CONFIG = [
  {
    id: 'cbg_daily',
    name: 'Daily CBG',
    desc: 'Operational parameters for CBG plant and digesters.',
    url: 'https://bleakokntceununukgzk.supabase.co/functions/v1/daily-cbg-report',
    paramType: 'date',
    requires: 'cbg',
  },
  {
    id: 'cbg_monthly',
    name: 'Monthly CBG',
    desc: 'Monthly performance trends for CBG modules.',
    url: 'https://bleakokntceununukgzk.supabase.co/functions/v1/monthly-cbg-report',
    paramType: 'month',
    requires: 'cbg',
  },
  {
    id: 'cbg_critical',
    name: 'Daily Critical',
    desc: 'Critical biological parameters and processing status.',
    url: 'https://bleakokntceununukgzk.supabase.co/functions/v1/cbg-critical-report-',
    paramType: 'date',
    requires: 'cbg_critical',
  },
  {
    id: 'rrr_daily',
    name: 'Daily RRR',
    desc: 'Daily digest of RRR digester parameters and PHI.',
    url: 'https://bleakokntceununukgzk.supabase.co/functions/v1/super-task',
    paramType: 'date',
    requires: 'rrr',
  },
  {
    id: 'rrr_monthly',
    name: 'Monthly RRR',
    desc: 'Consolidated monthly analysis for RRR modules.',
    url: 'https://bleakokntceununukgzk.supabase.co/functions/v1/monthly-report',
    paramType: 'month',
    requires: 'rrr',
  },
];

/* ─────────────────────── Helpers ─────────────────────── */
const toIsoDate = (dateIn) => {
  if (!dateIn) return null;
  if (dateIn instanceof Date) {
    return `${dateIn.getFullYear()}-${String(dateIn.getMonth() + 1).padStart(2, '0')}-${String(dateIn.getDate()).padStart(2, '0')}`;
  }
  const d = new Date(dateIn);
  if (isNaN(d.getTime())) return dateIn;
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};

const toIsoMonth = (dateIn) => {
  if (!dateIn) return null;
  if (dateIn instanceof Date) {
    return `${dateIn.getFullYear()}-${String(dateIn.getMonth() + 1).padStart(2, '0')}`;
  }
  const d = new Date(dateIn);
  if (isNaN(d.getTime())) return dateIn;
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

const formatDisplayDate = (date, paramType) => {
  const d = new Date(date);
  if (paramType === 'month') {
    return d.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  }
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

/* ─────────────────────── Component ─────────────────────── */
const ReportsPage = () => {
  const { user } = useAuth();

  const availableReports = REPORT_CONFIG.filter(r => {
    if (user?.is_admin) return true;
    return user?.access?.[r.requires] === true;
  });

  const defaultTab = availableReports.find(r => r.id === 'cbg_monthly') || availableReports[0];

  const [activeReportId, setActiveReportId] = useState(defaultTab?.id || 'cbg_monthly');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reportHtml, setReportHtml] = useState(null);
  const [downloading, setDownloading] = useState(false);

  // Cache: key → html
  const cacheRef = useRef({});
  const iframeRef = useRef(null);

  const currentReport = REPORT_CONFIG.find(r => r.id === activeReportId) || REPORT_CONFIG[0];
  const cacheKey = `${activeReportId}_${currentReport.paramType === 'month' ? toIsoMonth(selectedDate) : toIsoDate(selectedDate)}`;
  const lastHeightRef = useRef(0);

  // ─── PostMessage Resizer ───
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data && event.data.type === 'RESIZE_IFRAME' && event.data.height) {
        if (iframeRef.current) {
          const h = event.data.height;
          if (Math.abs(lastHeightRef.current - h) > 20) {
            lastHeightRef.current = h;
            iframeRef.current.style.height = (h + 80) + 'px';
          }
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Suppress ResizeObserver loop errors globally
  useEffect(() => {
    const handleError = (e) => {
      const msg = e.message || (e.reason && e.reason.message) || "";
      if (msg.includes('ResizeObserver') || msg.includes('loop limit exceeded')) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    };
    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleError);
    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleError);
    };
  }, []);

  /* ── 📊 Report Fetching Logic ── */
  const fetchReport = useCallback(async () => {
    const plantId = user?.plant?.id || user?.plant_id;
    if (!plantId) return;

    setLoading(true);
    setError(null);
    setReportHtml(null);

    try {
      const { id } = currentReport;
      const pName = user?.plant?.plant_name || user?.plant?.ad_name || 'Plant';
      const cName = user?.plant?.client_name || user?.client_name || 'Client';

      let res;
      if (id === 'cbg_daily') {
        res = await getDailyCBGReport(plantId, selectedDate, pName, cName);
      } else if (id === 'cbg_monthly') {
        res = await getMonthlyCBGReport(plantId, selectedDate, pName, cName);
      } else if (id === 'cbg_critical') {
        res = await getDailyCBGCriticalReport(plantId, selectedDate, pName, cName);
      } else if (id === 'rrr_daily') {
        res = await getDailyRRRReport(plantId, selectedDate, pName, cName);
      } else if (id === 'rrr_monthly') {
        res = await getMonthlyRRRReport(plantId, selectedDate, pName, cName);
      }

      const html = res?.html;

      if (!html || (!html.includes('<') && !html.includes('>'))) {
        throw new Error('Analysis could not be generated for the selected parameters.');
      }

      cacheRef.current[cacheKey] = html;
      setReportHtml(html);
    } catch (err) {
      console.error('Report execution failed:', err);
      setError(err.message || 'Failed to generate report analysis.');
    } finally {
      setLoading(false);
    }
  }, [user, currentReport, selectedDate, cacheKey]);

  // Effect to manage auto-fetch (Restored)
  useEffect(() => {
    fetchReport();
  }, [activeReportId, selectedDate, fetchReport]);

  const handleDownload = async () => {
    if (!reportHtml) return;
    try {
      setDownloading(true);
      await exportReportToPDF(reportHtml, `RBHM_${currentReport.id}_${Date.now()}.pdf`);
    } catch (err) {
      console.error('PDF error:', err);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    if (!reportHtml) return;
    printReport(reportHtml);
  };

  const handleIframeLoad = (e) => {
    try {
      lastHeightRef.current = 0;
      // Height is handled by postMessage listener
    } catch (_) { }
  };

  return (
    <div className="reports-page-wrapper">
      <div className="reports-title-block">
        <h1 className="reports-main-title">Reports</h1>
        <p className="reports-sub-title">View calculated values and analysis from report APIs</p>
      </div>

      <div className="reports-top-controls">
        <div className="reports-pill-tabs">
          {availableReports.map(r => (
            <button
              key={r.id}
              className={`reports-tab-pill ${activeReportId === r.id ? 'active' : ''}`}
              onClick={() => setActiveReportId(r.id)}
            >
              {r.name}
            </button>
          ))}
        </div>

        <div className="reports-right-actions">
          <div className="reports-date-selector-box">
            <Calendar size={18} className="reports-date-pill-icon" />
            <DatePicker
              selected={selectedDate}
              onChange={setSelectedDate}
              dateFormat={currentReport.paramType === 'date' ? 'dd-MM-yyyy' : 'MMMM yyyy'}
              showMonthYearPicker={currentReport.paramType === 'month'}
              className="reports-date-pill-input"
            />
          </div>


          <button
            className="reports-btn-secondary"
            onClick={handlePrint}
            disabled={!reportHtml || loading}
          >
            <Printer size={16} />
            <span>Print</span>
          </button>

          <button
            className="reports-btn-secondary"
            onClick={handleDownload}
            disabled={!reportHtml || loading || downloading}
          >
            <Download size={16} />
            <span>{downloading ? 'Saving...' : 'Download'}</span>
          </button>
        </div>
      </div>

      <div className="reports-data-panel">
        {loading && (
          <div className="reports-fetch-overlay">
            <div className="reports-fetch-spinner" />
            <p>Loading report analysis...</p>
          </div>
        )}

        {error && !loading && (
          <div className="reports-feedback-card error">
            <AlertCircle size={44} />
            <h3>Report Unavailable</h3>
            <p>{error}</p>
            <p className="reports-feedback-hint">
              Selected: <strong>{formatDisplayDate(selectedDate, currentReport.paramType)}</strong>
            </p>
          </div>
        )}

        {!loading && !reportHtml && !error && (
          <div className="reports-feedback-card empty">
            <FileText size={44} />
            <h3>Compiling Report...</h3>
            <p>Please wait while the system retrieves the performance analysis for <strong>{formatDisplayDate(selectedDate, currentReport.paramType)}</strong>.</p>
          </div>
        )}

        {reportHtml && !loading && !error && (
          <div className="reports-canvas">
            <iframe
              key={cacheKey}
              srcDoc={reportHtml}
              title="Industrial Report Document"
              className="reports-doc-iframe"
              onLoad={handleIframeLoad}
              sandbox="allow-scripts allow-popups allow-forms allow-modals"
              style={{ minHeight: '800px' }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
