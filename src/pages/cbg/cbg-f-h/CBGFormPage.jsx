import EntryForm from "../../../components/EntryForm";
import { useParams } from "react-router-dom";
import "./CBGFormPage.css";

const topGlobalFields = [
  { name: "data_entered_by", label: "Data Entered By", type: "text", readOnly: false, autoFillKey: "data_entered_by", placeholder: "e.g. Mahesh" },
  { name: "entry_date", label: "Date", type: "date" },

];

const bottomGlobalFields = [
  { name: "cbg_production", label: "CBG Production (Kg)", placeholder: "e.g: 250" },
  { name: "eb_reading", label: "EB Reading (kWh)", placeholder: "e.g: 5000" },
  { name: "net_gas_produced", label: "Net Gas Produced (m³)", placeholder: "e.g: 120" },

  // Raw Biogas Composition group (Global)
  {
    group: "Raw Biogas Composition",
    fields: [
      { name: "ch4_percent_raw", label: "CH4 % (Raw)", placeholder: "e.g: 60" },
      { name: "co2_percent_raw", label: "CO2 % (Raw)", placeholder: "e.g: 37" },
      { name: "o2_percent_raw", label: "O2 % (Raw)", placeholder: "e.g: 0.3" },
      { name: "h2s_ppm_raw", label: "H2S ppm (Raw)", placeholder: "e.g: 0.2" },
      { name: "n2_percent_raw", label: "N2 % (Raw)", placeholder: "e.g: 2.5" },
    ]
  },

  {
    group: "CBG Composition",
    fields: [
      { name: "ch4_percent_cbg", label: "CH4 % (CBG)", placeholder: "e.g: 96" },
      { name: "co2_percent_cbg", label: "CO2 % (CBG)", placeholder: "e.g: 1.5" },
      { name: "o2_percent_cbg", label: "O2 % (CBG)", placeholder: "e.g: 0.2" },
      { name: "h2s_ppm_cbg", label: "H2S ppm (CBG)", placeholder: "e.g: 5" },
      { name: "n2_percent_cbg", label: "N2 % (CBG)", placeholder: "e.g: 2.3" },
      { name: "dewpoint", label: "Dew Point", placeholder: "e.g: -65" },
      { name: "calorific_value", label: "Calorific Value", placeholder: "e.g: 20" },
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
      { name: "ph_of_ds", label: "pH of DS", placeholder: "e.g: 7.2" },
      { name: "temp", label: "Temperature (°C)", placeholder: "e.g: 25" },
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
          { name: "titration_v1", label: "V1", placeholder: "e.g: 13.5" },
          { name: "titration_v2", label: "V2", placeholder: "e.g: 15.3" },
        ],
      },
      {
        container: true,
        title: "Titration II",
        fields: [
          { name: "titration_a", label: "A", placeholder: "e.g: 13.8" },
          { name: "titration_b", label: "B", placeholder: "e.g: 7.4" },
        ],
      },
    ],
  },

  // 🔹 Remaining fields
  {
    section: "Post-Treatment & Yield",
    fields: [
      { name: "ph_of_ptt", label: "pH of PTT", placeholder: "e.g: 4.5" },
      { name: "fs_added_to_ptt", label: "FS Added to PTT", placeholder: "e.g: 100" },
      { name: "water_added_to_ptt", label: "Water to PTT", placeholder: "e.g: 750" },
      { name: "special_culture_added_to_ptt", label: "Special Culture to PTT", placeholder: "e.g: 100" },
      { name: "water_added_fpt", label: "Water to FPT", placeholder: "e.g: 0" },
      { name: "rs_added_to_fpt", label: "RS to FPT", placeholder: "e.g: 1000" },
    ],
  },
];

const CBGFormPage = () => {
  const { id } = useParams();


  return (
    <div className="cbg-form-container">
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