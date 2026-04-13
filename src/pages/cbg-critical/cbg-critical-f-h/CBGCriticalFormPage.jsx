import EntryForm from "../../../components/EntryForm";
import { useNavigate, useParams } from "react-router-dom";
import "./CBGCriticalFormPage.css";

/* ================= TOP GLOBAL ================= */
const topGlobalFields = [
  {
    name: "data_entered_by",
    label: "Data Entered By",
    type: "text",
    placeholder: "e.g. Harshini",
  },
  { name: "entry_date", label: "Date", type: "date" },
];

/* ================= BOTTOM GLOBAL ================= */
const bottomGlobalFields = [
  {
    group: "CBG Upgradation",
    className: "cbg-section",
    fields: [
      { name: "ch4_percent_cbg", label: "CH4 % (CBG)" },
      { name: "co2_percent_cbg", label: "CO2 % (CBG)" },
      { name: "o2_percent_cbg", label: "O2 % (CBG)" },
      { name: "h2s_ppm_cbg", label: "H2S ppm (CBG)" },
      { name: "n2_percent_cbg", label: "N2 % (CBG)" },
      { name: "calorific_value", label: "Calorific Value" },
      { name: "dewpoint", label: "Dew Point" },
    ],
  },
  {
    group: "Raw Biogas Composition",
    className: "raw-section",
    fields: [
      { name: "ch4_percent_raw", label: "CH4 % (Raw)" },
      { name: "co2_percent_raw", label: "CO2 % (Raw)" },
      { name: "o2_percent_raw", label: "O2 % (Raw)" },
      { name: "h2s_ppm_raw", label: "H2S ppm (Raw)" },
      { name: "n2_percent_raw", label: "N2 % (Raw)" },
    ],
  },
  {
    group: "Yield Predictions",
    className: "yield-section",
    fields: [
      { name: "expected_biogas_yield_bgp", label: "Expected Biogas Yield" },
      { name: "expected_methane_yield_bmp", label: "Expected Methane Yield" },
    ],
  },
  {
    group: "Production & Energy",
    className: "production-section",
    fields: [
      { name: "cbg_production", label: "CBG Production" },
      { name: "eb_reading", label: "EB Reading" },
    ],
  },
];

/* ================= ENTRY ================= */
const entryFields = [
  // Digester Specifications
  {
    section: "Digester Specifications",
    fields: [
      { name: "digester", label: "Digester Name", type: "text", readOnly: true },
      { name: "wv_of_ad", label: "W V of AD (m³)", type: "number", readOnly: true },
      { name: "max_feed_inlet_fi", label: "Max Feed Inlet (FI)", type: "number", readOnly: true },
      { name: "max_fs_capacity_of_ad", label: "Max FS Capacity (TPD)", type: "number", readOnly: true },
    ],
  },

  // Measurements
  {
    section: "Measurements & Biological Indicators",
    fields: [
      { name: "ph_of_ds", label: "pH of DS", placeholder: "7.2" },
      { name: "orp", label: "ORP (mV)", placeholder: "-300" },
      { name: "temp", label: "Temperature (°C)", placeholder: "38" },
    ],
  },
  // Titrations

  {
    section: "Titration - I",
    fields: [
      { name: "titration_v1", label: "V1 (ml)", placeholder: "20" },
      { name: "titration_v2", label: "V2 (ml)", placeholder: "25" },
      { name: "titration_v3", label: "V3 (ml)", placeholder: "25" },
      { name: "titration_v4", label: "V4 (ml)", placeholder: "25" },
      { name: "titration_v5", label: "V5 (ml)", placeholder: "25" },
    ]
  },
  {
    section: "Titration - II",
    fields: [
      { name: "titration_a", label: "A (ml)", placeholder: "15" },
      { name: "titration_b", label: "B (ml)", placeholder: "18" },
    ]
  },

  // Post-Treatment
  {
    section: "Post-Treatment",
    fields: [
      { name: "ph_of_ptt", label: "pH of PTT", placeholder: "4.5" },
      { name: "fs_added_to_ptt", label: "FS added to PTT (Kg)", placeholder: "100" },
      { name: "water_added_to_ptt", label: "Water added to PTT (L)", placeholder: "750" },
      { name: "special_culture_added_to_ptt", label: "Special Culture added to PTT (L)", placeholder: "100" },
      { name: "water_added_fpt", label: "Water added FPT (L)", placeholder: "0" },
      { name: "rs_added_to_fpt", label: "RS added to FPT (L)", placeholder: "1000" },
      { name: "ph_booster", label: "pH Booster", placeholder: "0" },
    ],
  },
];


/* ================= COMPONENT ================= */
const CBGCriticalFormPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  return (
    <div className="cbgcritical-form-container">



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