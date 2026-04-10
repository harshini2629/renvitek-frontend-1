import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import WithAbbrTooltips from "../../components/WithAbbrTooltips";
import API from "../../api/axios";
import "./Profile.css";

const Profile = () => {
  const { user, updateUserPlant } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  if (!user) return <div className="container"><p>Loading...</p></div>;

  const plant = user.plant;

  const startEditing = () => {
    setFormData({ ...plant });
    setIsEditing(true);
    setMessage({ text: "", type: "" });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage({ text: "", type: "" });

    try {
      // Structure payload as requested (plant_info wrapper)
      const payload = { plant_info: formData };
      
      const res = await API.put(`/api/admin/plant/${plant.id}`, payload);
      
      if (res.data.success) {
        updateUserPlant(formData);
        setIsEditing(false);
        setMessage({ text: "Plant details updated successfully!", type: "success" });
      }
    } catch (err) {
      console.error("Failed to update plant details:", err);
      setMessage({ 
        text: err.response?.data?.message || "Failed to update plant details. Please try again.", 
        type: "error" 
      });
    } finally {
      setLoading(false);
    }
  };

  const renderField = (label, name, value, tooltipText = null) => {
    const displayValue = tooltipText || value;
    
    return (
      <div className="profile-field-group">
        <strong>{label}:</strong>
        {isEditing ? (
          <input
            type="text"
            name={name}
            value={formData[name] || ""}
            onChange={handleInputChange}
            className="profile-input"
          />
        ) : (
          <WithAbbrTooltips text={String(displayValue || "—")} />
        )}
      </div>
    );
  };

  return (
    <div className="container profile-container">

      {message.text && (
        <div className={`profile-message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="profile-sections">
        {/* Plant Specifications */}
        <div className="glass-panel profile-card">
          <div className="profile-card-header">
            <h3 className="profile-card-title">Plant Specifications</h3>
            {user.is_admin && (
              <div style={{ display: "flex", gap: "10px" }}>
                {isEditing ? (
                  <>
                    <button className="button" onClick={handleSave} disabled={loading}>
                      {loading ? "Saving..." : "Save Changes"}
                    </button>
                    <button className="button btn-cancel-edit" onClick={() => setIsEditing(false)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button className="button btn-edit-details" onClick={startEditing}>
                    Edit Plant Details
                  </button>
                )}
              </div>
            )}
          </div>
          
          <div className="profile-grid-2">
            {renderField("Plant Name", "ad_name", plant.ad_name)}
            {renderField("Client", "client_name", plant.client_name)}
          </div>
          
          <div className="profile-grid-2">
            {renderField("Location", "plant_location", plant.plant_location)}
            {renderField("Date", "date", plant.date)}
          </div>
          
          <div className="profile-grid-2">
            {renderField("Feedstock Cap (kg/d)", "feedstock_capacity_kg_d", plant.feedstock_capacity_kg_d)}
            {renderField("Feedstock Cap (TPD)", "feedstock_capacity_tpd", plant.feedstock_capacity_tpd)}
          </div>

          <div className="profile-grid-2">
            {renderField("Biogas Capacity (m³/d)", "raw_biogas_capcity_m3_d", plant.raw_biogas_capcity_m3_d)}
            {renderField("Equivalent LPG (kg/d)", "equivalent_kg_lpg_day", plant.equivalent_kg_lpg_day)}
          </div>

          <div className="profile-grid-2">
            {renderField("CBG Capacity (kg/d)", "cbg_capacity_kg_day", plant.cbg_capacity_kg_day)}
            {renderField("Number of Digesters", "digesters_count", plant.digesters_count)}
          </div>

          {renderField("Digester Type", "digester_type", plant.digester_type)}
          
          <div className="profile-grid-2">
            {renderField("Primary Feedstock", "primary_feedstock", plant.primary_feedstock)}
            {renderField("Secondary Feedstock", "secondary_feedstock", plant.secondary_feedstock)}
          </div>

          {renderField("Temperature", "operating_temperature", plant.operating_temperature)}
          
          <div className="profile-grid-2">
            {renderField("Generated By", "report_generated_by", plant.report_generated_by)}
            {renderField("Technology", "technology_used", plant.technology_used)}
          </div>
        </div>

        {/* Digesters Reference (below Plant Specifications) */}
        {Array.isArray(plant.digesters) && plant.digesters.length > 0 && (
          <div className="glass-panel profile-card">
            <h3 className="profile-card-title">Digesters Reference</h3>
            <div className="profile-table-wrapper">
              <table className="profile-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Digester</th>
                    <th>WV (m³)</th>
                    <th>FI</th>
                    <th>CBG</th>
                    <th>RRR</th>
                  </tr>
                </thead>
                <tbody>
                  {plant.digesters.map((d, i) => (
                    <tr key={d.id || i}>
                      <td>{i + 1}</td>
                      <td className="bold">{d.digester_name}</td>
                      <td>{d.wv_of_ad}</td>
                      <td>{d.max_feed_inlet_fi}</td>
                      <td>{d.max_fs_capacity_cbg_tpd}</td>
                      <td>{d.max_fs_capacity_rrr_kg_d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
