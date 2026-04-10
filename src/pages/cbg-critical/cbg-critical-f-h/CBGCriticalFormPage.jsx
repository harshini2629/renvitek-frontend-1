import EntryForm from "../../../components/EntryForm";
import { useNavigate, useParams } from "react-router-dom";
import "./CBGCriticalFormPage.css";

// ── Global fields shown at the top (once, not per-digester) ──────────────────
const topGlobalFields = [
  {
    name: "data_entered_by",
    label: "Data Entered By",
    type: "text",
    readOnly: false,
    autoFillKey: "data_entered_by",
    placeholder: "e.g. Harshini",
  },
  { name: "entry_date", label: "Date", type: "date" },
];

// ── Global fields shown at the bottom (once, not per-digester) ───────────────
const bottomGlobalFields = [
  // Core plant readings
  { name: "cbg_production", label: "CBG Production (Kg)", placeholder: "48" },
  { name: "eb_reading", label: "EB Reading / Power Consumption (kWh)", placeholder: "200" },
  { name: "net_gas_produced", label: "Net Gas Produced (m³)", placeholder: "12000" },

  // Raw Biogas Composition group (Now Global per User JSON)
  {
    group: "Raw Biogas Composition",
    fields: [
      { name: "ch4_percent_raw", label: "CH4 % (Raw)", placeholder: "60" },
      { name: "co2_percent_raw", label: "CO2 % (Raw)", placeholder: "37" },
      { name: "o2_percent_raw",  label: "O2 % (Raw)",  placeholder: "0.3" },
      { name: "h2s_ppm_raw",    label: "H2S ppm (Raw)", placeholder: "0.2" },
      { name: "n2_percent_raw", label: "N2 % (Raw)",  placeholder: "2.5" },
    ],
  },

  // CBG Composition group
  {
    group: "CBG Composition",
    fields: [
      { name: "ch4_percent_cbg", label: "CH4 % (CBG)",  placeholder: "96.5" },
      { name: "co2_percent_cbg", label: "CO2 % (CBG)",  placeholder: "2.1" },
      { name: "o2_percent_cbg",  label: "O2 % (CBG)",   placeholder: "0.05" },
      { name: "h2s_ppm_cbg",    label: "H2S ppm (CBG)", placeholder: "4" },
      { name: "n2_percent_cbg", label: "N2 % (CBG)",   placeholder: "1.35" },
      { name: "dewpoint",       label: "Dew Point",     placeholder: "-42" },
      { name: "calorific_value", label: "Calorific Value", placeholder: "9150" },
    ],
  },
];

// ── Per-digester entry fields ─────────────────────────────────────────────────
const entryFields = [
  // Digester Specifications (read-only from backend)
  {
    section: "Digester Specifications",
    fields: [
      { name: "digester",            label: "Digester Name",         type: "text", readOnly: true },
      { name: "wv_of_ad",           label: "WV of AD (m³)",         type: "number", readOnly: true },
      { name: "max_feed_inlet_fi",  label: "Max Feed Inlet (FI)",   type: "number", readOnly: true },
      { name: "max_fs_capacity_of_ad", label: "Max FS Capacity (TPD)", type: "number", readOnly: true },
    ],
  },

  // Measurements
  {
    section: "Measurements",
    fields: [
      { name: "ph_of_ds", label: "pH of DS",          placeholder: "7.2" },
      { name: "temp",     label: "Temperature (°C)",   placeholder: "38" },
      { name: "orp",      label: "ORP (mV)",           placeholder: "-300" },
      { name: "titration_v1", label: "Titration V1 (ml)", placeholder: "20" },
      { name: "titration_v2", label: "Titration V2 (ml)", placeholder: "25" },
      { name: "titration_a",  label: "Titration A (ml)",  placeholder: "15" },
      { name: "titration_b",  label: "Titration B (ml)",  placeholder: "18" },
    ],
  },

  // Post-Treatment
  {
    section: "Post-Treatment & Yield",
    fields: [
      { name: "ph_of_ptt",                   label: "pH of PTT",                   placeholder: "4.5" },
      { name: "fs_added_to_ptt",             label: "FS Added to PTT (Kg)",        placeholder: "100" },
      { name: "water_added_to_ptt",          label: "Water to PTT (L)",            placeholder: "750" },
      { name: "special_culture_added_to_ptt", label: "Special Culture to PTT (L)", placeholder: "100" },
      { name: "water_added_fpt",             label: "Water to FPT (L)",            placeholder: "0" },
      { name: "rs_added_to_fpt",             label: "RS to FPT (L)",               placeholder: "1000" },
      { name: "ph_booster",                  label: "pH Booster",                  placeholder: "0" },
    ],
  },
];

const CBGCriticalFormPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  return (
    <div className="cbgcritical-form-container">
      {/* View History button */}
      {!id && (
        <div className="flex justify-end pr-2">
          <button
            onClick={() => navigate("/module/cbg-critical/history")}
            className="cbgcritical-view-history-btn"
          >
            View History
          </button>
        </div>
      )}

      <div className="container-form">
        <EntryForm
          topGlobalFields={topGlobalFields}
          bottomGlobalFields={bottomGlobalFields}
          entryFields={entryFields}
          moduleKey="cbg-critical"
          editId={id}
        />
      </div>
    </div>
  );
};

export default CBGCriticalFormPage;
