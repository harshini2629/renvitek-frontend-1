import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { Download, Printer, ArrowLeft, Loader2 } from "lucide-react";
import { getMonthlyCBGReport } from "../../../services/reportService";
import { exportReportToPDF, printReport } from "../../../utils/pdfExport";
import "./CBGMonthlyReportPage.css";

const CBGMonthlyReportPage = () => {
  const { year, month } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [reportHtml, setReportHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const iframeRef = useRef();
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

  const monthName = new Date(year, month - 1).toLocaleString("en-GB", { month: "long" });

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

  const handleIframeLoad = () => {
    try {
      lastHeightRef.current = 0;
    } catch (_) {}
  };

  useEffect(() => {
    const fetchReport = async () => {
      try {
        setLoading(true);
        setError("");
        const plant_id = user?.plant?.id;
        if (!plant_id) throw new Error("Plant ID not found. Please log in again.");

        const pName = user?.plant?.plant_name || user?.plant?.ad_name || 'Plant';
        const cName = user?.plant?.client_name || user?.client_name || 'Client';
        const res = await getMonthlyCBGReport(plant_id, `${year}-${month}`, pName, cName);
        if (!res.html && (res.empty || res.message?.includes("No data"))) {
          throw new Error(`The monthly CBG report for ${monthName} ${year} is not yet available.`);
        }
        
        setReportHtml(res.html);
      } catch (err) {
        setError(err.message || "Failed to load monthly CBG report.");
      } finally {
        setLoading(false);
      }
    };

    if (year && month && user) fetchReport();
  }, [year, month, user, retryCount, monthName]);

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);
      await exportReportToPDF(reportHtml, `RBHM_CBG_Monthly_${monthName}_${year}.pdf`);
    } catch (err) {
      console.error("PDF download error:", err);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    printReport(reportHtml);
  };

  if (loading) return (
    <div className="report-loading-screen">
      <div className="report-loading-content">
        <Loader2 className="animate-spin h-12 w-12 text-[var(--accent-orange)] mb-4 mx-auto" />
        <p style={{ fontWeight: 600, color: "var(--text-main)" }}>Generating Monthly CBG Report...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="report-error-screen">
      <div className="report-error-content">
        <div style={{ fontSize: "3rem", marginBottom: 12 }}>⚠️</div>
        <p className="report-error-text">{error}</p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 20 }}>
          <button className="button" onClick={() => setRetryCount(c => c + 1)}>RETRY</button>
          <button className="button" onClick={() => navigate(-1)}>GO BACK</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="cbgmonthly-page">
      {/* ── Control Bar ── */}
      <div className="no-print glass-panel cbgmonthly-controls">
        <button className="button cbgmonthly-btn-secondary" onClick={() => navigate("/module/cbg/history")}>
          <ArrowLeft size={18} /> BACK
        </button>
        <div className="cbgmonthly-controls-right">
          <button className="button cbgmonthly-btn-secondary" onClick={handlePrint}>
            <Printer size={18} /> PRINT
          </button>
          <button className="button cbgmonthly-btn-primary" disabled={downloading} onClick={handleDownloadPDF}>
            <Download size={18} /> {downloading ? "SAVING..." : "DOWNLOAD PDF"}
          </button>
        </div>
      </div>

      {/* ── Iframe Wrapper ── */}
      <div className="cbgmonthly-iframe-wrapper">
        <iframe
          ref={iframeRef}
          srcDoc={reportHtml}
          title="Monthly CBG Report"
          className="cbgmonthly-iframe"
          onLoad={handleIframeLoad}
          sandbox="allow-scripts allow-popups allow-forms allow-modals"
          style={{ width: "100%", border: "none" }}
        />
      </div>
    </div>
  );
};

export default CBGMonthlyReportPage;
