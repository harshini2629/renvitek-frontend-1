import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import API from "../../../api/axios";
import html2pdf from "html2pdf.js";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ComposedChart, Bar
} from "recharts";
import { Download, ArrowLeft, Printer } from "lucide-react";
import "./RRRMonthlyReportPage.css";

const RRRMonthlyReportPage = () => {
  const { year, month } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const reportRef = useRef();

  const [data, setData] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const monthName = new Date(year, month - 1).toLocaleString("en-GB", { month: "long" });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await API.get("/api/rrr");
        const allEntries = Array.isArray(res.data) ? res.data : (res.data?.data || []);

        // Filter by month and year
        const targetMonthYear = `${year}-${month.toString().padStart(2, "0")}`;
        const filtered = allEntries.filter(e => e.entry_date.startsWith(targetMonthYear));

        if (filtered.length === 0) {
          throw new Error("No data found for this period.");
        }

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

          if (r.phi_label == null && r.fos_tac != null) {
            const ft = r.fos_tac;
            if (ft < 0.3) { r.phi_label = "Very stable"; r.phi_color = "#1b5e20"; }
            else if (ft < 0.5) { r.phi_label = "Stable"; r.phi_color = "#facc15"; }
            else if (ft < 0.8) { r.phi_label = "Warning"; r.phi_color = "#f59e0b"; }
            else if (ft < 1.0) { r.phi_label = "Risk"; r.phi_color = "#ef4444"; }
            else { r.phi_label = "Digester failure"; r.phi_color = "#000000"; }
          }
          return r;
        };

        const enrichedFiltered = filtered.map(enrichRow);

        // Group by day to aggregate multiple digesters
        const dailyMap = {};
        enrichedFiltered.forEach(item => {
          const date = item.entry_date;
          if (!dailyMap[date]) {
            dailyMap[date] = {
              date,
              phTotal: 0,
              phCount: 0,
              feedstock: 0,
              biogas: 0,
              phi: item.phi_label,
              phiColor: item.phi_color,
              tvfaTotal: 0,
              tacTotal: 0,
              fosTacTotal: 0,
              yieldTotal: 0,
              count: 0
            };
          }
          dailyMap[date].phTotal += (item.ph_of_ds || 0);
          dailyMap[date].phCount += (item.ph_of_ds ? 1 : 0);
          dailyMap[date].feedstock += (item.fs_added_to_ptt_kg_d || 0);
          dailyMap[date].biogas += (item.net_gas_produced_m3_d || 0);
          dailyMap[date].tvfaTotal += (item.tvfa_mg_l || 0);
          dailyMap[date].tacTotal += (item.total_inorganic_carbonate_buffering_capacity_tac_mg_l_caco3_equ || 0);
          dailyMap[date].fosTacTotal += (item.fos_tac || 0);
          dailyMap[date].yieldTotal += (item.biogas_yield_m3_ton_fs || 0);
          dailyMap[date].count += 1;
        });

        // Convert to sorted array
        const aggregated = Object.values(dailyMap)
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((day, index) => ({
            ...day,
            dayIndex: index + 1,
            ph: day.phCount > 0 ? (day.phTotal / day.phCount).toFixed(2) : null,
            yield: day.feedstock > 0 ? (day.biogas / day.feedstock).toFixed(3) : 0
          }));

        setData(aggregated);

        // ─── Compile Monthly Summary Data ────
        const allDailyMap = {};
        allEntries.forEach(item => {
          const date = item.entry_date;
          if (!allDailyMap[date]) {
            allDailyMap[date] = { date, feedstock: 0, biogas: 0 };
          }
          allDailyMap[date].feedstock += Number(item.fs_added_to_ptt_kg_d || 0);
          allDailyMap[date].biogas += Number(item.net_gas_produced_m3_d || 0);
        });

        const mMap = {};
        Object.values(allDailyMap).forEach(day => {
          if (!day.date) return;
          const [y, mStr] = day.date.split("-");
          const mKey = `${y}-${mStr}`;
          const dateObj = new Date(y, parseInt(mStr) - 1, 1);
          const monthLabel = dateObj.toLocaleString("en-GB", { month: "long" }) + "-" + y;

          if (!mMap[mKey]) {
            mMap[mKey] = { monthKey: mKey, name: monthLabel, feedstock: 0, biogas: 0 };
          }
          mMap[mKey].feedstock += day.feedstock;
          mMap[mKey].biogas += day.biogas;
        });

        const mSummary = Object.values(mMap)
          .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
          .map((m, index) => ({
            ...m,
            sno: index + 1,
            lpg: Number((m.biogas * 0.42).toFixed(2)),
            cylinders: Number(((m.biogas * 0.42) / 14.2).toFixed(2))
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
  }, [year, month]);

  const handleDownload = () => {
    const element = reportRef.current;

    // ── Pre-Capture Optimization ──
    const opt = {
      margin: [10, 10, 10, 10],
      filename: `RRR_Monthly_Report_${monthName}_${year}.pdf`,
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

  if (loading) return <div className="page p-8 text-center text-main">Loading monthly report...</div>;
  if (error) return <div className="page p-8 text-center text-red-500">{error}</div>;

  // KPIs
  const totalFS = data.reduce((acc, d) => acc + d.feedstock, 0);
  const totalBiogas = data.reduce((acc, d) => acc + d.biogas, 0);
  const avgLoad = (totalFS / (data.length || 1)).toFixed(2);
  const totalLPG = (totalBiogas * 0.42).toFixed(2);
  const specYield = totalFS > 0 ? (totalBiogas / totalFS).toFixed(2) : 0;

  return (
    <div className="rrrmonthly-page">

      {/* ── Control Bar ── */}
      <div className="no-print glass-panel rrrmonthly-controls">
        <button className="button rrrmonthly-btn-secondary" onClick={() => navigate("/module/rrr/history")}>
          <ArrowLeft size={18} style={{ marginRight: 8 }} /> BACK
        </button>
        <div className="rrrmonthly-controls-right">
          <button className="button rrrmonthly-btn-secondary" onClick={() => window.print()}>
            <Printer size={18} style={{ marginRight: 8 }} /> PRINT
          </button>
          <button className="button rrrmonthly-btn-primary" onClick={handleDownload}>
            <Download size={18} style={{ marginRight: 8 }} /> DOWNLOAD PDF
          </button>
        </div>
      </div>

      {/* ── Report Container ── */}
      <div ref={reportRef} className="report-content-wrapper">

        <img src="https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/headers/Header.png" alt="Header" className="report-header-img" crossOrigin="anonymous" />

        <h3 className="report-main-title">Monthly RRR-Dig Performance Report – Biogas Plant at {user?.plant?.ad_name || "RRR-Dig"} ({monthName} {year})</h3>

        <div className="report-info-box">
          <p className="report-info-item"><b>Date:</b> {new Date().toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric" })}</p>
          <p className="report-info-item"><b>Client:</b> {user?.plant?.client_name || "Mahesh"}</p>
          <p className="report-info-item"><b>Month:</b> {monthName} {year}</p>
          <p className="report-info-item"><b>Feedstock:</b> FW/VW/CD/Others</p>
        </div>

        <table className="report-table">
          <thead>
            <tr>
              <th>Day</th>
              <th>Date</th>
              <th>pH</th>
              <th>PHI</th>
              <th>Feedstock(kg)</th>
              <th>Biogas(m³)</th>
            </tr>
          </thead>
          <tbody>
            {data.map((day) => {
              const bg = day.phiColor?.toLowerCase() || "#eeeeee";
              const textColor = (bg === "#facc15" || bg === "yellow") ? "#000" : (bg === "#000000" || bg === "black" ? "#ef4444" : "#fff");
              return (
                <tr key={day.date}>
                  <td>{day.dayIndex}</td>
                  <td className="report-date-cell">
                    {new Date(day.date + "T00:00:00").toLocaleDateString("en-GB", { day: '2-digit', month: 'short' })}
                  </td>
                  <td>{day.ph || "—"}</td>
                  <td className="report-phi-cell" style={{ background: day.phiColor || "#eee", color: textColor }}>
                    {day.phi || "—"}
                  </td>
                  <td>{day.feedstock}</td>
                  <td>{day.biogas.toFixed(1)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        <table className="report-table">
          <tbody>
            <tr>
              <td className="kpi-label-cell">Total Feedstock</td>
              <td>{totalFS}</td>
            </tr>
            <tr>
              <td className="kpi-label-cell">Total Biogas</td>
              <td>{totalBiogas.toFixed(2)}</td>
            </tr>
            <tr>
              <td className="kpi-label-cell">Avg Loading Rate (Kg/d)</td>
              <td>{avgLoad}</td>
            </tr>
            <tr>
              <td className="kpi-label-cell">Equivalent LPG</td>
              <td>{totalLPG}</td>
            </tr>
            <tr>
              <td className="kpi-label-cell">Specific Yield</td>
              <td>{specYield}</td>
            </tr>
          </tbody>
        </table>

        <h4 className="report-section-title">RBHM Expert Advisory Notes</h4>
        <table className="report-table">
          <tbody>
            <tr>
              <td className="kpi-label-cell">• Total Feedstock processed ({monthName}-{year}) (tons)</td>
              <td>{(totalFS / 1000).toFixed(3)}</td>
            </tr>
            <tr>
              <td className="kpi-label-cell">• Total Biogas produced</td>
              <td>{totalBiogas.toFixed(2)}</td>
            </tr>
            <tr>
              <td className="kpi-label-cell">• Equivalent LPG saved</td>
              <td>{totalLPG}</td>
            </tr>
          </tbody>
        </table>

        <div className="pdf-page-section">
          <h4 className="report-section-title-upper">SUMMARY TO DATE</h4>
          <table className="report-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Month/Year</th>
                <th>Feedstock</th>
                <th>Biogas</th>
                <th>LPG</th>
                <th>Cylinders</th>
              </tr>
            </thead>
            <tbody>
              {monthlyData.map((row) => (
                <tr key={row.monthKey}>
                  <td>{row.sno}</td>
                  <td>{row.name}</td>
                  <td>{row.feedstock}</td>
                  <td>{row.biogas.toFixed(2)}</td>
                  <td>{row.lpg.toFixed(2)}</td>
                  <td>{row.cylinders.toFixed(2)}</td>
                </tr>
              ))}
              <tr className="report-total-row">
                <td colSpan={2}>Total</td>
                <td>{monthlyData.reduce((acc, r) => acc + r.feedstock, 0)}</td>
                <td>{monthlyData.reduce((acc, r) => acc + r.biogas, 0).toFixed(2)}</td>
                <td>{monthlyData.reduce((acc, r) => acc + r.lpg, 0).toFixed(2)}</td>
                <td>{monthlyData.reduce((acc, r) => acc + r.cylinders, 0).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h4 className="report-section-title">Remarks</h4>
        <p className="report-remarks-text">{data[0]?.remarks || "Proceed with standard operations."}</p>

        <div className="pdf-chart-section">
          <h4 className="report-section-title">Monthly Graph</h4>
          <div className="report-chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 30, right: 60, left: 60, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={true} stroke="#f0f0f0" />
                <XAxis dataKey="dayIndex" label={{ value: "Day", position: "insideBottom", offset: -20, fill: "#000", fontWeight: 700 }} tick={{ fontSize: 10, fill: "#000" }} />
                <YAxis yAxisId="left" orientation="left" width={70} label={{ value: "Feedstock / Biogas", angle: -90, position: "insideLeft", offset: -45, fontSize: 12, fill: "#000", fontWeight: 700 }} tick={{ fontSize: 10, fill: "#000" }} />
                <YAxis yAxisId="right" orientation="right" width={70} domain={[5.0, 8.0]} label={{ value: "pH", angle: 90, position: "insideRight", offset: -45, fontSize: 12, fill: "#000", fontWeight: 700 }} tick={{ fontSize: 10, fill: "#000" }} />
                <Tooltip contentStyle={{ fontSize: "0.8rem", color: "#000" }} />
                <Legend verticalAlign="top" align="center" wrapperStyle={{ paddingTop: -10, paddingBottom: 25, fontSize: "0.85rem", color: "#000" }} />
                <Line yAxisId="left" type="monotone" dataKey="feedstock" stroke="#ed7d31" name="Feedstock" strokeWidth={2} dot={{ r: 3, fill: "#ed7d31" }} isAnimationActive={false} />
                <Line yAxisId="right" type="monotone" dataKey="ph" stroke="#67BED9" name="pH" strokeWidth={2} dot={{ r: 3, fill: "#67BED9" }} isAnimationActive={false} />
                <Line yAxisId="left" type="monotone" dataKey="yield" stroke="#a5a5a5" name="Yield" strokeWidth={2} dot={{ r: 3, fill: "#a5a5a5" }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="pdf-chart-section">
          <h4 className="report-section-title">Plant Performance</h4>
          <div className="report-chart-box-small">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyData} margin={{ top: 30, right: 60, left: 60, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: "#000", fontSize: 10 }} padding={{ left: 30, right: 30 }} />
                <YAxis yAxisId="left" orientation="left" width={70} label={{ value: "FS added (Kgs)", angle: -90, position: "insideLeft", offset: -45, fontSize: 12, fill: "#000", fontWeight: 700 }} tick={{ fill: "#000", fontSize: 10 }} />
                <YAxis yAxisId="right" orientation="right" width={70} label={{ value: "LPG equ (kgs)", angle: 90, position: "insideRight", offset: -45, fontSize: 12, fill: "#000", fontWeight: 700 }} tick={{ fill: "#000", fontSize: 10 }} />
                <Tooltip contentStyle={{ color: "#000" }} />
                <Legend verticalAlign="top" align="center" wrapperStyle={{ color: '#000', paddingBottom: 20 }} />
                <Bar yAxisId="left" dataKey="feedstock" name="Feedstock added (Kgs)" fill="#5B9BD5" barSize={40} isAnimationActive={false} />
                <Line yAxisId="right" type="monotone" dataKey="lpg" name="LPG equivalent saved (kgs)" stroke="#00B050" strokeWidth={2.5} dot={{ r: 5, fill: "#F79646", stroke: "#00B050", strokeWidth: 2 }} activeDot={{ r: 7 }} isAnimationActive={false} />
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
              <img src="https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/signatures/signature.png" alt="Signature" className="report-sig-img" crossOrigin="anonymous" />
              <img src="https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/stamps/stamp.png" alt="Stamp" className="report-stamp-img" crossOrigin="anonymous" />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default RRRMonthlyReportPage;
