import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { useDate } from "../../context/DateContext";
import {
  getDailyRRRReportData,
  getDailyCBGReportData,
  getDailyCBGCriticalReportData,
} from "../../services/reportService";
import "./Dashboard.css";

export default function Dashboard() {
  const { user } = useAuth();
  const { selectedDate } = useDate();

  const [rrrMetrics, setRrrMetrics] = useState({ 
    net_gas: "—", ph: "—", fos_tac: "—", 
    phi: "—", yield: "—", hrt: "—", 
    advisory: "" 
  });
  const [cbgMetrics, setCbgMetrics] = useState({ 
    prod: "—", efficiency: "—", power: "—", 
    sec: "—", feedstock: "—", 
    ch4: "—", co2: "—", h2s: "—", n2: "—", 
    dewpoint: "—", calorific: "—", 
    advisory: "" 
  });
  const [cbgCriticalMetrics, setCbgCriticalMetrics] = useState({ 
    methane_recovery: "—", sby: "—", sec: "—",
    fos_tac: "—", ia_ta: "—", ch4: "—",
    stability: "—", prod_perf: "—", unit_eff: "—", 
    overall_health: "—", risks: "—", actions: "—",
    advisory: ""
  });

  const [loadingRRR, setLoadingRRR] = useState(false);
  const [loadingCBG, setLoadingCBG] = useState(false);
  const [loadingCBGCritical, setLoadingCBGCritical] = useState(false);
  const [errorRRR, setErrorRRR] = useState("");
  const [errorCBG, setErrorCBG] = useState("");
  const [errorCBGCritical, setErrorCBGCritical] = useState("");

  const plantId = user?.plant?.id;

  const loadData = useCallback(async () => {
    if (!plantId) return;

    if (user?.access?.rrr) {
      setLoadingRRR(true);
      setErrorRRR("");
      try {
        const entries = await getDailyRRRReportData(plantId, selectedDate);

        if (entries.length > 0) {
          let totalGas = 0;
          let phSum = 0;
          let fosTacSum = 0;
          let phCount = 0;
          let fosTacCount = 0;

          entries.forEach(e => {
            totalGas += Number(e.net_gas_produced_m3_d || 0);
            if (e.ph_of_ds) {
              phSum += Number(e.ph_of_ds);
              phCount++;
            }
            const v1 = Number(e.titration_i_v1 || 0);
            const v2 = Number(e.titration_i_v2 || 0);
            const tac = v1 * 250;
            if (tac > 0) {
              const fos = ((v2 - v1) * 1.66 - 0.15) * 500;
              fosTacSum += (fos / tac);
              fosTacCount++;
            }
          });

          setRrrMetrics({
            net_gas: totalGas > 0 ? totalGas.toFixed(1) : "0.0",
            ph: phCount > 0 ? (phSum / phCount).toFixed(2) : "—",
            fos_tac: fosTacCount > 0 ? (fosTacSum / fosTacCount).toFixed(2) : "—",
            phi: entries[0].phi_index || "—",
            yield: entries[0].biogas_yield || "—",
            hrt: entries[0].hrt_days || "—",
            advisory: entries[0].advisory_notes || ""
          });
        } else {
          setRrrMetrics({ 
            net_gas: "—", ph: "—", fos_tac: "—", 
            phi: "—", yield: "—", hrt: "—", 
            advisory: "" 
          });
        }
      } catch (err) {
        setErrorRRR(err.message || "RRR service error");
      } finally {
        setLoadingRRR(false);
      }
    }

    if (user?.access?.cbg) {
      setLoadingCBG(true);
      setErrorCBG("");
      try {
        const entries = await getDailyCBGReportData(plantId, selectedDate);

        if (entries.length > 0) {
          let totalProd = 0;
          let effSum = 0;
          let powerSum = 0;
          let effCount = 0;

          entries.forEach(e => {
            totalProd += Number(e.cbg_production || e.net_gas_produced || 0);
            powerSum += Number(e.cbg_power_consumption || e.power_consumption || e.eb_reading || 0);
            if (e.plant_efficiency) {
              effSum += Number(e.plant_efficiency);
              effCount++;
            }
          });

          const e = entries[0];
          setCbgMetrics({
            prod: totalProd > 0 ? totalProd.toFixed(1) : "0.0",
            efficiency: effCount > 0 ? (effSum / effCount).toFixed(1) + "%" : "—",
            power: powerSum > 0 ? powerSum.toFixed(1) : "0.0",
            sec: e.sec || (totalProd > 0 ? (powerSum / totalProd).toFixed(2) : "—"),
            feedstock: e.feedstock || "—",
            ch4: e.ch4_percent_cbg ? e.ch4_percent_cbg + "%" : "—",
            co2: e.co2_percent_cbg ? e.co2_percent_cbg + "%" : "—",
            h2s: e.h2s_ppm_cbg ? e.h2s_ppm_cbg + " ppm" : "—",
            n2: e.n2_percent_cbg ? e.n2_percent_cbg + "%" : "—",
            dewpoint: e.dewpoint ? e.dewpoint + "°C" : "—",
            calorific: e.calorific_value || "—",
            advisory: e.advisory_notes || ""
          });
        } else {
          setCbgMetrics({ 
            prod: "—", efficiency: "—", power: "—", 
            sec: "—", feedstock: "—", 
            ch4: "—", co2: "—", h2s: "—", n2: "—", 
            dewpoint: "—", calorific: "—", 
            advisory: "" 
          });
        }
      } catch (err) {
        setErrorCBG(err.message || "CBG service error");
      } finally {
        setLoadingCBG(false);
      }

      // Load CBG Critical
      setLoadingCBGCritical(true);
      setErrorCBGCritical("");
      try {
        const critEntries = await getDailyCBGCriticalReportData(plantId, selectedDate);
        if (critEntries.length > 0) {
          const e = critEntries[0];
          
          let recoverySum = 0;
          let sbySum = 0;
          let secSum = 0;
          let ftSum = 0;
          let iaTaSum = 0;
          let count = 0;
          let ftCount = 0;
          
          critEntries.forEach(ev => {
            recoverySum += Number(ev.methane_recovery_efficiency || 0);
            sbySum += Number(ev.biogas_yield_m3_kg_vs || 0);
            secSum += Number(ev.sec || 0);
            count++;

            const v1 = Number(ev.titration_v1 || 0);
            const v2 = Number(ev.titration_v2 || 0);
            const a = Number(ev.titration_a || 0);
            const b = Number(ev.titration_b || 0);
            
            const tac = v1 * 250;
            if (tac > 0) {
              const fos = ((v2 - v1) * 1.66 - 0.15) * 500;
              ftSum += (fos / tac);
              ftCount++;
            }
            if (a > 0) {
              iaTaSum += (b / a);
            }
          });

          setCbgCriticalMetrics({
            methane_recovery: count > 0 && recoverySum > 0 ? (recoverySum / count).toFixed(2) + "%" : "—",
            sby: count > 0 && sbySum > 0 ? (sbySum / count).toFixed(2) : "—",
            sec: count > 0 && secSum > 0 ? (secSum / count).toFixed(2) : "—",
            fos_tac: ftCount > 0 ? (ftSum / ftCount).toFixed(2) : "—",
            ia_ta: count > 0 ? (iaTaSum / count).toFixed(2) : "—",
            ch4: e.ch4_percent_cbg ? e.ch4_percent_cbg + "%" : "—",
            stability: e.stability_score || "—",
            prod_perf: e.biogas_production_perf || "—",
            unit_eff: e.upgradation_eff || "—",
            overall_health: e.overall_health_index || "—",
            risks: e.major_risks || "—",
            actions: e.immediate_actions || "—",
            advisory: e.advisory_notes || ""
          });
        } else {
          setCbgCriticalMetrics({ 
            methane_recovery: "—", sby: "—", sec: "—",
            fos_tac: "—", ia_ta: "—", ch4: "—",
            stability: "—", prod_perf: "—", unit_eff: "—", 
            overall_health: "—", risks: "—", actions: "—",
            advisory: ""
          });
        }
      } catch (err) {
        setErrorCBGCritical(err.message || "CBG Critical service error");
      } finally {
        setLoadingCBGCritical(false);
      }
    }
  }, [plantId, user?.access, selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const renderKPIs = (config, loading, type) => (
    <div className={`dashboard__kpi-grid dashboard__kpi-grid--${type}`}>
      {config.map((kpi, i) => (
        <div
          key={i}
          className={`dashboard__kpi-card ${kpi.highlight ? "dashboard__kpi-card--highlight" : ""}`}
        >
          <h3 className="dashboard__kpi-label">{kpi.label}</h3>
          <div className="dashboard__kpi-val">
            <span className="dashboard__kpi-number">
              {loading ? "..." : kpi.value}
            </span>
          </div>
          <p className="dashboard__kpi-desc">{kpi.desc}</p>
        </div>
      ))}
    </div>
  );

  const renderAdvisory = (text) => {
    return (
      <div className="dashboard__sub-container dashboard__sub-container--advisory">
        <h4 className="dashboard__sub-title">Advisory Notes</h4>
        {text ? (
          <p className="dashboard__sub-text">{text}</p>
        ) : (
          <p className="dashboard__sub-text opacity-50 italic">
            No qualitative advisory notes recorded for this date.
          </p>
        )}
      </div>
    );
  };

  const renderRRR = () => {
    if (!user?.access?.rrr) return null;

    const config = [
      { label: "NET GAS PRODUCED", value: rrrMetrics.net_gas, desc: "m³/day" },
      { label: "FOS/TAC RATIO", value: rrrMetrics.fos_tac, desc: "Plant Health" },
      { label: "PHI INDEX", value: rrrMetrics.phi, desc: "Health Index" },
      { label: "PH OF DIGESTATE", value: rrrMetrics.ph, desc: "Process pH" },
      { label: "BIO-GAS YIELD", value: rrrMetrics.yield, desc: "m³/kg VS" },
      { label: "HRT", value: rrrMetrics.hrt, desc: "Days" },
    ];

    return (
      <div className="dashboard__module-section">
        <h2 className="dashboard__module-title">RRR Module</h2>
        {errorRRR ? (
          <div className="dashboard__alert">{errorRRR}</div>
        ) : (
          <>
            {renderKPIs(config, loadingRRR, "rrr")}
            {renderAdvisory(rrrMetrics.advisory)}
          </>
        )}
      </div>
    );
  };

  const renderCBG = () => {
    if (!user?.access?.cbg) return null;

    const primaryConfig = [
      { label: "CBG PRODUCTION", value: cbgMetrics.prod, desc: "TPD" },
      { label: "PLANT EFFICIENCY", value: cbgMetrics.efficiency, desc: "%" },
      { label: "POWER CONSUMPTION", value: cbgMetrics.power, desc: "kWh/d" },
      { label: "SEC", value: cbgMetrics.sec, desc: "kWh/kg CBG" },
    ];

    const techConfig = [
      { label: "FEEDSTOCK", value: cbgMetrics.feedstock, desc: "Direct Input" },
      { label: "CH4 %", value: cbgMetrics.ch4, desc: "Methane" },
      { label: "CO2 %", value: cbgMetrics.co2, desc: "Carbon Dioxide" },
      { label: "H2S", value: cbgMetrics.h2s, desc: "Hydrogen Sulfide" },
      { label: "N2 %", value: cbgMetrics.n2, desc: "Nitrogen" },
      { label: "DEW POINT", value: cbgMetrics.dewpoint, desc: "Moisture" },
      { label: "CALORIFIC VALUE", value: cbgMetrics.calorific, desc: "Energy" },
    ];

    return (
      <div className="dashboard__module-section">
        <h2 className="dashboard__module-title">CBG Module</h2>
        {errorCBG ? (
          <div className="dashboard__alert">{errorCBG}</div>
        ) : (
          <>
            {renderKPIs(primaryConfig, loadingCBG, "cbg-main")}
            <div className="dashboard__sub-container">
              <h4 className="dashboard__sub-title">Technical Parameters</h4>
              {renderKPIs(techConfig, loadingCBG, "cbg-tech")}
            </div>
            {renderAdvisory(cbgMetrics.advisory)}
          </>
        )}
      </div>
    );
  };

  const renderCBGCritical = () => {
    if (!user?.access?.cbg) return null;

    const indicators = [
      { label: "FOS/TAC", value: cbgCriticalMetrics.fos_tac, desc: "Stability" },
      { label: "IA/TA", value: cbgCriticalMetrics.ia_ta, desc: "Acidity Index" },
      { label: "CH4 %", value: cbgCriticalMetrics.ch4, desc: "Purity" },
    ];

    const performance = [
      { label: "METHANE RECOVERY", value: cbgCriticalMetrics.methane_recovery, desc: "Efficiency" },
      { label: "SBY (YIELD)", value: cbgCriticalMetrics.sby, desc: "m³/kg VS" },
      { label: "SEC", value: cbgCriticalMetrics.sec, desc: "kWh/kg CBG" },
    ];

    return (
      <div className="dashboard__module-section">
        <h2 className="dashboard__module-title">CBG Critical Module</h2>
        {errorCBGCritical ? (
          <div className="dashboard__alert">{errorCBGCritical}</div>
        ) : (
          <>
            {renderKPIs(performance, loadingCBGCritical, "crit-perf")}
            
            <div className="dashboard__sub-container">
              <h4 className="dashboard__sub-title">Biological Stability Indicators</h4>
              {renderKPIs(indicators, loadingCBGCritical, "crit-bio")}
            </div>

            <div className="dashboard__sub-container dashboard__sub-container--performance">
              <h4 className="dashboard__sub-title">RBHM Critical Performance</h4>
              <div className="dashboard__perf-grid">
                <div className="dashboard__perf-item"><span>Digester Stability:</span> {cbgCriticalMetrics.stability}</div>
                <div className="dashboard__perf-item"><span>Biogas Production:</span> {cbgCriticalMetrics.prod_perf}</div>
                <div className="dashboard__perf-item"><span>OBG Upgradation:</span> {cbgCriticalMetrics.unit_eff}</div>
                <div className="dashboard__perf-item"><span>Overall Plant Health:</span> {cbgCriticalMetrics.overall_health}</div>
                <div className="dashboard__perf-item"><span>Major Risks:</span> {cbgCriticalMetrics.risks}</div>
                <div className="dashboard__perf-item"><span>Immediate Action:</span> {cbgCriticalMetrics.actions}</div>
              </div>
            </div>

            {renderAdvisory(cbgCriticalMetrics.advisory)}
          </>
        )}
      </div>
    );
  };

  const formattedDate = new Date(selectedDate).toLocaleDateString(
    "en-US",
    {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }
  );

  return (
    <div className="dashboard">

      {/* TOP BAR */}
      <div className="dashboard__header">


      </div>

      {/* HERO SECTION */}
      <div className="dashboard__hero">
        <h2 className="dashboard__hero-title">Ecosystem Overview</h2>
        <p className="dashboard__hero-desc">
          Monitoring Harshini performance for {formattedDate}.
          All modules are performing within optimal parameters.
        </p>
      </div>

      <div className="dashboard__content">

        {/* FEEDSTOCK SECTION */}
        <div className="dashboard__module-section">
          <div className="dashboard__module-header">
            <h2 className="dashboard__module-title">Feedstock Overview</h2>
            <button className="dashboard__edit-link">Modify Entry</button>
          </div>

          <div className="dashboard__kpi-grid dashboard__kpi-grid--feedstock">
            <div className="dashboard__kpi-card">
              <h3 className="dashboard__kpi-label">Feedstock</h3>
              <div className="dashboard__kpi-number">Napier graas</div>
            </div>

            <div className="dashboard__kpi-card">
              <h3 className="dashboard__kpi-label">TS Quantity</h3>
              <div className="dashboard__kpi-number">80.8 kg</div>
            </div>

            <div className="dashboard__kpi-card dashboard__kpi-card--highlight-outline">
              <h3 className="dashboard__kpi-label">MAC Water</h3>
              <div className="dashboard__kpi-number">650.4 L</div>
            </div>

            <div className="dashboard__kpi-card">
              <h3 className="dashboard__kpi-label">Fresh Water</h3>
              <div className="dashboard__kpi-number">278.8 L</div>
            </div>
          </div>
        </div>

        {/* MODULES */}
        {renderRRR()}
        {user?.access?.rrr && user?.access?.cbg && (
          <div className="dashboard__divider" />
        )}
        {renderCBG()}
        {user?.access?.cbg && (
          <div className="dashboard__divider" />
        )}
        {renderCBGCritical()}

      </div>
    </div>
  );
}