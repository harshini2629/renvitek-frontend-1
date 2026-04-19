import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { Download, Printer, ArrowLeft, Plus, Loader2 } from "lucide-react";
import { getDailyRRRReport } from "../../../services/reportService";
import { exportReportToPDF, printReport } from "../../../utils/pdfExport";
import "./RRRReportPage.css";

const RRRReportPage = () => {
  const { date } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [reportHtml, setReportHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const iframeRef = useRef();

  useEffect(() => {
    const fetchReport = async () => {
      try {
        setLoading(true);
        setError("");
        const plant_id = user?.plant?.id;
        if (!plant_id) throw new Error("Plant ID not found. Please log in again.");

        const pName = user?.plant?.plant_name || user?.plant?.ad_name || 'Plant';
        const cName = user?.plant?.client_name || user?.client_name || 'Client';
        // Passing 'date' directly; service handles YYYY-MM-DD formatting internally
        const res = await getDailyRRRReport(plant_id, date, pName, cName);
        if (!res.html && (res.empty || res.message?.includes("No data"))) {
          throw new Error(`The report for ${date} is not yet available.`);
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
      await exportReportToPDF(reportHtml, `RBHM_RRR_Report_${date}.pdf`);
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
        <Loader2 className="animate-spin h-12 w-12 text-[var(--accent-radium)] mb-4 mx-auto" />
        <p style={{ fontWeight: 600, color: "var(--text-main)" }}>Fetching Backend RRR Report...</p>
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
    <div className="rrrreport-page">
      {/* ── Control Bar ── */}
      <div className="no-print glass-panel rrrreport-controls">
        <div className="rrrreport-controls-left">
          <button className="button rrrreport-btn-secondary" onClick={() => navigate("/module/rrr/history")}>
            <ArrowLeft size={18} /> BACK
          </button>
          <button className="button rrrreport-btn-secondary" onClick={() => navigate("/module/rrr")}>
            <Plus size={18} /> NEW ENTRY
          </button>
        </div>
        <div className="rrrreport-controls-right">
          <button className="button rrrreport-btn-secondary" onClick={handlePrint}>
            <Printer size={18} /> PRINT
          </button>
          <button className="button rrrreport-btn-primary" disabled={downloading} onClick={handleDownloadPDF}>
            <Download size={18} /> {downloading ? "SAVING..." : "DOWNLOAD PDF"}
          </button>
        </div>
      </div>

      {/* ── Iframe Wrapper ── */}
      <div className="rrrreport-iframe-wrapper" style={{ maxWidth: "800px", margin: "0 auto" }}>
        <iframe
          ref={iframeRef}
          srcDoc={reportHtml}
          title="Official RRR Report"
          className="rrrreport-iframe"
          onLoad={(e) => {
            e.target.style.height = e.target.contentWindow.document.body.scrollHeight + 'px';
          }}
        />
      </div>
    </div>
  );
};

export default RRRReportPage;