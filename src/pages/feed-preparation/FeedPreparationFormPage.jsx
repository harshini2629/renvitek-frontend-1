import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createFeed, updateFeed, getFeeds } from "../../services/feedPreparationApi";
import { useAuth } from "../../context/AuthContext";
import { useDate } from "../../context/DateContext";
import "./FeedPreparation.css";

const FeedPreparationFormPage = () => {
  const { user } = useAuth();
  const { selectedDate } = useDate();
  const navigate = useNavigate();
  const { id } = useParams();
  const isSubmittingRef = useRef(false);

  const [form, setForm] = useState({
    entry_date: "",
    target_ts_percent: "",
    mac_water_to_add_percent: "",
    feedstocks: [
      { feedstock_no: 1, name_of_the_feedstock: "", ts_percent: "", quantity_kg: "" }
    ]
  });

  const [result, setResult] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (id) {
      getFeeds()
        .then(res => {
          const records = res?.data?.data || [];
          const selected = records.find(d => d.id === Number(id));

          if (selected) {
            setForm({
              entry_date: selected.entry_date ?? "",
              target_ts_percent: selected.target_ts_percent ?? "",
              mac_water_to_add_percent: selected.mac_water_to_add_percent ?? "",
              feedstocks: selected.feedstocks.map(fs => ({
                feedstock_no: fs.feedstock_no,
                name_of_the_feedstock: fs.name_of_the_feedstock ?? "",
                ts_percent: fs.ts_percent ?? "",
                quantity_kg: fs.quantity_kg ?? ""
              }))
            });
          }
        })
        .catch(err => console.error("[FeedPrep] Load failed:", err));
    }
  }, [id]);

  useEffect(() => {
    if (selectedDate && !id) {
      setForm(prev => ({ ...prev, entry_date: selectedDate }));
    }
  }, [selectedDate, id]);

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFeedstockChange = (index, field, value) => {
    const updated = [...form.feedstocks];
    updated[index] = { ...updated[index], [field]: value };
    setForm(prev => ({ ...prev, feedstocks: updated }));
  };

  const addFeedstock = () => {
    setForm(prev => ({
      ...prev,
      feedstocks: [
        ...prev.feedstocks,
        {
          feedstock_no: prev.feedstocks.length + 1,
          name_of_the_feedstock: "",
          ts_percent: "",
          quantity_kg: ""
        }
      ]
    }));
  };

  const removeFeedstock = (index) => {
    if (form.feedstocks.length === 1) return;
    setForm(prev => ({
      ...prev,
      feedstocks: prev.feedstocks
        .filter((_, i) => i !== index)
        .map((fs, i) => ({ ...fs, feedstock_no: i + 1 }))
    }));
  };

  const resetForm = () => {
    setForm({
      entry_date: selectedDate || "",
      target_ts_percent: "",
      mac_water_to_add_percent: "",
      feedstocks: [
        { feedstock_no: 1, name_of_the_feedstock: "", ts_percent: "", quantity_kg: "" }
      ]
    });
    setResult(null);
    setShowModal(false);
    setError("");
    setSuccess("");
  };

  const validate = () => {
    if (!form.entry_date) return "Date is required.";
    if (!form.target_ts_percent || isNaN(Number(form.target_ts_percent)))
      return "Target TS % must be valid.";

    for (let i = 0; i < form.feedstocks.length; i++) {
      const fs = form.feedstocks[i];
      if (!fs.name_of_the_feedstock.trim()) return `Feedstock ${i + 1}: Name required`;
      if (!fs.ts_percent || isNaN(Number(fs.ts_percent))) return `Feedstock ${i + 1}: TS % invalid`;
      if (!fs.quantity_kg || isNaN(Number(fs.quantity_kg))) return `Feedstock ${i + 1}: Quantity invalid`;
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    setError("");
    setSuccess("");

    const vErr = validate();
    if (vErr) {
      setError(vErr);
      isSubmittingRef.current = false;
      return;
    }

    setSubmitting(true);

    const payload = {
      plant_id: user?.plant?.id,
      entry_date: form.entry_date,
      target_ts_percent: Number(form.target_ts_percent),
      mac_water_to_add_percent: Number(form.mac_water_to_add_percent),
      feedstocks: form.feedstocks.map(fs => ({
        feedstock_no: fs.feedstock_no,
        name_of_the_feedstock: fs.name_of_the_feedstock || "",
        ts_percent: Number(fs.ts_percent),
        quantity_kg: Number(fs.quantity_kg)
      }))
    };

    try {
      let finalId = id;

      // If this is a "new" submission, check if a record already exists for this date/plant
      if (!finalId) {
        const checkRes = await getFeeds();
        const records = checkRes?.data?.data || [];
        const existing = records.find(r =>
          r.entry_date === form.entry_date &&
          Number(r.plant_id) === Number(user?.plant?.id)
        );
        if (existing) {
          finalId = existing.id;
        }
      }

      const res = finalId
        ? await updateFeed(finalId, payload)
        : await createFeed(payload);

      setResult(res.data?.data || res.data || res);
      setSuccess("Calculation and storage successful!");
      setShowSuccessModal(true);
    } catch (err) {
      console.error(err);
      setError("Submission failed. Please check all fields.");
    } finally {
      setSubmitting(false);
      isSubmittingRef.current = false;
    }
  };

  const handleKeyNavigation = (e) => {
    const inputs = Array.from(document.querySelectorAll("input"));
    const index = inputs.indexOf(e.target);
    if (e.key === "ArrowRight" && index < inputs.length - 1) inputs[index + 1].focus();
    if (e.key === "ArrowLeft" && index > 0) inputs[index - 1].focus();
  };

  return (
    <div className="fp-page">
      <form className="fp-form-wrapper" onSubmit={handleSubmit}>
        <div className="fp-header">
          <div>
            <h2 className="fp-title">{id ? "Edit" : "New"} Feed Preparation</h2>
            <p className="fp-subtitle">Configure feedstocks</p>
          </div>
          <button type="button" className="fp-btn fp-btn-green" onClick={() => navigate("/feed-prep/history")}>History</button>
        </div>

        <div className="fp-card">
          <h3 className="fp-section-title uppercase black bold">1 RAW MATERIAL INPUTS</h3>

          <div className="fp-input-row-3 header-labels">
            <span className="fp-input-label">Material Name</span>
            <span className="fp-input-label">TS %</span>
            <span className="fp-input-label">Quantity (kg)</span>
          </div>

          {form.feedstocks.map((fs, index) => (
            <div key={index} className="fp-feedstock-card no-margin">
              <div className="fp-input-row-3">
                <input className="fp-input" placeholder="e.g: Napier grass" value={fs.name_of_the_feedstock} onChange={e => handleFeedstockChange(index, "name_of_the_feedstock", e.target.value)} onKeyDown={handleKeyNavigation} />
                <input type="number" className="fp-input" placeholder="e.g: 20%" value={fs.ts_percent} onChange={e => handleFeedstockChange(index, "ts_percent", e.target.value)} onKeyDown={handleKeyNavigation} />
                <input type="number" className="fp-input" placeholder="e.g: 100kg" value={fs.quantity_kg} onChange={e => handleFeedstockChange(index, "quantity_kg", e.target.value)} onKeyDown={handleKeyNavigation} />
              </div>
              {form.feedstocks.length > 1 && <button type="button" className="fp-remove-line-btn" onClick={() => removeFeedstock(index)}>✕</button>}
            </div>
          ))}
          <button className="fp-add-material-btn" type="button" onClick={addFeedstock}>＋ Add Material</button>
        </div>

        <div className="fp-section no-shadow">
          <h3 className="fp-section-title uppercase black bold" placeholder="e.g: 20%">2 TARGET TS %</h3>
          <input type="number" name="target_ts_percent" className="fp-input full mb-8" value={form.target_ts_percent} onChange={handleChange} onKeyDown={handleKeyNavigation} />
          <div className="fp-quick-select-row">
            {[5, 8, 10, 12].map(val => (
              <button key={val} type="button" className={Number(form.target_ts_percent) === val ? "fp-select-btn active" : "fp-select-btn"} onClick={() => setForm(prev => ({ ...prev, target_ts_percent: val }))}>{val}%</button>
            ))}
          </div>
        </div>

        <div className="fp-section no-shadow">
          <h3 className="fp-section-title uppercase black bold" placeholder="e.g: 20%">3 MAC added %</h3>
          <input type="number" name="mac_water_to_add_percent" className="fp-input full mb-8" value={form.mac_water_to_add_percent} onChange={handleChange} onKeyDown={handleKeyNavigation} />
          <div className="fp-quick-select-row">
            {[70, 80, 90].map(val => (
              <button key={val} type="button" className={Number(form.mac_water_to_add_percent) === val ? "fp-select-btn active" : "fp-select-btn"} onClick={() => setForm(prev => ({ ...prev, mac_water_to_add_percent: val }))}>{val}%</button>
            ))}
          </div>
        </div>

        {result && (
          <div className="fp-section results-bg">
            <h3 className="fp-section-title uppercase black bold">4 CALCULATION RESULTS</h3>
            <div className="fp-result-grid small mb-8">
              <div className="fp-result-card blue">
                <span className="fp-label black">Total Feed</span>
                <h4 className="black">{result.total_feed_stock_kg} kg</h4>
              </div>
              <div className="fp-result-card green">
                <span className="fp-label black">Final Weight</span>
                <h4 className="black">{result.final_feed_slurry_quantity_kg} kg</h4>
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                className="fp-calc-btn"
                type="button"
                style={{ flex: 1, fontSize: "12px", padding: "10px" }}
                onClick={() => setShowModal(true)}
              >
                View Full Breakdown
              </button>
              <button
                className="fp-reset-btn"
                type="button"
                style={{ background: "#f0f9ff", borderColor: "#bae6fd", color: "#0369a1", fontSize: "12px", padding: "10px" }}
                onClick={() => navigate("/feed-prep/history")}
              >
                Go to History
              </button>
            </div>
          </div>
        )}

        <div className="fp-form-actions">
          <button className="fp-calc-btn" type="submit" disabled={submitting}>{submitting ? "Calculating..." : "Calculate"}</button>
          <button className="fp-reset-btn" type="button" onClick={resetForm}>Reset</button>
        </div>

        {error && <p className="fp-error-msg">{error}</p>}
        {success && <p className="fp-success-msg text-center">{success}</p>}

        {/* DETAILED MODAL */}
        {showModal && result && (
          <div className="fp-modal-overlay">
            <div className="fp-modal large">
              <button className="fp-modal-close" onClick={() => setShowModal(false)}>✕</button>

              <div className="fp-modal-header-actions">
                <div>
                  <h2 className="fp-modal-title black">Final Calculation breakdown</h2>
                  <p className="fp-subtext black bold">{result.entry_date} • Target TS {result.target_ts_percent}%</p>
                </div>
              </div>

              <div className="fp-section">
                <h3 className="fp-section-title black">Feedstock & Mixing Data</h3>
                <div className="fp-feedstock-table">
                  <div className="fp-feedstock-row header">
                    <span>No</span><span>Feedstock</span><span>TS %</span><span>Quantity (kg)</span><span>Solids (kg)</span>
                  </div>
                  {result.feedstocks?.map((fs, i) => {
                    const solids = (Number(fs.ts_percent) / 100) * Number(fs.quantity_kg);
                    return (
                      <div key={i} className="fp-feedstock-row">
                        <span className="black">{fs.feedstock_no}</span>
                        <span className="black">{fs.name_of_the_feedstock}</span>
                        <span className="black">{fs.ts_percent}</span>
                        <span className="black">{fs.quantity_kg}</span>
                        <span className="black">{solids.toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="fp-section">
                <h3 className="fp-section-title black">Mass Balance Summary</h3>
                <div className="fp-result-grid">
                  <div className="fp-result-card blue">
                    <span className="fp-label black">Total Feed</span>
                    <h4 className="black">{result.total_feed_stock_kg} kg</h4>
                  </div>
                  <div className="fp-result-card green">
                    <span className="fp-label black">Initial TS %</span>
                    <h4 className="black">{result.current_slurry_ts_percent}%</h4>
                  </div>
                  <div className="fp-result-card green">
                    <span className="fp-label black">Final Weight</span>
                    <h4 className="black">{result.final_feed_slurry_quantity_kg} kg</h4>
                  </div>
                </div>
              </div>

              <div className="fp-section">
                <h3 className="fp-section-title black">Water Requirements</h3>
                <div className="fp-result-grid small">
                  <div className="fp-result-card blue">
                    <span className="fp-label black">Fresh Water</span>
                    <h4 className="black">{result.fresh_water_to_add_l} L</h4>
                  </div>
                  <div className="fp-result-card green">
                    <span className="fp-label black">MAC Water</span>
                    <h4 className="black">{result.mac_water_to_add_l} L</h4>
                  </div>
                </div>
              </div>

              <div className="fp-section">
                <h3 className="fp-section-title black">Process Parameters</h3>
                <div className="fp-result-grid small">
                  <div className="fp-result-card gray">
                    <span className="fp-label black">Dilution Factor</span>
                    <h4 className="black bold">{result.dilution_factor}</h4>
                  </div>
                  <div className="fp-result-card gray">
                    <span className="fp-label black">Total Water Req.</span>
                    <h4 className="black bold">{result.total_process_water_requirement} L</h4>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CALCULATION SUCCESS MODAL */}
        {showSuccessModal && (
          <div className="fp-modal-overlay success-layer">
            <div className="fp-modal success-mini">
              <button className="fp-modal-close" onClick={() => setShowSuccessModal(false)}>✕</button>

              <div className="fp-success-content">
                <div className="fp-success-icon-ring">
                  <div className="fp-success-icon">✓</div>
                </div>
                <h3 className="fp-modal-title center text-2xl font-extrabold text-[var(--accent-dark)]">Calculation Successful!</h3>
                <p className="fp-success-text text-center text-[var(--color-text-secondary)] font-medium">Your feedstock mass balance has been computed with precision.</p>

                <div className="fp-modal-actions-row">
                  <button
                    type="button"
                    className="fp-modal-view-btn-premium"
                    onClick={() => {
                      setShowSuccessModal(false);
                      navigate("/feed-prep/history", { state: { autoShowId: result?.id } });
                    }}
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    className="fp-modal-ok-btn"
                    onClick={() => setShowSuccessModal(false)}
                  >
                    OK
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};

export default FeedPreparationFormPage;