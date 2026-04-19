import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { Download, Printer, ArrowLeft, Plus, Loader2 } from "lucide-react";
import { getDailyCBGCriticalReport } from "../../../services/reportService";
import { exportReportToPDF, prepareReportHtml, printReport } from "../../../utils/pdfExport";
import "./CBGCriticalReportPage.css";

const CBGCriticalReportPage = () => {
  const { date } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [reportHtml, setReportHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const iframeRef = useRef();
  const preparedReportHtml = prepareReportHtml(reportHtml);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        setLoading(true);
        setError("");
        const plant_id = user?.plant?.id;
        if (!plant_id) throw new Error("Plant ID not found. Please log in again.");

        const pName = user?.plant?.plant_name || user?.plant?.ad_name || 'Plant';
        const cName = user?.plant?.client_name || user?.client_name || 'Client';
        const res = await getDailyCBGCriticalReport(plant_id, date, pName, cName);
        if (!res.html && (res.empty || res.message?.includes("No data"))) {
          throw new Error(`The critical report for ${date} is not yet available.`);
        }

        setReportHtml(res.html);
      } catch (err) {
        setError(err.message || "Failed to load report.");
      } finally {
        setLoading(false);
      }
    };

    if (date && user) fetchReport();
  }, [date, user, retryCount]);

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);
      await exportReportToPDF(reportHtml, `RBHM_CBGCritical_Report_${date}.pdf`);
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
        <p style={{ fontWeight: 600, color: "var(--text-main)" }}>Fetching Backend Report...</p>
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
    <div className="crit-report-page">
      {/* ── Control Bar ── */}
      <div className="no-print glass-panel crit-controls">
        <div className="crit-controls-left">
          <button className="button crit-btn-secondary" onClick={() => navigate("/module/cbg-critical/history")}>
            <ArrowLeft size={16} /> BACK
          </button>
          <button className="button crit-btn-secondary" onClick={() => navigate("/module/cbg-critical")}>
            <Plus size={16} /> NEW ENTRY
          </button>
        </div>
        <div className="crit-controls-right">
          <button className="button crit-btn-secondary" onClick={handlePrint}>
            <Printer size={16} /> PRINT
          </button>
          <button className="button crit-btn-primary" disabled={downloading} onClick={handleDownloadPDF}>
            <Download size={16} /> {downloading ? "SAVING..." : "DOWNLOAD PDF"}
          </button>
        </div>
      </div>

      {/* ── Isolated Report Iframe ── */}
      <div className="crit-report-iframe-wrapper" style={{ maxWidth: "800px", margin: "0 auto" }}>
        <iframe
          ref={iframeRef}
          srcDoc={preparedReportHtml}
          title="Official CBG-Critical Report"
          className="crit-report-iframe"
          onLoad={(e) => {
            // Adjust height if possible, though a fixed height or min-height is safer
            e.target.style.height = e.target.contentWindow.document.body.scrollHeight + 'px';
          }}
        />
      </div>
    </div>
  );
};

export default CBGCriticalReportPage;
