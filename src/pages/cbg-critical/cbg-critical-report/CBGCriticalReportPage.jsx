import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import API from "../../../api/axios";
import { Download, Printer, ArrowLeft, Plus } from "lucide-react";
import "./CBGCriticalReportPage.css";

// ── PHI label helper only ──
// Reads pH and fos_tac from the digester backend record to determine stability label.
// All numeric fields are read directly in digRow lambdas to avoid 0→null coercion.
const calcDerived = (d) => {
  const pH    = Number(d.ph_of_ds  || 0);
  const fosTac = d.fos_tac != null ? Number(d.fos_tac) : 999;
  const ft    = isNaN(fosTac) ? 999 : fosTac;

  let phiLabel = "Risk", phiAction = "Critical";
  if (pH >= 7.0 && pH <= 7.8 && ft < 0.3)      { phiLabel = "Very stable"; phiAction = "Normal"; }
  else if (pH >= 6.8 && pH <= 8.0 && ft < 0.6) { phiLabel = "Stable";      phiAction = "Normal"; }
  else if (ft < 1.0)                            { phiLabel = "Warning";     phiAction = "Controlled"; }

  return { phiLabel, phiAction };
};

const CBGCriticalReportPage = () => {
  const { date } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [plantInfo, setPlantInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const reportRef = useRef();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");
        const plant_id = user?.plant?.id;
        if (!plant_id) throw new Error("Plant ID not found. Please refresh.");

        const res = await API.get(`/api/cbg-critical?date=${date}&plant_id=${plant_id}`);
        const data = Array.isArray(res.data) ? res.data : res.data?.data ?? [];
        const entries = data.filter(e => e.entry_date === date);
        if (!entries.length) throw new Error(`No data found for ${date}.`);

        setRows(entries);
        const p = user?.plant || {};
        setPlantInfo({
          ad_name:            p.ad_name || "CBG-Dig",
          plant_location:     p.plant_location || "—",
          client_name:        p.client_name || "—",
          feedstock_capacity: p.feedstock_capacity_tpd || "9 TPD",
          digester_type:      p.digester_type || "CSTR - Vertical/Horizontal",
          primary_feedstock:  p.primary_feedstock || "FW/VW/CD/Others",
          secondary_feedstock:p.secondary_feedstock || "FW/AD/CD/Others",
          operating_temp:     p.operating_temperature || "Mesophilic / Thermophilic",
          generated_by:       p.report_generated_by || "RENVITEK ENGINEERS LLP",
          technology:         p.technology_used || "RBHM T – Biogas Plant Health Monitoring",
        });
      } catch (err) {
        setError(err.response?.data?.message || err.message);
      } finally {
        setLoading(false);
      }
    };
    if (date && user) fetchData();
  }, [date, user, retryCount]);

  const fmt    = (v) => (v === null || v === undefined || v === "") ? "—" : v;
  const fmtNum = (v) => { if (v === null || v === undefined || v === "") return "—"; const n = Number(v); return isNaN(n) ? "—" : parseFloat(n.toFixed(2)); };

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);
      const html2pdf = (await import("html2pdf.js")).default;
      await html2pdf().set({
        margin: [8, 8, 8, 8],
        filename: `RBHM_CBGCritical_Report_${date}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, allowTaint: true, logging: false },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        pagebreak: { mode: ["css", "legacy"] },
      }).from(reportRef.current).save();
    } catch (err) {
      window.print();
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return (
    <div className="report-loading-screen">
      <div className="report-loading-content">
        <div className="w-12 h-12 rounded-full border-4 border-t-transparent border-[var(--accent-orange)] animate-spin mx-auto mb-4"></div>
        <p style={{ fontWeight: 600, color: "var(--text-main)" }}>Generating CBG Critical Report...</p>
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

  const headerImg    = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/headers/Header.png";
  const signatureImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/signatures/signature.png";
  const stampImg     = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/stamps/stamp.png";

  const batch = rows[0];
  let digesters = batch?.digesters || [];
  if (typeof digesters === "string") { try { digesters = JSON.parse(digesters); } catch { digesters = []; } }

  const sortedPlantDigesters = [...(user?.plant?.digesters || [])].sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
  const orderMap = {};
  sortedPlantDigesters.forEach((pd, idx) => { orderMap[pd.digester_name] = idx; });
  const sortedDigesters = [...digesters].sort((a, b) => (orderMap[a.digester] ?? 999) - (orderMap[b.digester] ?? 999));

  const enriched = sortedDigesters.map(d => {
    const calc = calcDerived(d);
    const label = d.phi_label ?? calc.phiLabel;
    const action = d.phi_action ?? calc.phiAction;
    const color = d.phi_color || (
      label === "Risk"           ? "#ef4444" :
      label === "Digester failure"? "#000000" :
      label === "Very stable"    ? "#1b5e20" :
      label === "Stable"         ? "#facc15" : "#f59e0b"
    );
    return { ...d, ...calc, phi_label: label, phi_action: action, phi_color: color };
  });

  // Whole-plant biogas & CBG metrics — read directly from backend batch record
  const cbgProdKg = Number(batch?.cbg_production || 0);
  // SEC: use backend value; fall back to frontend calc only if backend is 0
  const sec = (batch?.sec != null && batch.sec !== "0" && Number(batch.sec) !== 0)
                ? batch.sec
                : (cbgProdKg > 0 ? (Number(batch?.eb_reading ?? batch?.power_consumption ?? 0) / cbgProdKg).toFixed(3) : "—");
  // SBY & SMY: plant-level fields from backend (NOT per-digester)
  const sby  = batch?.biogas_yield_m3_kg_vs;
  const smy  = batch?.ch4_yield_m3_kg_vs;
  // BYRE & MYRE: use backend values directly
  const byre = batch?.byre;
  const myre = batch?.myre;

  const reportDateStr = new Date(date).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

  // ── Color helpers ──────────────────────────────────────────────
  // Returns inline style: green (good), yellow (warning), red (bad), neutral (no data)
  const clrRange = (val, min, max) => {
    const n = Number(val);
    if (val === "—" || val === null || val === undefined || val === "" || isNaN(n)) return {};
    if (n >= min && n <= max) return { background: "#d4edda", color: "#155724", fontWeight: 700 };
    // narrow warning band: 10% outside range
    const wMin = min - Math.abs(min) * 0.1;
    const wMax = max + Math.abs(max) * 0.1;
    if (n >= wMin && n <= wMax) return { background: "#fff3cd", color: "#856404", fontWeight: 700 };
    return { background: "#f8d7da", color: "#721c24", fontWeight: 700 };
  };
  const clrBelow = (val, max) => {
    const n = Number(val);
    if (val === "—" || val === null || val === undefined || val === "" || isNaN(n)) return {};
    if (n <= max) return { background: "#d4edda", color: "#155724", fontWeight: 700 };
    if (n <= max * 1.15) return { background: "#fff3cd", color: "#856404", fontWeight: 700 };
    return { background: "#f8d7da", color: "#721c24", fontWeight: 700 };
  };
  // For ORP: ideal is negative range (-400 to -250 mV) per backend edge function
  const clrORP = (val) => {
    const n = Number(val);
    if (isNaN(n) || val === "—" || val === null || val === "") return {};
    if (n >= -400 && n <= -250) return { background: "#d4edda", color: "#155724", fontWeight: 700 };
    if (n > -250 && n <= 0)     return { background: "#fff3cd", color: "#856404", fontWeight: 700 };
    return { background: "#f8d7da", color: "#721c24", fontWeight: 700 };
  };
  // Plant-wide colored cell helper
  const valCell = (val, colorStyle = {}) => (
    <td className={C} style={{ textAlign: "center", ...colorStyle }}>{fmt(val)}</td>
  );

  // table helpers
  const C = "crit-cell";        // generic cell
  const CH = "crit-cell crit-hdr-cell";  // label/header cell
  const CI = "crit-cell crit-ideal-cell"; // ideal range cell

  const digHeaders = (
    <tr className="crit-col-hdr-row">
      <td className={CH} style={{ width: "30%" }}>Parameter</td>
      <td className={CI} style={{ width: "12%" }}>Ideal Range</td>
      {enriched.map((d, i) => (
        <td key={i} className="crit-cell crit-digester-hdr">{d.digester || `D${i + 1}`}</td>
      ))}
    </tr>
  );

  const digRow = (label, ideal, valFn, colorFn) => (
    <tr key={label}>
      <td className={CH}>{label}</td>
      <td className={CI}>{ideal}</td>
      {enriched.map((d, i) => {
        const val = valFn(d);
        const colorStyle = colorFn ? colorFn(val) : {};
        return <td key={i} className={C} style={{ textAlign: "center", ...colorStyle }}>{fmt(val)}</td>;
      })}
    </tr>
  );

  return (
    <div className="crit-report-page">

      {/* ── Control Bar ── */}
      <div className="no-print glass-panel crit-controls">
        <div className="crit-controls-left">
          <button className="button crit-btn-secondary" onClick={() => navigate("/module/cbg-critical/history")}>
            <ArrowLeft size={16} style={{ marginRight: 6 }} /> BACK
          </button>
          <button className="button crit-btn-secondary" onClick={() => navigate("/module/cbg-critical")}>
            <Plus size={16} style={{ marginRight: 6 }} /> NEW ENTRY
          </button>
        </div>
        <div className="crit-controls-right">
          <button className="button crit-btn-secondary" onClick={() => window.print()}>
            <Printer size={16} style={{ marginRight: 6 }} /> PRINT
          </button>
          <button className="button crit-btn-primary" disabled={downloading} onClick={handleDownloadPDF}>
            <Download size={16} style={{ marginRight: 6 }} /> {downloading ? "SAVING..." : "DOWNLOAD PDF"}
          </button>
        </div>
      </div>

      {/* ── Report Wrapper ── */}
      <div ref={reportRef} className="crit-report-wrapper">

        {/* HEADER IMAGE */}
        <img src={headerImg} alt="Renvitek Header" crossOrigin="anonymous" className="crit-header-img" />

        {/* REPORT TITLE */}
        <div className="crit-title-bar">BIOGAS-CBG PLANT – CRITICAL ANALYSIS REPORT</div>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* SECTION: Project & Plant Information                   */}
        {/* ═══════════════════════════════════════════════════════ */}
        <div className="crit-section-hdr">Project &amp; Plant Information</div>
        <table className="crit-table"><tbody>
          <tr><td className={CH}>Project Name</td><td className={C}>{fmt(plantInfo?.ad_name)}</td></tr>
          <tr><td className={CH}>Plant Location</td><td className={C}>{fmt(plantInfo?.plant_location)}</td></tr>
          <tr><td className={CH}>Client Name</td><td className={C}>{fmt(plantInfo?.client_name)}</td></tr>
          <tr><td className={CH}>Plant Capacity</td><td className={C}>{fmt(plantInfo?.feedstock_capacity)}</td></tr>
          <tr><td className={CH}>Digester Type</td><td className={C}>{fmt(plantInfo?.digester_type)}</td></tr>
          <tr><td className={CH}>Primary Feedstock</td><td className={C}>{fmt(plantInfo?.primary_feedstock)}</td></tr>
          <tr><td className={CH}>Secondary Feedstock</td><td className={C}>{fmt(plantInfo?.secondary_feedstock)}</td></tr>
          <tr><td className={CH}>Operating Temperature</td><td className={C}>{fmt(plantInfo?.operating_temp)}</td></tr>
          <tr><td className={CH}>Report Generated By</td><td className={C}>{fmt(plantInfo?.generated_by)}</td></tr>
          <tr><td className={CH}>Technology Used</td><td className={C}>{fmt(plantInfo?.technology)}</td></tr>
          <tr><td className={CH}>Report Date</td><td className={C}>{reportDateStr}</td></tr>
        </tbody></table>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* SECTION: Core Process Parameters                       */}
        {/* ═══════════════════════════════════════════════════════ */}
        <div className="crit-section-hdr">Core Process Parameters (Individual Digester)</div>
        <table className="crit-table"><tbody>
          {digHeaders}
          {digRow("pH", "7.0 – 7.6",                                 d => d.ph_of_ds,   v => clrRange(v, 7.0, 7.6))}
          {digRow("ORP (Oxidation–Reduction Potential) (mV)", "-250 to -400", d => d.orp, v => clrORP(v))}
          {digRow("HRT (days)", "30 – 35",                           d => fmtNum(d.hrt),  v => clrRange(v, 30, 35))}
          {digRow("VSLR (Kg VS/m³·day)", "2.0 – 4.0",               d => fmtNum(d.vslr), v => clrRange(v, 2.0, 4.0))}
        </tbody></table>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* SECTION: Biological Health Indicators                  */}
        {/* ═══════════════════════════════════════════════════════ */}
        <div className="crit-section-hdr">Biological Health Indicators (Individual Digester)</div>
        <table className="crit-table"><tbody>
          {digHeaders}
          {/* All fields read directly from backend digester record */}
          {digRow("FOS/TAC Ratio",                                   "0.25 – 0.40",  d => fmtNum(d.fos_tac),  v => clrRange(v, 0.25, 0.40))}
          {digRow("Partial Alkalinity (PA) – mg/L as CaCO₃",        "2500 – 4000",  d => fmtNum(d.pa),        v => clrRange(v, 2500, 4000))}
          {digRow("Intermediate Alkalinity (IA) – mg/L as CaCO₃",   "500 – 1500",   d => fmtNum(d.ia),        v => clrRange(v, 500, 1500))}
          {digRow("IA/PA Ratio",                                      "0.2 – 0.4",    d => fmtNum(d.ia_pa),     v => clrRange(v, 0.2, 0.4))}
          {digRow("TVFA (mg/L as Acetic Acid)",                      "<5000",        d => fmtNum(d.tvfa),      v => clrBelow(v, 5000))}
          {digRow("Total Alkalinity (TA) – mg/L as CaCO₃",          "3000 – 6000",  d => fmtNum(d.ta),        v => clrRange(v, 3000, 6000))}
          {digRow("SMA (mL CH₄/g VS/day)",                           "0.25 – 0.40",  d => fmt(d.sma))}
          {digRow("F/M Ratio",                                        "0.20 – 0.40",  d => fmt(d.fm_ratio))}
          {digRow("Total Ammonia-N (mg/L) – TAN",                    "<1500",        d => fmt(d.tan),           v => clrBelow(v, 1500))}
        </tbody></table>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* SECTION: Slurry Characteristics                        */}
        {/* ═══════════════════════════════════════════════════════ */}
        <div className="crit-section-hdr">Slurry Characteristics (ADS) (Individual Digester)</div>
        <table className="crit-table"><tbody>
          {digHeaders}
          {digRow("TS (%)", "8 – 12", d => "—")}
          {digRow("VS (% of FS)", "75 – 85", d => "—")}
          {digRow("C/N Ratio", "25 – 30", d => "—")}
        </tbody></table>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* SECTION: Digestate Characteristics                     */}
        {/* ═══════════════════════════════════════════════════════ */}
        <div className="crit-section-hdr">Digestate Characteristics (Individual Digester)</div>
        <table className="crit-table"><tbody>
          {digHeaders}
          {digRow("TS (%)", "8 – 12", d => "—")}
          {digRow("VS (% of FS)", "75 – 85", d => "—")}
          {digRow("TS Degradation (%)", "50 – 65", d => "—")}
          {digRow("VS Degradation (%)", "65 – 85", d => "—")}
        </tbody></table>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* SECTION: Biogas Production Parameters (Whole Plant)    */}
        {/* ═══════════════════════════════════════════════════════ */}
        <div className="crit-section-hdr">Biogas Production Parameters (Whole Plant)</div>
        <table className="crit-table"><tbody>
          <tr className="crit-col-hdr-row">
            <td className={CH} style={{ width: "50%" }}>Parameter</td>
            <td className={CI} style={{ width: "20%" }}>Ideal Range</td>
            <td className="crit-cell crit-digester-hdr" style={{ width: "30%" }}>Values</td>
          </tr>
          <tr><td className={CH}>SBY (m³/kg VS added)</td><td className={CI}>0.5 – 2.0</td>{valCell(fmtNum(sby), clrRange(sby, 0.5, 2.0))}</tr>
          <tr><td className={CH}>Methane (%)</td><td className={CI}>55 – 65</td>{valCell(fmt(batch?.ch4_percent_raw), clrRange(batch?.ch4_percent_raw, 55, 65))}</tr>
          <tr><td className={CH}>SMY (m³ CH₄/kg VS added)</td><td className={CI}>0.2 – 0.45</td>{valCell(fmtNum(smy), clrRange(smy, 0.2, 0.45))}</tr>
          <tr><td className={CH}>Biogas Yield Realization Efficiency (BYRE) (%)</td><td className={CI}>75 – 85</td>{valCell(fmt(byre), clrRange(byre, 75, 85))}</tr>
          <tr><td className={CH}>Methane Yield Realization Efficiency (MYRE) (%)</td><td className={CI}>70 – 90</td>{valCell(fmt(myre), clrRange(myre, 70, 90))}</tr>
          <tr><td className={CH}>H₂S (ppm)</td><td className={CI}>&lt;2000</td>{valCell(fmt(batch?.h2s_ppm_raw), clrBelow(batch?.h2s_ppm_raw, 2000))}</tr>
        </tbody></table>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* SECTION: Raw Biogas Composition                        */}

        <div className="crit-section-hdr">CBG-Upgradation Unit Performance (Whole Plant)</div>
        <table className="crit-table"><tbody>
          <tr className="crit-col-hdr-row">
            <td className={CH} style={{ width: "50%" }}>Parameter</td>
            <td className={CI} style={{ width: "20%" }}>Ideal Range</td>
            <td className="crit-cell crit-digester-hdr" style={{ width: "30%" }}>Values</td>
          </tr>
          <tr><td className={CH}>SEC (kWh/kg of CBG)</td>            <td className={CI}>0.22 – 0.30</td>{valCell(fmt(sec), clrRange(sec, 0.22, 0.30))}</tr>
          <tr><td className={CH}>Methane Recovery Efficiency (%)</td><td className={CI}>95 – 99</td>{valCell(fmt(batch?.methane_recovery_efficiency), clrRange(batch?.methane_recovery_efficiency, 95, 99))}</tr>
          <tr><td className={CH}>Slippage (Vent Loss) (%)</td>       <td className={CI}>1 – 5</td>{valCell(fmt(batch?.slippage_vent_loss), clrRange(batch?.slippage_vent_loss, 1, 5))}</tr>
        </tbody></table>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* SECTION: RBHM Critical Performance Assessment          */}
        {/* ═══════════════════════════════════════════════════════ */}
        <div className="crit-section-hdr">RBHM Critical Performance Assessment</div>
        <table className="crit-table"><tbody>
          <tr><td className={CH} style={{width:"50%"}}>Digestors Stability</td><td className={C}>{enriched.length > 0 ? enriched.map(d => d.phi_label).join(", ") : "—"}</td></tr>
          <tr><td className={CH}>Biogas Production Performance</td><td className={C}>—</td></tr>
          <tr><td className={CH}>CBG Upgradation Unit Efficiency</td><td className={C}>—</td></tr>
          <tr><td className={CH}>Overall Plant Health Index (PHI)</td><td className={C}>—</td></tr>
          <tr><td className={CH}>Major Issues Identified</td><td className={C}>—</td></tr>
          <tr><td className={CH}>Immediate Action Required</td><td className={C}>Yes / No</td></tr>
        </tbody></table>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* SECTION: Expert Advisory Notes                         */}
        {/* ═══════════════════════════════════════════════════════ */}
        <div className="crit-section-hdr">RBHM Expert Advisory Notes</div>
        <div className="crit-advice-box">
          <ul style={{ margin: 0, paddingLeft: "1.2rem" }}>
            {batch?.remarks
              ? batch.remarks.split("\n").map((line, i) => <li key={i}>{line}</li>)
              : <li style={{ color: "#555" }}>No advisory notes provided.</li>
            }
          </ul>
        </div>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* FOOTER                                                  */}
        {/* ═══════════════════════════════════════════════════════ */}
        <div className="crit-footer">
          <div className="crit-footer-left">
            <div style={{ fontWeight: 700, marginBottom: 4 }}>AUTHORIZED SIGNATORY</div>
            <br /><br />
            <img src={signatureImg} alt="Signature" crossOrigin="anonymous" className="crit-sig-img" />
            <br />
            <strong>Dr. Srinivas Jukuiri</strong><br />MD &amp; Chief Scientist
          </div>
          <div className="crit-footer-right">
            <img src={stampImg} alt="Stamp" crossOrigin="anonymous" className="crit-stamp-img" />
          </div>
        </div>

      </div>
    </div>
  );
};

export default CBGCriticalReportPage;