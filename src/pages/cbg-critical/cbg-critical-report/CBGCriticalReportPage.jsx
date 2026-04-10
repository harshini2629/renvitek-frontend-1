import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import API from "../../../api/axios";
import { Download, Printer, ArrowLeft, Plus } from "lucide-react";
import "./CBGCriticalReportPage.css";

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
  const fosTac = (tac && fos !== null) ? +(fos / tac).toFixed(3) : null;
  const tvfa = (a > 0 && b > 0) ? +(((b * 101) - (a + 100)) * 1200 / 99.23).toFixed(2) : null;

  const ia = (v1 > 0 && v2 > 0) ? +((v2 - v1) * 500).toFixed(2) : null;
  const pa = tac;
  const iaPa = (pa && ia !== null) ? +(ia / pa).toFixed(3) : null;

  const vslr = (fi > 0 && wv > 0) ? +((fi * 0.25) / (wv / 1000)).toFixed(2) : null;
  const hrt = (wv > 0 && fi > 0) ? +(wv / fi).toFixed(2) : null;

  const biogasYieldTonFs = (ng > 0 && fsKg > 0) ? +(ng / (fsKg / 1000)).toFixed(2) : null;
  const sby = biogasYieldTonFs ? +(biogasYieldTonFs / 1000 / 0.21).toFixed(3) : null;
  const smy = (sby && ch4PctRaw > 0) ? +(sby * ch4PctRaw).toFixed(3) : null;

  const pH = Number(d.ph_of_ds || 0);

  // Use database calculated values where available
  const finalTs = d.ts_added_hydrolysis || 0;
  const finalVs = d.vs_added_hydrolysis || 0;
  const finalHrt = d.hrt || hrt;
  const finalVslr = d.vslr || vslr;
  const finalSby = d.biogas_yield_m3_kg_vs || sby;
  const finalSmy = d.ch4_yield_m3_kg_vs || smy;

  // Highlighting Logic (Checks against Ideal Ranges)
  const isGood = {
    ph: (pH >= 7.0 && pH <= 7.8),
    orp: (Number(d.orp) >= -400 && Number(d.orp) <= -250),
    hrt: (finalHrt >= 30 && finalHrt <= 35),
    vslr: (finalVslr >= 2.0 && finalVslr <= 4.0),
    fosTac: (fosTac >= 0.25 && fosTac <= 0.30),
    pa: (pa >= 2500 && pa <= 4000),
    ia: (ia >= 500 && ia <= 1500),
    iaPa: (iaPa >= 0.2 && iaPa <= 0.4),
    tvfa: (tvfa < 500),
    ta: (tac >= 3000 && tac <= 6000),
  };

  return {
    tac, fosTac, tvfa,
    vslr: finalVslr, hrt: finalHrt,
    ts: finalTs, vs: finalVs,
    sby: finalSby, smy: finalSmy,
    ia, pa, iaPa, isGood
  };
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
  const reportRef = useRef();
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");
        const plant_id = user?.plant?.id;
        if (!plant_id) throw new Error("Plant ID not found. Please refresh and try again.");

        const response = await API.get(`/api/cbg-critical?date=${date}&plant_id=${plant_id}`);
        const allEntries = Array.isArray(response.data) ? response.data : response.data?.data ?? [];
        const entries = allEntries.filter(e => e.entry_date === date);

        if (!entries || entries.length === 0) throw new Error(`No critical data found for ${date}.`);

        setRows(entries);

        const p = user?.plant || {};
        setPlantInfo({
          ad_name: p.ad_name || p.name || "Biogas-CBG",
          plant_location: p.plant_location || p.location || "Pragathi Nagar",
          client_name: p.client_name || "Harshini",
          feedstock_capacity: p.feedstock_capacity_tpd || "5 TPD",
          digester_type: p.digester_type || "CSTR - Vertical",
          primary_fs: p.primary_feedstock || "FW/CD/Others",
          secondary_fs: p.secondary_feedstock || "FW/CD/Others",
          op_temp: "Mesophilic / Thermophilic",
          generated_by: entries[0]?.data_entered_by || "RENVITEK ENGINEERS LLP",
          technology: "RBHM T – Biogas Plant Health Monitoring"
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

  const fmt = (val) => (val === undefined || val === null || val === "") ? "-" : val;
  const fmtNum = (val) => {
    if (val === undefined || val === null || val === "") return "-";
    const n = Number(val);
    return isNaN(n) ? val : parseFloat(n.toFixed(2));
  };
  const getStyle = (isInside) => isInside === undefined ? "" : (isInside ? "val-cell val-in-range" : "val-cell val-out-range");

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);
      const html2pdf = (await import("html2pdf.js")).default;
      await html2pdf()
        .set({
          margin: [5, 5, 5, 5],
          filename: `RBHM_Critical_Report_${date}.pdf`,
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
        <p style={{ fontWeight: 600, color: "var(--text-main)" }}>Generating Critical Report...</p>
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

  // 🏛️ Official Renvitek Branding Assets
  const headerLogo = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/headers/Header.png"; // Standard Banner
  const signatureImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/signatures/signature.png";
  const stampImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/stamps/stamp.png";

  const batch = rows[0];
  let digesters = batch?.digesters || [];
  if (typeof digesters === "string") {
    try { digesters = JSON.parse(digesters); } catch (e) { digesters = []; }
  }

  const sortedPlantDigesters = [...(user?.plant?.digesters || [])].sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
  const orderMap = {}; sortedPlantDigesters.forEach((pd, idx) => { orderMap[pd.digester_name] = idx; });

  // 🔧 ONLY modified sections shown cleanly integrated

  // ─── FIX 1: PASS BATCH DATA INTO calcDerived ─────────────────────
  const enrichedDigesters = [...digesters]
    .sort((a, b) => (orderMap[a.digester] ?? 999) - (orderMap[b.digester] ?? 999))
    .map(d => ({
      ...d,
      ...calcDerived({ ...d, ...batch }) // ✅ FIXED
    }));

  // ─── FIX 2: REMOVE WRONG NAME-BASED MAPPING ─────────────────────
  // ❌ REMOVED mapDigester logic completely

  // ✅ USE INDEX-BASED MAPPING
  const d1toD4 = [
    enrichedDigesters[0] || {},
    enrichedDigesters[1] || {},
    enrichedDigesters[2] || {},
    enrichedDigesters[3] || {}
  ];

  // const digesterMap = {
  //   D1: {},
  //   D2: {},
  //   D3: {},
  //   D4: {}
  // };

  // enrichedDigesters.forEach(d => {
  //   const key = mapDigester(d.digester);
  //   if (key) digesterMap[key] = d;
  // });

  // const d1toD4 = [
  //   digesterMap.D1,
  //   digesterMap.D2,
  //   digesterMap.D3,
  //   digesterMap.D4
  // ];
  const reportDateStr = new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const colW = "13.75%"; // Fixed width for 4 columns (55% / 4)

  return (
    <div className="cbgcritical-report-page">
      <div className="no-print glass-panel cbgcritical-report-controls">
        <div className="cbgcritical-report-controls-left">
          <button className="cbgcritical-report-btn-secondary" onClick={() => navigate("/module/cbg-critical/history")}>
            <ArrowLeft size={18} style={{ marginRight: 8 }} /> BACK
          </button>
        </div>
        <div className="cbgcritical-report-controls-right">
          <button className="cbgcritical-report-btn-secondary" onClick={() => window.print()}>
            <Printer size={18} style={{ marginRight: 8 }} /> PRINT
          </button>
          <button className="button cbgcritical-report-btn-primary" disabled={downloading} onClick={handleDownloadPDF}>
            <Download size={18} style={{ marginRight: 8 }} /> {downloading ? 'SAVING...' : 'DOWNLOAD PDF'}
          </button>
        </div>
      </div>

      <div ref={reportRef} className="report-content-wrapper">
        {/* 🏢 Header Section */}
        <div style={{ marginBottom: "10px" }}>
          <img
            src={headerLogo}
            alt="Header"
            style={{
              width: "100%",
              height: "auto",
              objectFit: "contain"
            }}
            crossOrigin="anonymous"
          />
        </div>

        <div className="report-title-strip">BIOGAS-CBG PLANT - CRITICAL ANALYSIS REPORT</div>

        {/* 1. Project & Plant Information */}
        <div className="report-section-hdr">Project & Plant information</div>
        <table className="report-table">
          <tbody>
            <tr><td className="report-cell report-header-cell">Project Name</td><td className="report-cell" colSpan={3}>{fmt(plantInfo?.ad_name)}</td></tr>
            <tr><td className="report-cell report-header-cell">Plant Location</td><td className="report-cell" colSpan={3}>{fmt(plantInfo?.plant_location)}</td></tr>
            <tr><td className="report-cell report-header-cell">Client Name</td><td className="report-cell" colSpan={3}>{fmt(plantInfo?.client_name)}</td></tr>
            <tr><td className="report-cell report-header-cell">Technology Used</td><td className="report-cell" colSpan={3}>{fmt(plantInfo?.technology)}</td></tr>
            <tr>
              <td className="report-cell report-header-cell">Digester Type</td>
              <td className="report-cell">{fmt(plantInfo?.digester_type)}</td>
              <td className="report-cell report-header-cell">Secondary Feedstock</td>
              <td className="report-cell">{fmt(plantInfo?.secondary_fs)}</td>
            </tr>
            <tr>
              <td className="report-cell report-header-cell">Report Generated By</td>
              <td className="report-cell">{batch?.data_entered_by || "RENVITEK ENGINEERS LLP"}</td>
              <td className="report-cell report-header-cell">Report Date</td>
              <td className="report-cell">{fmt(batch?.entry_date)}</td>
            </tr>
          </tbody>
        </table>

        {/* 2. Core Process Parameters */}
        <div className="report-section-hdr">Core Process Parameters (Individual digester)</div>
        <table className="report-table">
          <thead>
            <tr>
              <th className="report-cell" style={{ width: '30%' }}>Parameter</th>
              <th className="report-cell ideal-range-cell">Ideal Range</th>
              {['D1', 'D2', 'D3', 'D4'].map(name => <th key={name} className="report-cell" style={{ width: colW, textAlign: 'center' }}>{name}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr><td className="report-cell">pH</td><td className="report-cell ideal-range-cell">7.0 - 7.8</td>{d1toD4.map((d, i) => <td key={i} className={getStyle(d.isGood?.ph)}>{fmt(d.ph_of_ds)}</td>)}</tr>
            <tr><td className="report-cell">ORP (mV)</td><td className="report-cell ideal-range-cell">-250 to -400</td>{d1toD4.map((d, i) => <td key={i} className={getStyle(d.isGood?.orp)}>{fmt(d.orp)}</td>)}</tr>
            <tr><td className="report-cell">Temperature (°C)</td><td className="report-cell ideal-range-cell">35 - 40 / 50 - 55</td>{d1toD4.map((d, i) => <td key={i} className="val-cell">{fmt(d.temp)}</td>)}</tr>
            <tr><td className="report-cell">HRT (days)</td><td className="report-cell ideal-range-cell">30 - 35</td>{d1toD4.map((d, i) => <td key={i} className={getStyle(d.isGood?.hrt)}>{fmtNum(d.hrt)}</td>)}</tr>
            <tr><td className="report-cell">VSLR (kg VS/m³-day)</td><td className="report-cell ideal-range-cell">2.0 - 4.0</td>{d1toD4.map((d, i) => <td key={i} className={getStyle(d.isGood?.vslr)}>{fmtNum(d.vslr)}</td>)}</tr>
          </tbody>
        </table>

        {/* 3. Biological Health Indicators */}
        <div className="report-section-hdr">Biological Health Indicators (Individual digester)</div>
        <table className="report-table">
          <thead>
            <tr>
              <th className="report-cell" style={{ width: '30%' }}>Parameter</th>
              <th className="report-cell ideal-range-cell">Ideal Range</th>
              {['D1', 'D2', 'D3', 'D4'].map(name => <th key={name} className="report-cell" style={{ width: colW, textAlign: 'center' }}>{name}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr><td className="report-cell">FOS/TAC Ratio</td><td className="report-cell ideal-range-cell">0.25 - 0.30</td>{d1toD4.map((d, i) => <td key={i} className={getStyle(d.isGood?.fosTac)}>{fmtNum(d.fosTac)}</td>)}</tr>
            <tr><td className="report-cell">Partial Alkalinity (PA) mg/L as CaCO3</td><td className="report-cell ideal-range-cell">2500 - 4000</td>{d1toD4.map((d, i) => <td key={i} className={getStyle(d.isGood?.pa)}>{fmtNum(d.pa)}</td>)}</tr>
            <tr><td className="report-cell">Intermediate Alkalinity (IA) mg/L as CaCO3</td><td className="report-cell ideal-range-cell">500 - 1500</td>{d1toD4.map((d, i) => <td key={i} className={getStyle(d.isGood?.ia)}>{fmtNum(d.ia)}</td>)}</tr>
            <tr><td className="report-cell">IA/PA Ratio</td><td className="report-cell ideal-range-cell">0.2 - 0.4</td>{d1toD4.map((d, i) => <td key={i} className={getStyle(d.isGood?.iaPa)}>{fmtNum(d.iaPa)}</td>)}</tr>
            <tr><td className="report-cell">TVFA (mg/L as Acetic Acid)</td><td className="report-cell ideal-range-cell">&lt; 500 /nd</td>{d1toD4.map((d, i) => <td key={i} className={getStyle(d.isGood?.tvfa)}>{fmtNum(d.tvfa)}</td>)}</tr>
            <tr><td className="report-cell">Total Alkalinity (TA) (mg/L as CaCO3)</td><td className="report-cell ideal-range-cell">3000 - 6000</td>{d1toD4.map((d, i) => <td key={i} className={getStyle(d.isGood?.ta)}>{fmtNum(d.tac)}</td>)}</tr>
            <tr><td className="report-cell">SMA (mL CH4/g VSS/day)</td><td className="report-cell ideal-range-cell">0.25 - 0.40</td>{d1toD4.map((d, i) => <td key={i} className="val-cell">-</td>)}</tr>
            <tr><td className="report-cell">F/M Ratio</td><td className="report-cell ideal-range-cell">0.20 - 0.40</td>{d1toD4.map((d, i) => <td key={i} className="val-cell">-</td>)}</tr>
            <tr><td className="report-cell">Total Ammonia-N (mg/L) - TAN</td><td className="report-cell ideal-range-cell">&lt; 1500 /nd</td>{d1toD4.map((d, i) => <td key={i} className="val-cell">-</td>)}</tr>
          </tbody>
        </table>

        {/* 4. Slurry Characteristics */}
        <div className="report-section-hdr">Slurry Characteristics (ADS)(Individual digester)</div>
        <table className="report-table">
          <thead>
            <tr>
              <th className="report-cell" style={{ width: '30%' }}>Parameter</th>
              <th className="report-cell ideal-range-cell">Ideal Range</th>
              {['D1', 'D2', 'D3', 'D4'].map(name => <th key={name} className="report-cell" style={{ width: colW, textAlign: 'center' }}>{name}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr><td className="report-cell">TS (%)</td><td className="report-cell ideal-range-cell">8 - 12</td>{d1toD4.map((d, i) => <td key={i} className="val-cell">{fmtNum(d.ts)}</td>)}</tr>
            <tr><td className="report-cell">VS (% of TS)</td><td className="report-cell ideal-range-cell">75 - 85</td>{d1toD4.map((d, i) => <td key={i} className="val-cell">{fmtNum(d.vs)}</td>)}</tr>
            <tr><td className="report-cell">C:N Ratio</td><td className="report-cell ideal-range-cell">25 - 30</td>{d1toD4.map((d, i) => <td key={i} className="val-cell">-</td>)}</tr>
          </tbody>
        </table>

        {/* 5. Digestate Characteristics */}
        <div className="report-section-hdr">Digestate Characteristics (Individual digester)</div>
        <table className="report-table">
          <thead>
            <tr>
              <th className="report-cell" style={{ width: '30%' }}>Parameter</th>
              <th className="report-cell ideal-range-cell">Ideal Range</th>
              {['D1', 'D2', 'D3', 'D4'].map(name => <th key={name} className="report-cell" style={{ width: colW, textAlign: 'center' }}>{name}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr><td className="report-cell">TS (%)</td><td className="report-cell ideal-range-cell">8 - 12</td>{d1toD4.map((d, i) => <td key={i} className="val-cell">{fmtNum(d.ts)}</td>)}</tr>
            <tr><td className="report-cell">VS (% of TS)</td><td className="report-cell ideal-range-cell">75 - 85</td>{d1toD4.map((d, i) => <td key={i} className="val-cell">{fmtNum(d.vs)}</td>)}</tr>
            <tr><td className="report-cell">TS Degradation (%)</td><td className="report-cell ideal-range-cell">50 - 65</td>{d1toD4.map((d, i) => <td key={i} className="val-cell">-</td>)}</tr>
            <tr><td className="report-cell">VS Degradation (%)</td><td className="report-cell ideal-range-cell">60 - 85</td>{d1toD4.map((d, i) => <td key={i} className="val-cell">-</td>)}</tr>
          </tbody>
        </table>

        {/* 6. Biogas Production Parameters */}
        <div className="report-section-hdr">Biogas Production Parameters (Whole plant)</div>
        <table className="report-table">
          <thead>
            <tr><th className="report-cell" style={{ width: '45%' }}>Parameter</th><th className="report-cell ideal-range-cell">Ideal Range</th><th className="report-cell" style={{ width: '40%', textAlign: 'center' }}>Values</th></tr>
          </thead>
          <tbody>
            <tr><td className="report-cell">SBY (m³/kgVS added)</td><td className="report-cell ideal-range-cell">0.5 - 0.9</td><td className="val-cell">{fmtNum(enrichedDigesters[0]?.sby)}</td></tr>
            <tr><td className="report-cell">Methane (%)</td><td className="report-cell ideal-range-cell">55 - 65</td><td className={getStyle(batch?.ch4_percent_raw >= 55 && batch?.ch4_percent_raw <= 65)}>{fmt(batch?.ch4_percent_raw)}</td></tr>
            <tr><td className="report-cell">SMY (m³ - CH4/kgVS added)</td><td className="report-cell ideal-range-cell">0.3 - 0.45</td><td className="val-cell">{fmtNum(enrichedDigesters[0]?.smy)}</td></tr>
            <tr><td className="report-cell">Biogas Yield Realization Efficiency (BYRE)(%)</td><td className="report-cell ideal-range-cell">75 - 85</td><td className="val-cell">—</td></tr>
            <tr><td className="report-cell">Methane Yield Realization Efficiency (MYRE)(%)</td><td className="report-cell ideal-range-cell">70 - 90</td><td className="val-cell">—</td></tr>
            <tr><td className="report-cell">H2S (ppm)</td><td className="report-cell ideal-range-cell">&lt; 2000nd</td><td className="val-cell">{fmt(batch?.h2s_ppm_raw)}</td></tr>
          </tbody>
        </table>

        {/* 7. CBG-Upgradation Unit Performance */}
        <div className="report-section-hdr">CBG-Upgradation Unit Performance (Whole plant)</div>
        <table className="report-table">
          <thead>
            <tr><th className="report-cell" style={{ width: '45%' }}>Parameter</th><th className="report-cell ideal-range-cell">Ideal Range</th><th className="report-cell" style={{ width: '40%', textAlign: 'center' }}>Values</th></tr>
          </thead>
          <tbody>
            <tr><td className="report-cell">SEC (kWh/kg CBG)</td><td className="report-cell ideal-range-cell">0.22 - 0.30</td><td className="val-cell">—</td></tr>
            <tr><td className="report-cell">Methane Recovery Efficiency (%)</td><td className="report-cell ideal-range-cell">95 - 99</td><td className="val-cell">—</td></tr>
            <tr><td className="report-cell">Slippage (Vent Loss)(%)</td><td className="report-cell ideal-range-cell">1 - 5</td><td className="val-cell">—</td></tr>
          </tbody>
        </table>

        {/* 8. RBHM Critical Performance Assessment */}
        <div className="report-section-hdr">RBHM Critical Performance Assessment</div>
        <table className="report-table">
          <tbody>
            <tr><td className="report-cell report-header-cell">Digesters Stability</td><td className="report-cell">—</td></tr>
            <tr><td className="report-cell report-header-cell">Biogas Production Performance</td><td className="report-cell">—</td></tr>
            <tr><td className="report-cell report-header-cell">CBG Upgradation Unit Efficiency</td><td className="report-cell">—</td></tr>
            <tr><td className="report-cell report-header-cell">Overall Plant Health Index (PHI)</td><td className="report-cell" style={{ background: enrichedDigesters[0]?.phi_color, color: (enrichedDigesters[0]?.phi_label === 'Stable' ? '#000' : '#fff'), fontWeight: 'bold' }}>{enrichedDigesters[0]?.phi_label?.toUpperCase() || "—"}</td></tr>
            <tr><td className="report-cell report-header-cell">Major Risks Identified</td><td className="report-cell">—</td></tr>
            <tr><td className="report-cell report-header-cell">Immediate Action Required</td><td className="report-cell">Yes / No</td></tr>
          </tbody>
        </table>

        {/* 9. Expert Advisory Notes */}
        <div className="report-section-hdr">RBHM Expert Advisory Notes</div>
        <div className="report-table" style={{ minHeight: 60, padding: 10, border: '1px solid #78909c' }}>
          {fmt(batch?.remarks || "None provided.")}
        </div>

        {/* 10. Signatory */}
        <div style={{
          marginTop: "30px",
          borderTop: "1px solid #ccc",
          paddingTop: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end"
        }}>

          {/* LEFT */}
          <div>
            <p style={{ fontWeight: 600 }}>AUTHORIZED SIGNATORY</p>

            <p style={{ fontWeight: 600 }}>Dr. Srinivas Jukuiri</p>
            <p>MD & Chief Scientist</p>
          </div>

          {/* RIGHT */}
          <div>
            <img
              src={signatureImg}
              alt="Signature"
              style={{ width: "140px", margin: "10px 0" }}
              crossOrigin="anonymous"
            />
            <img
              src={stampImg}
              alt="Stamp"
              style={{ width: "110px" }}
              crossOrigin="anonymous"
            />
          </div>

        </div>
      </div>
    </div>
  )
};

export default CBGCriticalReportPage;
