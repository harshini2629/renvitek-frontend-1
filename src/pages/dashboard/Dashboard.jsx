import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useDate } from "../../context/DateContext";
import {
  getDailyRRRReportData,
  getDailyCBGReportData,
} from "../../services/reportService";
import "./Dashboard.css";

export default function Dashboard() {
  const { user } = useAuth();
  const { selectedDate } = useDate();

  const [rrrMetrics, setRrrMetrics] = useState({ net_gas: "—", ph: "—", fos_tac: "—" });
  const [cbgMetrics, setCbgMetrics] = useState({ prod: "—", efficiency: "—", power: "—" });

  const [loadingRRR, setLoadingRRR] = useState(false);
  const [loadingCBG, setLoadingCBG] = useState(false);
  const [errorRRR, setErrorRRR] = useState("");
  const [errorCBG, setErrorCBG] = useState("");

  const plantId = user?.plant?.id;

  const loadData = async () => {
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
            fos_tac: fosTacCount > 0 ? (fosTacSum / fosTacCount).toFixed(2) : "—"
          });
        } else {
          setRrrMetrics({ net_gas: "—", ph: "—", fos_tac: "—" });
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

          setCbgMetrics({
            prod: totalProd > 0 ? totalProd.toFixed(1) : "0.0",
            efficiency: effCount > 0 ? (effSum / effCount).toFixed(1) + "%" : "—",
            power: powerSum > 0 ? powerSum.toFixed(1) : "0.0"
          });
        } else {
          setCbgMetrics({ prod: "—", efficiency: "—", power: "—" });
        }
      } catch (err) {
        setErrorCBG(err.message || "CBG service error");
      } finally {
        setLoadingCBG(false);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDate, plantId]);

  const renderKPIs = (config, loading, type) => (
    <div className="dashboard__kpi-grid">
      {config.map((kpi, i) => (
        <div
          key={i}
          className={`dashboard__kpi-card dashboard__kpi-card--${type} ${kpi.highlight ? "dashboard__kpi-card--highlight" : ""}`}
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

  const renderRRR = () => {
    if (!user?.access?.rrr) return null;

    const config = [
      {
        label: "NET GAS PRODUCED",
        value: rrrMetrics.net_gas,
        desc: "m³/day",
        highlight: true,
      },
      {
        label: "PH OF DS",
        value: rrrMetrics.ph,
        desc: "Digestate pH",
      },
      {
        label: "FOS/TAC RATIO",
        value: rrrMetrics.fos_tac,
        desc: "Plant Health",
      },
    ];

    return (
      <div className="dashboard__module-section">
        <h2 className="dashboard__module-title">RRR Module</h2>

        {errorRRR ? (
          <div className="dashboard__alert">{errorRRR}</div>
        ) : (
          renderKPIs(config, loadingRRR, "rrr")
        )}
      </div>
    );
  };

  const renderCBG = () => {
    if (!user?.access?.cbg) return null;

    const config = [
      {
        label: "CBG PRODUCTION",
        value: cbgMetrics.prod,
        desc: "TPD",
        highlight: true,
      },
      {
        label: "PLANT EFFICIENCY",
        value: cbgMetrics.efficiency,
        desc: "%",
      },
      {
        label: "POWER CONSUMPTION",
        value: cbgMetrics.power,
        desc: "kWh/d",
      },
    ];

    return (
      <div className="dashboard__module-section">
        <h2 className="dashboard__module-title">CBG Module</h2>

        {errorCBG ? (
          <div className="dashboard__alert">{errorCBG}</div>
        ) : (
          renderKPIs(config, loadingCBG, "cbg")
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
      <div className="dashboard__header">
        <div>
          <h1 className="dashboard__title">Dashboard</h1>
          <p className="dashboard__desc">Overview for {formattedDate}</p>
        </div>
      </div>

      <div className="dashboard__content">
        {renderRRR()}
        {user?.access?.rrr && user?.access?.cbg && (
          <div className="dashboard__divider" />
        )}
        {renderCBG()}
      </div>
    </div>
  );
}