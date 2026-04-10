import EntryForm from "../../../components/EntryForm";
import { useNavigate, useParams } from "react-router-dom";
import "./RRRFormPage.css";

const globalFields = [
  {
    name: "data_entered_by",
    label: "Data Entered By",
    type: "text",
    readOnly: false,
    autoFillKey: "data_entered_by",
    placeholder: "e.g. Vijju",
  },
  { name: "entry_date", label: "Date", type: "date" },
];

const entryFields = [
  {
    section: "Digester Specifications",
    className: "form-section digester",
    gridClass: "form-grid",
    fields: [
      { name: "digester_label", label: "Digester Label", readOnly: true },
      { name: "designed_wv_of_ad_m3_or_kl", label: "WV of AD (m³)", readOnly: true },
      { name: "max_feed_inlet_fi_m3", label: "Max Feed Inlet (FI)", readOnly: true },
      { name: "designed_fs_capacity_of_ad_kg_d", label: "Max FS Capacity", readOnly: true },
    ],
  },

  {
    section: "Section 1",
    className: "form-section section1",
    gridClass: "form-grid",
    fields: [
      { name: "ph_of_ds", label: "pH of DS" },
    ],
  },

  {
    row: true,
    className: "form-row",
    fields: [
      {
        container: true,
        containerClass: "form-subcard",
        title: "Titration I",
        titleClass: "form-subcard-title blue",
        gridClass: "form-grid",
        fields: [
          { name: "titration_i_v1", label: "V1", placeholder: "13.5" },
          { name: "titration_i_v2", label: "V2", placeholder: "15.3" },
        ],
      },
      {
        container: true,
        containerClass: "form-subcard",
        title: "Titration II",
        titleClass: "form-subcard-title orange",
        gridClass: "form-grid",
        fields: [
          { name: "titration_ii_a", label: "A", placeholder: "13.8" },
          { name: "titration_ii_b", label: "B", placeholder: "7.4" },
        ],
      },
    ],
  },

  {
    section: "Other Details",
    className: "form-section other",
    gridClass: "form-grid",
    fields: [
      { name: "ph_of_ptt", label: "pH of PTT" },
      { name: "fs_added_to_ptt_kg_d", label: "Feed Added (kg/day)", placeholder: "100" },
      { name: "water_added_to_ptt_l", label: "Water Added to PTT (L)", placeholder: "200" },
      { name: "special_culture_added_to_ptt_l", label: "Special Culture (L)", placeholder: "0" },
      { name: "water_added_to_fpt_l", label: "Water Added to FPT (L)", placeholder: "200" },
      { name: "rs_added_to_fpt_l", label: "RS Added to FPT (L)", placeholder: "100" },
      { name: "net_gas_produced_m3_d", label: "Net Gas (m³/day)", placeholder: "12" },
    ],
  },
];

const RRRFormPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  return (
    <div className="rrr-form-container">
      {/* TOP HEADER */}
      <div className="rrr-form-header">
        <h1 className="rrr-form-title">RRR Entry</h1>

        {!id && (
          <button
            onClick={() => navigate("/module/rrr/history")}
            className="rrr-view-history-btn"
          >
            View History
          </button>
        )}
      </div>

      {/* UNIFIED FORM WRAPPER */}
      <div className="container-form">
        <EntryForm
          globalFields={globalFields}
          entryFields={entryFields}
          moduleKey="rrr"
          editId={id}
          sectionClass="form-section"
          gridClass="form-grid"
          fieldClass="form-input"
          groupClass="form-group"
          labelClass="form-label"
          rowClass="form-row"
          containerClass="form-subcard"
        />
      </div>
    </div>
  );
};

export default RRRFormPage;