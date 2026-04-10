import EntryForm from "../../../components/EntryForm";
import { useNavigate, useParams } from "react-router-dom";
import "./CBGFormPage.css";

const topGlobalFields = [
  { name: "data_entered_by", label: "Data Entered By", type: "text", readOnly: false, autoFillKey: "data_entered_by", placeholder: "e.g. Mahesh" },
  { name: "entry_date", label: "Date", type: "date" },
];

const bottomGlobalFields = [
  { name: "cbg_production", label: "CBG Production (Kg)", placeholder: "250" },
  { name: "eb_reading", label: "EB Reading (kWh)", placeholder: "5000" },
  { name: "net_gas_produced", label: "Net Gas Produced (m³)", placeholder: "120" },

  // Raw Biogas Composition group (Global)
  {
    group: "Raw Biogas Composition",
    fields: [
      { name: "ch4_percent_raw", label: "CH4 % (Raw)", placeholder: "60" },
      { name: "co2_percent_raw", label: "CO2 % (Raw)", placeholder: "37" },
      { name: "o2_percent_raw", label: "O2 % (Raw)", placeholder: "0.3" },
      { name: "h2s_ppm_raw", label: "H2S ppm (Raw)", placeholder: "0.2" },
      { name: "n2_percent_raw", label: "N2 % (Raw)", placeholder: "2.5" },
    ]
  },

  {
    group: "CBG Composition",
    fields: [
      { name: "ch4_percent_cbg", label: "CH4 % (CBG)", placeholder: "96" },
      { name: "co2_percent_cbg", label: "CO2 % (CBG)", placeholder: "1.5" },
      { name: "o2_percent_cbg", label: "O2 % (CBG)", placeholder: "0.2" },
      { name: "h2s_ppm_cbg", label: "H2S ppm (CBG)", placeholder: "5" },
      { name: "n2_percent_cbg", label: "N2 % (CBG)", placeholder: "2.3" },
      { name: "dewpoint", label: "Dew Point", placeholder: "-65" },
      { name: "calorific_value", label: "Calorific Value", placeholder: "20" },
    ]
  }
];

const entryFields = [
  // 🔹 Digester Specifications (Read-only from backend)
  {
    section: "Digester Specifications",
    fields: [
      { name: "digester", label: "Digester Name", type: "text", readOnly: true },
      { name: "wv_of_ad", label: "WV of AD (m³)", type: "number", readOnly: true },
      { name: "max_feed_inlet_fi", label: "Max Feed Inlet (FI)", type: "number", readOnly: true },
      { name: "max_fs_capacity_of_ad", label: "Max FS Capacity (TPD)", type: "number", readOnly: true },
    ],
  },

  // 🔹 Section 1
  {
    section: "Measurements",
    fields: [
      { name: "ph_of_ds", label: "pH of DS", placeholder: "7.2" },
      { name: "temp", label: "Temperature (°C)", placeholder: "25" },
    ],
  },

  // 🔹 Section 2 - Titration I
  {
    row: true,
    fields: [
      {
        container: true,
        title: "Titration I",
        fields: [
          { name: "titration_v1", label: "V1", placeholder: "13.5" },
          { name: "titration_v2", label: "V2", placeholder: "15.3" },
        ],
      },
      {
        container: true,
        title: "Titration II",
        fields: [
          { name: "titration_a", label: "A", placeholder: "13.8" },
          { name: "titration_b", label: "B", placeholder: "7.4" },
        ],
      },
    ],
  },

  // 🔹 Remaining fields
  {
    section: "Post-Treatment & Yield",
    fields: [
      { name: "ph_of_ptt", label: "pH of PTT", placeholder: "4.5" },
      { name: "fs_added_to_ptt", label: "FS Added to PTT", placeholder: "100" },
      { name: "water_added_to_ptt", label: "Water to PTT", placeholder: "750" },
      { name: "special_culture_added_to_ptt", label: "Special Culture to PTT", placeholder: "100" },
      { name: "water_added_fpt", label: "Water to FPT", placeholder: "0" },
      { name: "rs_added_to_fpt", label: "RS to FPT", placeholder: "1000" },
    ],
  },
];

const CBGFormPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();


  return (
    <div className="cbg-form-container">
      {/* View History Button aligned to top right */}
      {!id && (
        <div className="flex justify-end pr-2">
          <button
            onClick={() => navigate("/module/cbg/history")}
            className="cbg-view-history-btn"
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
          moduleKey="cbg"
          editId={id}
        />
      </div>
    </div>
  );
};

export default CBGFormPage;
