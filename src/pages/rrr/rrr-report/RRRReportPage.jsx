import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import API from "../../../api/axios";
import { Download, Printer, ArrowLeft, Plus } from "lucide-react";
import "./RRRReportPage.css";

const RRRReportPage = () => {
  const { date } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [plantInfo, setPlantInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const reportRef = useRef();

  // ─── Fetch Data ───────────────────────────────────────────────
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const plant_id = user?.plant?.id;
        if (!plant_id) throw new Error("Plant ID not found. Please log out and log in again.");

        const response = await API.get(`/api/rrr?date=${date}&plant_id=${plant_id}`);
        const allEntries = Array.isArray(response.data)
          ? response.data
          : response.data?.data ?? [];

        // Filter by date (backend returns all records for plant)
        const entries = allEntries.filter(e => e.entry_date === date);

        if (!entries || entries.length === 0)
          throw new Error("No data found for this date. Check the history page to verify your records.");

        // Enrich entries with client-side calculations
        const enrichedEntries = entries.map(enrichRow);

        // 🛡️ Dedup by digester_label
        const uniqueEntries = enrichedEntries.filter((item, index, self) =>
          index === self.findIndex((t) => t.digester_label === item.digester_label)
        );

        setRows(uniqueEntries);

        setPlantInfo({
          ad_name: user?.plant?.name || user?.plant?.ad_name || "RRR-Dig",
          plant_location: user?.plant?.location || user?.plant?.plant_location || "XXXX",
          client_name: user?.plant?.client_name || "XXXX",
        });
      } catch (err) {
        console.error("Report error:", err);
        setError(err.response?.data?.message || err.message);
      } finally {
        setLoading(false);
      }
    };

    if (date && user) fetchData();
  }, [date, user]);

  // ─── Client-side computation fallback ────────────────────────
  const enrichRow = (row) => {
    const r = { ...row };
    const round2 = (v) => (v === null || isNaN(v) ? null : Number(v.toFixed(2)));

    // TVFA
    if (r.tvfa_mg_l == null) {
      const raw = ((r.titration_ii_b * 101 - (r.titration_ii_a + 100)) * 1200) / 99.23;
      r.tvfa_mg_l = round2(raw);
    }

    // TAC / FOS_TAC
    const tac = r.titration_i_v1 != null ? round2(r.titration_i_v1 * 250) : null;
    if (r.total_inorganic_carbonate_buffering_capacity_tac_mg_l_caco3_equ == null) {
      r.total_inorganic_carbonate_buffering_capacity_tac_mg_l_caco3_equ = tac;
    }
    if (r.fos_tac == null) {
      const fos = round2(((r.titration_i_v2 - r.titration_i_v1) * 1.66 - 0.15) * 500);
      r.fos_tac = tac === 0 || tac == null ? null : round2(fos / tac);
    }

    // HRT
    if (r.hrt_days == null) {
      const total_fi = round2(
        (r.fs_added_to_ptt_kg_d + r.water_added_to_ptt_l +
          r.special_culture_added_to_ptt_l + r.water_added_to_fpt_l +
          r.rs_added_to_fpt_l) / 1000
      );
      r.hrt_days = total_fi === 0 || total_fi == null
        ? null
        : round2(r.designed_wv_of_ad_m3_or_kl / total_fi);
    }

    // Biogas Yield
    if (r.biogas_yield_m3_ton_fs == null) {
      r.biogas_yield_m3_ton_fs = r.fs_added_to_ptt_kg_d === 0
        ? null
        : round2((r.net_gas_produced_m3_d / r.fs_added_to_ptt_kg_d) * 1000);
    }

    // PHI label/color fallback
    if (r.phi_label == null && r.fos_tac != null) {
      const ft = r.fos_tac;
      if (ft < 0.3) { r.phi_label = "Very stable"; r.phi_color = "#1b5e20"; r.phi_action = "Normal"; }
      else if (ft < 0.5) { r.phi_label = "Stable"; r.phi_color = "#facc15"; r.phi_action = "Normal"; }
      else if (ft < 0.8) { r.phi_label = "Warning"; r.phi_color = "#f59e0b"; r.phi_action = "Controlled"; }
      else if (ft < 1.0) { r.phi_label = "Risk"; r.phi_color = "#ef4444"; r.phi_action = "Critical"; }
      else { r.phi_label = "Digester failure"; r.phi_color = "#000000"; r.phi_action = "Critical"; }
    } else if (r.phi_label && !r.phi_action) {
      const lbl = r.phi_label.toLowerCase();
      if (lbl.includes("stable") || lbl.includes("optimum")) r.phi_action = "Normal";
      else if (lbl.includes("warning")) r.phi_action = "Controlled";
      else r.phi_action = "Critical";
    }

    return r;
  };

  const fmt = (val) => {
    if (val === undefined || val === null || val === "") return "—";
    const n = Number(val);
    if (isNaN(n)) return val;
    return parseFloat(n.toFixed(2)).toString();
  };

  const formattedDate = (() => {
    try {
      return new Date(date + "T00:00:00").toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }).replace(/ /g, "-");
    } catch {
      return date;
    }
  })();

  const phiStyle = (label, color) => {
    if (!label) return { background: "#e0e0e0", color: "#000" };
    const l = label.toLowerCase();
    if (l === "digester failure") return { background: "#000000", color: "#ef4444" };
    if (l === "very stable") return { background: "#1b5e20", color: "#ffffff" };
    if (l === "stable") return { background: "#facc15", color: "#000000" };
    if (l === "warning") return { background: "#f59e0b", color: "#ffffff" };
    if (l === "risk") return { background: "#ef4444", color: "#ffffff" };
    if (color) {
      if (color.toLowerCase() === "#000000") return { background: "#000000", color: "#ef4444" };
      if (color.toLowerCase() === "#facc15") return { background: "#facc15", color: "#000000" };
      return { background: color, color: "#fff" };
    }
    return { background: "#9e9e9e", color: "#fff" };
  };

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);
      const html2pdf = (await import("html2pdf.js")).default;
      const el = reportRef.current;
      await html2pdf()
        .set({
          margin: [10, 10, 10, 10],
          filename: `RBHM_RRR_Report_${date}.pdf`,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, allowTaint: true, logging: false },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          pagebreak: { mode: ["css", "legacy"] },
        })
        .from(el)
        .save();
    } catch (err) {
      console.error("PDF error:", err);
      window.print();
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return (
    <div className="report-loading-screen">
      <div className="report-loading-content">
        <div className="w-12 h-12 rounded-full border-4 border-t-transparent border-[var(--accent-radium)] animate-spin mx-auto mb-4"></div>
        <p style={{ fontWeight: 600, color: "var(--text-main)" }}>Generating Report…</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="report-error-screen">
      <div className="report-error-content">
        <div style={{ fontSize: "3rem", marginBottom: 12 }}>⚠️</div>
        <p className="report-error-text">{error}</p>
        <button className="button" style={{ marginTop: 20 }} onClick={() => navigate(-1)}>← GO BACK</button>
      </div>
    </div>
  );

  const digesters = [...new Set(rows.map(r => r.digester_label || "D1"))];
  const isMulti = digesters.length > 1;
  const phi_action = rows[0]?.phi_action || "Continue standard operations.";

  const headerImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/headers/Header.png";
  const sigImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/signatures/signature.png";
  const stampImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/stamps/stamp.png";

  const DataRow = ({ label, values }) => (
    <tr>
      <td className={`report-cell ${isMulti ? 'report-multi-label-cell' : 'report-label-cell'}`}>{label}</td>
      {values.map((v, i) => (
        <td key={i} className="report-cell report-value-cell">{v}</td>
      ))}
    </tr>
  );

  const getVals = (key) =>
    digesters.map(d => {
      const row = rows.find(r => (r.digester_label || "D1") === d);
      return fmt(row?.[key]);
    });

  return (
    <div className="rrrreport-page">

      {/* ── Control Bar ── */}
      <div className="no-print glass-panel rrrreport-controls">
        <div className="rrrreport-controls-left">
          <button className="button rrrreport-btn-secondary" onClick={() => navigate("/module/rrr/history")}>
            <ArrowLeft size={18} style={{ marginRight: 8 }} /> BACK
          </button>
          <button className="button rrrreport-btn-secondary" onClick={() => navigate("/module/rrr")}>
            <Plus size={18} style={{ marginRight: 8 }} /> NEW ENTRY
          </button>
        </div>
        <div className="rrrreport-controls-right">
          <button className="button rrrreport-btn-secondary" onClick={() => window.print()}>
            <Printer size={18} style={{ marginRight: 8 }} /> PRINT
          </button>
          <button className="button rrrreport-btn-primary" disabled={downloading} onClick={handleDownloadPDF}>
            <Download size={18} style={{ marginRight: 8 }} /> {downloading ? 'SAVING...' : 'DOWNLOAD PDF'}
          </button>
        </div>
      </div>

      <div ref={reportRef} className="report-content-wrapper">
        <img src={headerImg} alt="Header" crossOrigin="anonymous" className="report-header-img" />

        <div className="report-title-section">
          DAILY RRR-DIG PERFORMANCE REPORT – BIOGAS PLANT AT {plantInfo.ad_name}<br />
          DATE: {formattedDate}
        </div>

        <div className="report-intro-text">
          Please find the Daily RRR-Dig performance report representing digester health, Biogas production, and RBHM expert advice notes for {formattedDate}.
        </div>

        <div className="report-section-hdr">1. Biogas Plant General Information</div>
        <table className="report-table"><tbody>
          <DataRow label="Client Name / Location" values={[`${plantInfo.client_name} / ${plantInfo.plant_location}`]} />
          <DataRow label="Capacity (TPD) / Biogas Capacity (m³/day)" values={[`${user?.plant?.feedstock_capacity_tpd || "—"} / ${user?.plant?.raw_biogas_capcity_m3_d || "—"}`]} />
          <DataRow label="Digester type / Technology used" values={[`${user?.plant?.digester_type || "CSTR"} / RBHM T`]} />
          <DataRow label="Primary Feedstock" values={[user?.plant?.primary_feedstock || "—"]} />
        </tbody></table>

        <div className="report-section-hdr">2. Operational & Digester Health Data</div>
        <table className="report-table">
          <thead>
            <tr>
              <th className="report-cell report-label-cell">Parameter / Units</th>
              {digesters.map((d, i) => <th key={i} className="report-cell report-value-cell" style={{ textAlign: "center", background: "#f2f2f2" }}>{d}</th>)}
            </tr>
          </thead>
          <tbody>
            <DataRow label="Total feedstock added to PTT (Kgs)" values={getVals("fs_added_to_ptt_kg_d")} />
            <DataRow label="Water added to PTT (litres)" values={getVals("water_added_to_ptt_l")} />
            <DataRow label="Total biogas produced (m³)" values={getVals("net_gas_produced_m3_d")} />
            <DataRow label="Avg Operating Temperature (°C)" values={getVals("avg_digester_temperature_deg_c")} />
            <DataRow label="pH of Digester Slurry (DS)" values={getVals("ph_of_ds")} />
            <DataRow label="TVFA (mg/L)" values={getVals("tvfa_mg_l")} />
            <DataRow label="TAC (mg/l as CaCO₃)" values={getVals("total_inorganic_carbonate_buffering_capacity_tac_mg_l_caco3_equ")} />
            <DataRow label="FOS:TAC Ratio" values={getVals("fos_tac")} />
          </tbody>
        </table>

        <div className="report-section-hdr">3. Plant Performance Indicators (Enriched Data)</div>
        <table className="report-table"><tbody>
          <DataRow label="Specific Biogas Yield (m³/ton of FS)" values={getVals("biogas_yield_m3_ton_fs")} />
          <DataRow label="Organic Loading Rate (OLR) (Kg-VS/m³/day)" values={getVals("olr_kg_vs_m3_d")} />
          <DataRow label="Hydraulic Retention Time (HRT) (Days)" values={getVals("hrt_days")} />
          <tr>
            <td className="report-cell report-label-cell">Plant Health Index (PHI)</td>
            {digesters.map((d, i) => {
              const row = rows.find(r => (r.digester_label || "D1") === d);
              const st = phiStyle(row?.phi_label, row?.phi_color);
              return (
                <td key={i} className="report-cell report-value-cell phi-badge" style={st}>
                  {row?.phi_label?.toUpperCase() || "—"}
                </td>
              );
            })}
          </tr>
        </tbody></table>

        <div className="report-section-hdr">4. RBHM Expert Advisory Notes</div>
        <div className="report-advice-box">
          <div className="report-advice-item"><b>Plant Status:</b> {rows[0]?.phi_label || "Unknown"}</div>
          <div className="report-advice-item"><b>Expert Recommendation:</b> {phi_action}</div>
          <div className="report-advice-notes">Notes: {rows[0]?.remarks || "None provided."}</div>
        </div>

        <div className="report-footer">
          <div className="report-footer-left">
            <b>Verified & Approved by</b><br /><br />
            <div className="report-signature-area">
              <b>Dr. Srinivas Jukuiri</b><br />
              MD & Chief Scientist, Renvitek Engineers LLP
            </div>
          </div>
          <div className="report-footer-right">
            <img src={sigImg} alt="Signature" crossOrigin="anonymous" className="report-sig-img" />
            <img src={stampImg} alt="Stamp" crossOrigin="anonymous" className="report-stamp-img" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default RRRReportPage;