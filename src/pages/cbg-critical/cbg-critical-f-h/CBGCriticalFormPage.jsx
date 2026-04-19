import EntryForm from "../../../components/EntryForm";
import { useParams } from "react-router-dom";
import "./CBGCriticalFormPage.css";

/* ================= TOP GLOBAL ================= */
const topGlobalFields = [
  {
    name: "data_entered_by",
    classname: "top-global-field",
    label: "Data Entered By",
    type: "text",
    placeholder: "e.g. Harshini",
  },
  { name: "entry_date", label: "Date", type: "date" },

];

/* ================= BOTTOM GLOBAL ================= */
const bottomGlobalFields = [
  // 🔥 TOP METRIC BOXES (MUST BE FLAT FIELDS)
  { name: "cbg_production", label: "CBG Production (Kg)", placeholder: "e.g: 250" },
  { name: "eb_reading", label: "EB Reading (kWh)", placeholder: "e.g: 5000" },
  { name: "calorific_value", label: "Calorific Value", placeholder: "e.g: 38" },

  {
    group: "CBG Upgradation",
    className: "cbg-section",
    fields: [
      { name: "ch4_percent_cbg", label: "CH4 % (CBG)", placeholder: "e.g: 96" },
      { name: "co2_percent_cbg", label: "CO2 % (CBG)", placeholder: "e.g: 1.5" },
      { name: "o2_percent_cbg", label: "O2 % (CBG)", placeholder: "e.g: 0.2" },
      { name: "h2s_ppm_cbg", label: "H2S ppm (CBG)", placeholder: "e.g: 5" },
      { name: "n2_percent_cbg", label: "N2 % (CBG)", placeholder: "e.g: 2.3" },
      { name: "dewpoint", label: "Dew Point", placeholder: "e.g: -65" },
    ],
  },
  {
    group: "Raw Biogas Composition",
    className: "raw-section",
    fields: [
      { name: "ch4_percent_raw", label: "CH4 % (Raw)", placeholder: "e.g: 60" },
      { name: "co2_percent_raw", label: "CO2 % (Raw)", placeholder: "e.g: 35" },
      { name: "o2_percent_raw", label: "O2 % (Raw)", placeholder: "e.g: 1" },
      { name: "h2s_ppm_raw", label: "H2S ppm (Raw)", placeholder: "e.g: 1000" },
      { name: "n2_percent_raw", label: "N2 % (Raw)", placeholder: "e.g: 4" },
    ],
  },
  {
    group: "Yield Predictions",
    className: "yield-section",
    fields: [
      { name: "expected_biogas_yield", label: "Expected Biogas Yield", placeholder: "e.g: 0.85" },
      { name: "expected_methane_yield", label: "Expected Methane Yield", placeholder: "e.g: 0.55" },
    ],
  },
];

/* ================= ENTRY ================= */
const entryFields = [
  // Digester Specifications
  {
    section: "Digester Specifications",
    fields: [
      { name: "digester", label: "Digester Name", type: "text", readOnly: true, placeholder: "e.g: 1" },
      { name: "wv_of_ad", label: "W V of AD (m³)", type: "number", readOnly: true, placeholder: "e.g: 100" },
      { name: "max_feed_inlet_fi", label: "Max Feed Inlet (FI)", type: "number", readOnly: true, placeholder: "e.g: 100" },
      { name: "max_fs_capacity_of_ad", label: "Max FS Capacity (TPD)", type: "number", readOnly: true, placeholder: "e.g: 100" },
    ],
  },

  // Measurements
  {
    section: "Measurements & Biological Indicators",
    fields: [
      { name: "ph_of_ds", label: "pH of DS", placeholder: "e.g: 7.2" },
      { name: "orp", label: "ORP (mV)", placeholder: "e.g: -300" },
      { name: "temp", label: "Temperature (°C)", placeholder: "e.g: 38" },
    ],
  },
  // Titrations

  {
    section: "Titration - I",
    fields: [
      { name: "titration_v1", label: "V1 (ml)", placeholder: "e.g: 20" },
      { name: "titration_v2", label: "V2 (ml)", placeholder: "e.g: 25" },
      { name: "titration_v3", label: "V3 (ml)", placeholder: "e.g: 25" },
      { name: "titration_v4", label: "V4 (ml)", placeholder: "e.g: 25" },
      { name: "titration_v5", label: "V5 (ml)", placeholder: "e.g: 25" },
    ]
  },
  {
    section: "Titration - II",
    fields: [
      { name: "titration_a", label: "A (ml)", placeholder: "e.g: 15" },
      { name: "titration_b", label: "B (ml)", placeholder: "e.g: 18" },
    ]
  },

  // Post-Treatment
  {
    section: "Post-Treatment",
    fields: [
      { name: "ph_of_ptt", label: "pH of PTT", placeholder: "e.g: 4.5" },
      { name: "fs_added_to_ptt", label: "FS added to PTT (Kg)", placeholder: "e.g: 100" },
      { name: "water_added_to_ptt", label: "Water added to PTT (L)", placeholder: "e.g: 750" },
      { name: "special_culture_added_to_ptt", label: "Special Culture added to PTT (L)", placeholder: "e.g: 100" },
      { name: "water_added_fpt", label: "Water added FPT (L)", placeholder: "e.g: 0" },
      { name: "rs_added_to_fpt", label: "RS added to FPT (L)", placeholder: "e.g: 1000" },
      { name: "ph_booster", label: "pH Booster", placeholder: "e.g: 0" },
    ],
  },
];


/* ================= COMPONENT ================= */
const CBGCriticalFormPage = () => {
  const { id } = useParams();

  return (
    <div className="cbgcritical-form-container">



      <div className="container-form">
        <EntryForm
          topGlobalFields={topGlobalFields}
          bottomGlobalFields={bottomGlobalFields}
          entryFields={entryFields}
          moduleKey="cbg-critical"
          sectionClass="entry-section"
          editId={id}
        />
      </div>
    </div>
  );
};

export default CBGCriticalFormPage;