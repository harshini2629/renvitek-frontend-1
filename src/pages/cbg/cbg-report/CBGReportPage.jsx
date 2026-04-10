import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import API from "../../../api/axios";
import { Download, Printer, ArrowLeft, Plus } from "lucide-react";
import "./CBGReportPage.css";

// ─── Derived metric calculations ────────────────────────────────────────────
const calcDerived = (d) => {
  const v1 = Number(d.titration_v1 || 0);
  const v2 = Number(d.titration_v2 || 0);
  const a = Number(d.titration_a || 0);
  const b = Number(d.titration_b || 0);
  const wv = Number(d.wv_of_ad || 0);
  const fi = Number(d.max_feed_inlet_fi || 1);
  const fsKg = Number(d.fs_added_to_ptt || 0) + Number(d.rs_added_to_fpt || 0);
  const ng = Number(d.net_gas_produced || 0);
  const ch4PctRaw = Number(d.ch4_percent_raw || 0) / 100;

  const tac = v1 > 0 ? +(v1 * 250).toFixed(2) : null;
  const fos = (v1 > 0 && v2 > 0) ? +(((v2 - v1) * 1.66 - 0.15) * 500).toFixed(2) : null;
  const fosTac = (tac && fos !== null) ? +(fos / tac).toFixed(2) : null;
  const tvfa = (a > 0 && b > 0) ? +(((b * 101) - (a + 100)) * 1200 / 99.23).toFixed(2) : null;
  
  // VSLR calculation: (Feed_Inlet * VS%) / (WV / 1000)
  // Assuming 25% (0.25) as a standard VS% if not specified
  const vslr = (fi > 0 && wv > 0) ? +((fi * 0.25) / (wv / 1000)).toFixed(2) : null;
  
  const hrt = (wv > 0 && fi > 0) ? +(wv / fi).toFixed(2) : null;
  
  // Biogas Yield per Ton FS: Net_Gas / (FS_Kg / 1000)
  const biogasYieldTonFs = (ng > 0 && fsKg > 0) ? +(ng / (fsKg / 1000)).toFixed(2) : null;
  
  // SBY (m3/kg VS added): (Yield per Ton / 1000) / VS%
  const sby = biogasYieldTonFs ? +(biogasYieldTonFs / 1000 / 0.21).toFixed(2) : null; 
  
  // SMY (m3 CH4 / kg VS added): SBY * CH4%
  const smy = (sby && ch4PctRaw > 0) ? +(sby * ch4PctRaw).toFixed(2) : null;

  const pH = Number(d.ph_of_ds || 0);
  let phiLabel = "Risk";
  let phiAction = "Critical";
  const ft = fosTac ?? 999;

  if (pH >= 7.0 && pH <= 7.8 && ft < 0.3) {
    phiLabel = "Very stable";
    phiAction = "Normal";
  } else if (pH >= 6.8 && pH <= 8.0 && ft < 0.6) {
    phiLabel = "Stable";
    phiAction = "Normal";
  } else if (ft < 1.0) {
    phiLabel = "Warning";
    phiAction = "Controlled";
  } else {
    phiLabel = "Risk";
    phiAction = "Critical";
  }

  return { tac, fosTac, tvfa, vslr, hrt, biogasYieldTonFs, sby, smy, phiLabel, phiAction };
};

const CBGReportPage = () => {
  const { date } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [plantInfo, setPlantInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const reportRef = useRef();
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");
        const plant_id = user?.plant?.id;
        if (!plant_id) throw new Error("Plant ID not found. Please refresh and try again.");

        const response = await API.get(`/api/cbg?date=${date}&plant_id=${plant_id}`);
        const allEntries = Array.isArray(response.data) ? response.data : response.data?.data ?? [];
        const entries = allEntries.filter(e => e.entry_date === date);

        if (!entries || entries.length === 0) throw new Error(`No data found for ${date}.`);

        setRows(entries);
        
        const p = user?.plant || {};
        setPlantInfo({
          ad_name: p.ad_name || p.name || "CBG-Plant",
          plant_location: p.plant_location || p.location || "—",
          client_name: p.client_name || "—",
          feedstock_capacity: p.feedstock_capacity_tpd || "—",
          raw_biogas_capacity: p.raw_biogas_capcity_m3_d || "100",
          cbg_capacity: p.cbg_capacity_kg_day || "—",
          digester_type: p.digester_type || "CSTR - Vertical/Horizontal",
          primary_feedstock: p.primary_feedstock || "FW/VW/CD/Others",
          secondary_feedstock: p.secondary_feedstock || "FW/VW/CD/Others",
          operating_temp: p.operating_temperature || "Mesophilic / Thermophilic",
          generated_by: p.report_generated_by || "RENVITEK ENGINEERS LLP",
          technology: p.technology_used || "RBHM T – Biogas Plant Health Monitoring"
        });
      } catch (err) {
        console.error("Report error:", err);
        setError(err.response?.data?.message || err.message);
      } finally {
        setLoading(false);
      }
    };
    if (date && user) fetchData();
  }, [date, user, retryCount]);

  const fmt = (val) => (val === undefined || val === null || val === "") ? "—" : val;
  const fmtNum = (val) => {
    if (val === undefined || val === null || val === "") return "—";
    const n = Number(val);
    return isNaN(n) ? val : parseFloat(n.toFixed(2));
  };

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);
      const html2pdf = (await import("html2pdf.js")).default;
      await html2pdf()
        .set({
          margin: [10, 10, 10, 10],
          filename: `RBHM_CBG_Report_${date}.pdf`,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, allowTaint: true, logging: false },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          pagebreak: { mode: ["css", "legacy"] },
        })
        .from(reportRef.current)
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
        <div className="w-12 h-12 rounded-full border-4 border-t-transparent border-[var(--accent-orange)] animate-spin mx-auto mb-4"></div>
        <p style={{ fontWeight: 600, color: "var(--text-main)" }}>Generating CBG Report...</p>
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

  const headerImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/headers/Header.png";
  const signatureImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/signatures/signature.png";
  const stampImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/stamps/stamp.png";

  const batch = rows[0];
  let digesters = batch?.digesters || [];

  // Safely parse digesters if it's a JSON string
  if (typeof digesters === "string") {
    try {
      digesters = JSON.parse(digesters);
    } catch (e) {
      console.error("Failed to parse digesters JSON:", e);
      digesters = [];
    }
  }

  // 1. Sorting: Respect display_order from plant info if available
  const sortedPlantDigesters = [...(user?.plant?.digesters || [])].sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
  const orderMap = {};
  sortedPlantDigesters.forEach((pd, idx) => { orderMap[pd.digester_name] = idx; });

  const sortedDigesters = [...digesters].sort((a, b) => {
    const orderA = orderMap[a.digester] ?? 999;
    const orderB = orderMap[b.digester] ?? 999;
    return orderA - orderB;
  });

  const enrichedDigesters = sortedDigesters.map(d => {
    const calc = calcDerived(d);
    const label = d.phi_label ?? calc.phiLabel;
    const action = d.phi_action ?? calc.phiAction;
    const color = d.phi_color || (
      label === "Risk" ? "#ef4444" :
        label === "Digester failure" ? "#000000" :
          label === "Very stable" ? "#1b5e20" :
            label === "Stable" ? "#facc15" : "#f59e0b"
    );
    return { ...d, phi_label: label, phi_action: action, phi_color: color, ...calc };
  });

  // 2. Efficiency Calculation (Align with Backend)
  const totalFsTpd = enrichedDigesters.reduce((sum, d) => sum + (Number(d.fs_added_to_ptt || 0) / 1000), 0);
  const cbgProdTons = Number(batch?.cbg_production || 0) / 1000;
  const efficiency = totalFsTpd > 0 ? ((cbgProdTons / totalFsTpd) * 100).toFixed(3) : "0.000";
  const powerCons = Number(batch?.eb_reading ?? batch?.power_consumption ?? 0);
  const sec = cbgProdTons > 0 ? (powerCons / cbgProdTons).toFixed(2) : "0.00";
  
  const reportDateStr = new Date(date).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
  const colW = digesters.length > 0 ? `${Math.floor(70 / digesters.length)}%` : "30%";

  return (
    <div className="cbgreport-page">
      
      {/* ── Control Bar ── */}
      <div className="no-print glass-panel cbgreport-controls">
        <div className="cbgreport-controls-left">
          <button className="button cbgreport-btn-secondary" onClick={() => navigate("/module/cbg/history")}>
            <ArrowLeft size={18} style={{ marginRight: 8 }} /> BACK
          </button>
          <button className="button cbgreport-btn-secondary" onClick={() => navigate("/module/cbg")}>
             <Plus size={18} style={{ marginRight: 8 }} /> NEW ENTRY
          </button>
        </div>
        <div className="cbgreport-controls-right">
          <button className="button cbgreport-btn-secondary" onClick={() => window.print()}>
            <Printer size={18} style={{ marginRight: 8 }} /> PRINT
          </button>
          <button className="button cbgreport-btn-primary" disabled={downloading} onClick={handleDownloadPDF}>
            <Download size={18} style={{ marginRight: 8 }} /> {downloading ? 'SAVING...' : 'DOWNLOAD PDF'}
          </button>
        </div>
      </div>

      <div ref={reportRef} className="report-content-wrapper">
        <img src={headerImg} alt="Header" crossOrigin="anonymous" className="report-header-img" />

        <div className="report-title-section">
          RBHM Daily Report of cbg Plant of CBG-Dig - {reportDateStr}
        </div>

        {/* SECTION A */}
        <div className="report-section-hdr">A. Project & Plant Information</div>
        <table className="report-table"><tbody>
          <tr><td className="report-cell report-header-cell">Project Name</td><td className="report-cell">{fmt(plantInfo?.ad_name)}</td></tr>
          <tr><td className="report-cell report-header-cell">Plant Location</td><td className="report-cell">{fmt(plantInfo?.plant_location)}</td></tr>
          <tr><td className="report-cell report-header-cell">Client Name</td><td className="report-cell">{fmt(plantInfo?.client_name)}</td></tr>
          <tr><td className="report-cell report-header-cell">Feedstock Capacity(TPD)</td><td className="report-cell">{fmt(plantInfo?.feedstock_capacity)}</td></tr>
          <tr><td className="report-cell report-header-cell">Raw Biogas capacity (m³ /d)</td><td className="report-cell">{fmt(plantInfo?.raw_biogas_capacity)}</td></tr>
          <tr><td className="report-cell report-header-cell">CBG Capacity (Kg/day)</td><td className="report-cell">{fmt(plantInfo?.cbg_capacity)}</td></tr>
          <tr><td className="report-cell report-header-cell">Digester Type</td><td className="report-cell">{fmt(plantInfo?.digester_type)}</td></tr>
          <tr><td className="report-cell report-header-cell">Primary Feedstock</td><td className="report-cell">{fmt(plantInfo?.primary_feedstock)}</td></tr>
          <tr><td className="report-cell report-header-cell">Secondary Feedstock</td><td className="report-cell">{fmt(plantInfo?.secondary_feedstock)}</td></tr>
          <tr><td className="report-cell report-header-cell">Operating Temperature</td><td className="report-cell">{fmt(plantInfo?.operating_temp)}</td></tr>
          <tr><td className="report-cell report-header-cell">Report Generated By</td><td className="report-cell">{fmt(plantInfo?.generated_by)}</td></tr>
          <tr><td className="report-cell report-header-cell">Technology Used</td><td className="report-cell">{fmt(plantInfo?.technology)}</td></tr>
          <tr><td className="report-cell report-header-cell">Report Date</td><td className="report-cell">{reportDateStr}</td></tr>
        </tbody></table>

        {/* SECTION B (Health) */}
        <div className="report-section-hdr">B. Digester Health & Biological Stability Assessment</div>
        <table className="report-table">
          <thead>
            <tr style={{ background: "#f2f2f2" }}>
              <td className="report-cell" style={{ width: "35%", fontWeight: "bold" }}>Parameter</td>
              {enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ width: colW, textAlign: "center", fontWeight: "bold" }}>{d.digester || `D${i + 1}`}</td>)}
            </tr>
          </thead>
          <tbody>
            <tr><td className="report-cell">pH</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmt(d.ph_of_ds)}</td>)}</tr>
            <tr><td className="report-cell">temperature (°C)</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmt(d.temp)}</td>)}</tr>
            <tr><td className="report-cell">TVFA (mg/l)</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmtNum(d.tvfa)}</td>)}</tr>
            <tr><td className="report-cell">Buffering Capacity (mg/l CaCO3)</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmtNum(d.tac)}</td>)}</tr>
            <tr><td className="report-cell">FOS/TAC Ratio</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmtNum(d.fos_tac)}</td>)}</tr>
            <tr><td className="report-cell">VSLR (Kg VS/(m³ /d))</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmtNum(d.vslr)}</td>)}</tr>
            <tr><td className="report-cell">Biogas Production (m³ /ton FS)</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmtNum(d.biogasYieldTonFs)}</td>)}</tr>
            <tr><td className="report-cell">SBY (m³ /kg VS added)</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmtNum(d.sby)}</td>)}</tr>
            <tr><td className="report-cell">SMY (m³ CH4/ kg VS added)</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmtNum(d.smy)}</td>)}</tr>
            <tr><td className="report-cell">HRT (d)</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmtNum(d.hrt)}</td>)}</tr>
            <tr><td className="report-cell">Raw Biogas (CH4 %)</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmt(d.ch4_percent_raw)}</td>)}</tr>
            <tr><td className="report-cell">Raw Biogas (H2S PPM)</td>{enrichedDigesters.map((d, i) => <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmt(d.h2s_ppm_raw)}</td>)}</tr>
            <tr>
              <td className="report-cell">Plant Health Index (PHI)</td>
              {enrichedDigesters.map((d, i) => (
                <td key={i} className="report-cell report-phi-cell" style={{ background: d.phi_color, color: (d.phi_color==="#facc15"?"#000":"#fff"), textAlign: "center", fontWeight: "bold" }}>
                  {d.phi_label?.toUpperCase() || "—"}
                </td>
              ))}
            </tr>
            <tr>
              <td className="report-cell">Recommended Operating Mode</td>
              {enrichedDigesters.map((d, i) => (
                <td key={i} className="report-cell" style={{ textAlign: "center" }}>{fmt(d.phi_action)}</td>
              ))}
            </tr>
          </tbody>
        </table>

        {/* SECTION B (Composition) */}
        <div className="report-section-hdr">B. CBG Composition</div>
        <table className="report-table"><tbody>
          <tr><td className="report-cell comp-label">(CH4 %)</td><td className="report-cell comp-val">{fmt(batch?.ch4_percent_cbg)}</td></tr>
          <tr><td className="report-cell comp-label">(CO2 %)</td><td className="report-cell comp-val">{fmt(batch?.co2_percent_cbg)}</td></tr>
          <tr><td className="report-cell comp-label">(O2 %)</td><td className="report-cell comp-val">{fmt(batch?.o2_percent_cbg)}</td></tr>
          <tr><td className="report-cell comp-label">(H2S PPM)</td><td className="report-cell comp-val">{fmt(batch?.h2s_ppm_cbg)}</td></tr>
          <tr><td className="report-cell comp-label">(N2 %)</td><td className="report-cell comp-val">{fmt(batch?.n2_percent_cbg)}</td></tr>
          <tr><td className="report-cell comp-label">Dewpoint</td><td className="report-cell comp-val">{fmt(batch?.dewpoint)}</td></tr>
          <tr><td className="report-cell comp-label">Calorific Value - MJ/m³</td><td className="report-cell comp-val">{fmt(batch?.calorific_value)}</td></tr>
        </tbody></table>

        {/* SECTION C (Efficiency) */}
        <div className="report-section-hdr">C. CBG Plant Efficiency</div>
        <table className="report-table"><tbody>
          <tr><td className="report-cell report-header-cell">Total Feedstock added (TPD)</td><td className="report-cell">{fmtNum(totalFsTpd)}</td></tr>
          <tr><td className="report-cell report-header-cell">CBG production (TPD)</td><td className="report-cell">{fmtNum(cbgProdTons)}</td></tr>
          <tr><td className="report-cell report-header-cell">CBG Plant Efficiency(%)</td><td className="report-cell">{fmt(efficiency)}</td></tr>
          <tr><td className="report-cell report-header-cell">Powerconsumption(Kwh/d)</td><td className="report-cell">{fmt(powerCons)}</td></tr>
          <tr><td className="report-cell report-header-cell">Specific Energy Consumption-SEC (KWh/kg of CBG Produced)</td><td className="report-cell">{fmt(sec)}</td></tr>
        </tbody></table>

        {/* SECTION D (Advisory) */}
        <div className="report-section-hdr">D. RBHM Expert Advisory Notes</div>
        <div className="report-advice-box">
          <ul style={{ margin: 0, paddingLeft: "1.2rem" }}>
            {batch?.remarks ? batch.remarks.split('\n').map((line, i) => <li key={i}>{line}</li>) : <li>The Process is failure</li>}
            {(!batch?.remarks && enrichedDigesters.some(d => d.phi_label === "Risk")) && <li>need to perform again</li>}
          </ul>
        </div>

        {/* FOOTER */}
        <div className="report-footer">
          <div className="report-footer-left">
            <b>Verified by</b><br /><br />
            Dr. Srinivas Jukuiri<br />MD & Chief Scientist
          </div>
          <div className="report-footer-right">
            <img src={signatureImg} alt="Signature" crossOrigin="anonymous" className="report-sig-img" style={{ marginBottom: "-10px" }} />
            <img src={stampImg} alt="Stamp" crossOrigin="anonymous" className="report-stamp-img" />
          </div>
        </div>
      </div>

      <style>{`
        .comp-label { color: red; font-weight: bold; width: 50%; }
        .comp-val { text-align: left; }
        .report-phi-cell { text-shadow: 0 0 2px rgba(0,0,0,0.5); }
        .report-advice-box ul li { margin-bottom: 8px; }
      `}</style>
    </div>
  );
};

export default CBGReportPage;
