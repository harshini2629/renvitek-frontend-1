import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import API from "../../../api/axios";
import html2pdf from "html2pdf.js";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ComposedChart, Bar
} from "recharts";
import { Download, Printer, ArrowLeft } from "lucide-react";
import "./CBGMonthlyReportPage.css";

const CBGMonthlyReportPage = () => {
  const { year, month } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const reportRef = useRef();

  const [data, setData] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [plantInfo, setPlantInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const monthName = new Date(year, month - 1).toLocaleString("en-GB", { month: "long" });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await API.get("/api/cbg");
        const allEntries = Array.isArray(res.data) ? res.data : (res.data?.data || []);

        setPlantInfo({
          ad_name:        user?.plant?.name || user?.plant?.ad_name || "CBG-Plant",
          plant_location: user?.plant?.location || user?.plant?.plant_location || "—",
          client_name:    user?.plant?.client_name || "—",
        });

        // Filter by month and year
        const targetMonthYear = `${year}-${month.toString().padStart(2, "0")}`;
        const filtered = allEntries.filter(e => e.entry_date.startsWith(targetMonthYear));

        if (filtered.length === 0) {
          throw new Error("No data found for this period.");
        }

        // Group by day to aggregate multiple digesters if any
        const dailyMap = {};
        filtered.forEach(item => {
          const date = item.entry_date;
          if (!dailyMap[date]) {
            dailyMap[date] = {
              date,
              feedstock: 0,
              biogas: 0,
              cbg: 0,
              power: 0,
              count: 0
            };
          }
          // Sum up feedstock from all digesters for that day
          const dayFS = item.digesters?.reduce((sum, d) => sum + Number(d.fs_added_to_ptt || 0), 0) || 0;
          const dayBiogas = item.digesters?.reduce((sum, d) => sum + Number(d.net_gas_produced || 0), 0) || 0;
          
          dailyMap[date].feedstock += dayFS;
          dailyMap[date].biogas += dayBiogas;
          dailyMap[date].cbg += Number(item.cbg_production || 0);
          dailyMap[date].power += Number(item.eb_reading ?? item.power_consumption ?? 0);
          dailyMap[date].count += 1;
        });

        // Convert to sorted array
        const aggregated = Object.values(dailyMap)
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((day, index) => ({
            ...day,
            dayIndex: index + 1,
            sec: day.cbg > 0 ? (day.power / day.cbg).toFixed(2) : 0
          }));

        setData(aggregated);

        // Compile Monthly Summary Data for "Summary to Date"
        const monthGroup = {};
        allEntries.forEach(item => {
          if (!item.entry_date) return;
          const [y, mStr] = item.entry_date.split("-");
          const mKey = `${y}-${mStr}`;
          
          if (!monthGroup[mKey]) {
            monthGroup[mKey] = { 
              monthKey: mKey, 
              name: new Date(y, parseInt(mStr) - 1).toLocaleString("en-GB", { month: "short" }) + " " + y,
              fs: 0, cbg: 0, power: 0 
            };
          }
          const fs = item.digesters?.reduce((sum, d) => sum + Number(d.fs_added_to_ptt || 0), 0) || 0;
          monthGroup[mKey].fs += fs;
          monthGroup[mKey].cbg += Number(item.cbg_production || 0);
          monthGroup[mKey].power += Number(item.eb_reading ?? item.power_consumption ?? 0);
        });

        const mSummary = Object.values(monthGroup)
          .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
          .map((m, index) => ({
            ...m,
            sno: index + 1,
            sec: m.cbg > 0 ? (m.power / m.cbg).toFixed(2) : 0
          }));

        setMonthlyData(mSummary);

      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [year, month, user]);

  const handleDownload = () => {
    const element = reportRef.current;
    
    // ── Pre-Capture Optimization ──
    const opt = {
      margin: [10, 10, 10, 10],
      filename: `CBG_Monthly_Report_${monthName}_${year}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { 
        scale: 2, 
        useCORS: true, 
        allowTaint: true, 
        logging: false,
        backgroundColor: "#ffffff"
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'] }
    };
    
    html2pdf().set(opt).from(element).toPdf().get('pdf').save();
  };

  if (loading) return (
    <div className="report-loading-screen">
      <div className="report-loading-content">
        <div className="w-12 h-12 rounded-full border-4 border-t-transparent border-[var(--accent-orange)] animate-spin mx-auto mb-4"></div>
        <p style={{ fontWeight: 600, color: "var(--text-main)" }}>Loading monthly report...</p>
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

  // KPIs
  const totalFS = data.reduce((acc, d) => acc + d.feedstock, 0);
  const totalCBG = data.reduce((acc, d) => acc + d.cbg, 0);
  const totalPower = data.reduce((acc, d) => acc + d.power, 0);
  const avgLoad = (totalFS / (data.length || 1) / 1000).toFixed(2); // Tons per day
  const avgSEC = totalCBG > 0 ? (totalPower / totalCBG).toFixed(2) : 0;
  const avgEff = "0.00"; // Based on daily

  const headerImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/headers/Header.png";
  const signatureImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/signatures/signature.png";
  const stampImg = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/stamps/stamp.png";

  return (
    <div className="cbgmonthly-page">
      
      {/* ── Control Bar ── */}
      <div className="no-print glass-panel cbgmonthly-controls">
        <button className="button cbgmonthly-btn-secondary" onClick={() => navigate("/module/cbg/history")}>
          <ArrowLeft size={18} style={{ marginRight: 8 }} /> BACK
        </button>
        <div className="cbgmonthly-controls-right">
          <button className="button cbgmonthly-btn-secondary" onClick={() => window.print()}>
            <Printer size={18} style={{ marginRight: 8 }} /> PRINT
          </button>
          <button className="button cbgmonthly-btn-primary" onClick={handleDownload}>
            <Download size={18} style={{ marginRight: 8 }} /> DOWNLOAD PDF
          </button>
        </div>
      </div>

      <div ref={reportRef} className="report-content-wrapper">
        <img src={headerImg} alt="Header" crossOrigin="anonymous" className="report-header-img" />

        <div className="report-title-section">
          Monthly Plant Performance Report – Biogas-CBG Plant at {plantInfo.ad_name} ({monthName} {year})<br/>
          Date : {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })}
        </div>

        <div className="report-intro-text">
          Please find below Monthly Plant Performance Report representing daily operational details, Digester Health, CBG production, Power consumption, and RBHM expert advice notes for {monthName}-{year}.
        </div>

        <div className="report-section-hdr">A. Project &amp; Plant Information</div>
        <table className="report-table"><tbody>
          <tr><td className="report-cell report-header-cell">Project Name</td><td>{user?.plant?.ad_name || plantInfo.ad_name}</td></tr>
          <tr><td className="report-cell report-header-cell">Plant Location</td><td>{user?.plant?.plant_location || plantInfo.plant_location}</td></tr>
          <tr><td className="report-cell report-header-cell">Client Name</td><td>{user?.plant?.client_name || plantInfo.client_name}</td></tr>
          <tr><td className="report-cell report-header-cell">Feedstock Capacity (TPD)</td><td>{user?.plant?.feedstock_capacity_tpd || "—"}</td></tr>
          <tr><td className="report-cell report-header-cell">Raw Biogas capacity (m³/d)</td><td>{user?.plant?.raw_biogas_capcity_m3_d || "—"}</td></tr>
          <tr><td className="report-cell report-header-cell">CBG Capacity (Kg/day)</td><td>{user?.plant?.cbg_capacity_kg_day || "—"}</td></tr>
          <tr><td className="report-cell report-header-cell">Digester Type</td><td>{user?.plant?.digester_type || "CSTR - Vertical/Horizontal"}</td></tr>
          <tr><td className="report-cell report-header-cell">Primary Feedstock</td><td>{user?.plant?.primary_feedstock || "FW/VW/CD/Others"}</td></tr>
          <tr><td className="report-cell report-header-cell">Secondary Feedstock</td><td>{user?.plant?.secondary_feedstock || "FW/VW/CD/Others"}</td></tr>
          <tr><td className="report-cell report-header-cell">Operating Temperature</td><td>{user?.plant?.operating_temperature || "Mesophilic / Thermophilic"}</td></tr>
          <tr><td className="report-cell report-header-cell">Report Generated By</td><td>{user?.plant?.report_generated_by || "RENVITEK ENGINEERS LLP"}</td></tr>
          <tr><td className="report-cell report-header-cell">Technology Used</td><td>{user?.plant?.technology_used || "RBHM T – Biogas Plant Health Monitoring"}</td></tr>
          <tr><td className="report-cell report-header-cell">Report Date</td><td>{new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })}</td></tr>
        </tbody></table>

        <table className="report-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Feedstock (kg)</th>
              <th>Gas Produced (scm)</th>
              <th>Power consumption (KWH)</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <td>{new Date(d.date + "T00:00:00").toLocaleDateString("en-GB", { day: '2-digit', month: 'short', year: '2-digit' })}</td>
                <td>{Math.round(d.feedstock).toLocaleString()}</td>
                <td>{Math.round(d.biogas).toLocaleString()}</td>
                <td>{Math.round(d.power).toLocaleString()}</td>
              </tr>
            ))}
            <tr className="report-total-row">
              <td>Total</td>
              <td>{Math.round(totalFS).toLocaleString()}</td>
              <td>{Math.round(data.reduce((acc, d) => acc + d.biogas, 0)).toLocaleString()}</td>
              <td>{Math.round(totalPower).toLocaleString()}</td>
            </tr>
          </tbody>
        </table>

        <div className="report-kpi-box">
          <div className="report-kpi-item"><span>Avg Pl feed capacity (MT)</span> <span>{avgLoad} MT</span></div>
          <div className="report-kpi-item"><span>Specific Energy efficiency or CBG Plant Efficiency</span> <span>{avgEff}</span></div>
          <div className="report-kpi-item"><span>CBG production (TPD)</span> <span>{(totalCBG / (data.length || 1) / 1000).toFixed(3)} TPD</span></div>
          <div className="report-kpi-item"><span>Power consumption (KWh/d)</span> <span>{(totalPower / (data.length || 1)).toFixed(1)} KWh/d</span></div>
          <div className="report-kpi-item"><span>Specific Energy Consumption-SEC (KWh/kg of CBG Produced)</span> <span>{avgSEC}</span></div>
          <div className="report-kpi-item"><span>Specific energy consumption (KWh/scm of gas production)</span> <span>{data.reduce((acc, d) => acc + d.biogas, 0) > 0 ? (totalPower / data.reduce((acc, d) => acc + d.biogas, 0)).toFixed(2) : 0}</span></div>
        </div>

        <div className="pdf-page-section">
          <div className="report-section-hdr" style={{ textTransform: "uppercase", background: "#f2f2f2", padding: "5px 10px", border: "1px solid #000" }}>Summary to Date</div>
          <table className="report-table">
            <thead>
              <tr>
                <th>Month/Year</th>
                <th>Feedstock (tons)</th>
                <th>Gas Produced (scm)</th>
                <th>Power consumption (kwh)</th>
                <th>SEC (kwh/kg CBG)</th>
              </tr>
            </thead>
            <tbody>
              {monthlyData.map((m, i) => (
                <tr key={i}>
                  <td>{m.name}</td>
                  <td>{(m.fs/1000).toFixed(2)}</td>
                  <td>{Math.round(m.biogas).toLocaleString()}</td>
                  <td>{Math.round(m.power).toLocaleString()}</td>
                  <td>{m.sec}</td>
                </tr>
              ))}
              <tr className="report-total-row-summary">
                <td>Total</td>
                <td>{(monthlyData.reduce((s, m) => s + m.fs, 0) / 1000).toFixed(2)}</td>
                <td>{Math.round(monthlyData.reduce((s, m) => s + m.biogas, 0)).toLocaleString()}</td>
                <td>{Math.round(monthlyData.reduce((s, m) => s + m.power, 0)).toLocaleString()}</td>
                <td>—</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="report-section-hdr">RBHM Expert Advisory Notes</div>
        <div className="report-remarks-box">
          Daily report will represent the plant performance and provide the RBHM Expert Advisory notes daily.
        </div>

        <div className="report-section-hdr" style={{ background: "#f2f2f2", textAlign: "center" }}>Graphs &amp; Visual Analytics</div>
        
        <div className="pdf-chart-section">
          <div className="report-chart-title">Daily Trend: Feedstock vs Production vs Power</div>
          <div className="report-chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 20, right: 40, left: 40, bottom: 30 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="dayIndex" tick={{fontSize: 9, fill: "#000"}} label={{ value: "Day", position: "insideBottom", offset: -15, fontSize: 10, fill: "#000", fontWeight: 700 }} />
                <YAxis width={50} tick={{fontSize: 9, fill: "#000"}} />
                <Tooltip labelStyle={{fontSize: 10}} contentStyle={{fontSize: 10}} />
                <Legend wrapperStyle={{fontSize: 10, color: "#000", paddingBottom: 10 }} verticalAlign="top"/>
                <Line type="monotone" dataKey="feedstock" name="Feedstock (kg)" stroke="#f59e0b" strokeWidth={2} dot={{r: 2}} isAnimationActive={false} />
                <Line type="monotone" dataKey="cbg" name="Production (scm)" stroke="#6b7280" strokeWidth={2} dot={{r: 2}} isAnimationActive={false} />
                <Line type="monotone" dataKey="power" name="Power (kWh)" stroke="#10b981" strokeWidth={2} dot={{r: 2}} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="pdf-chart-section">
          <div className="report-chart-title" style={{ marginTop: 10 }}>Monthly Plant Performance Comparison</div>
          <div className="report-chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyData} margin={{ top: 20, right: 40, left: 40, bottom: 30 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{fontSize: 9, fill: "#000"}} padding={{ left: 20, right: 20 }} />
                <YAxis yAxisId="left" width={50} tick={{fontSize: 9, fill: "#000"}} label={{ value: "FS (kg)", angle: -90, position: "insideLeft", offset: -35, fontSize: 10, fill: "#000", fontWeight: 700 }} />
                <YAxis yAxisId="right" orientation="right" width={50} tick={{fontSize: 9, fill: "#000"}} label={{ value: "CBG (kg)", angle: 90, position: "insideRight", offset: -35, fontSize: 10, fill: "#000", fontWeight: 700 }} />
                <Tooltip labelStyle={{fontSize: 10}} contentStyle={{fontSize: 10}} />
                <Legend wrapperStyle={{fontSize: 10, color: "#000", paddingBottom: 10 }} verticalAlign="top"/>
                <Bar yAxisId="left" dataKey="fs" name="Feedstock added (Kgs)" fill="#5B9BD5" barSize={40} isAnimationActive={false} />
                <Line yAxisId="right" type="monotone" dataKey="cbg" name="Production (scm)" stroke="#f97316" strokeWidth={3} dot={{r: 4, fill: "#f97316"}} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="pdf-page-section">
          <div className="report-footer">
            <div>
              <b>Verified by</b><br /><br />
              Dr. Srinivas Jukuiri<br />
              MD & Chief Scientist
            </div>
            <div className="report-sig-area">
              <img src={signatureImg} alt="Signature" crossOrigin="anonymous" className="report-sig-img" />
              <img src={stampImg} alt="Stamp" crossOrigin="anonymous" className="report-stamp-img" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CBGMonthlyReportPage;
