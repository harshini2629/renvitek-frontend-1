import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import InputField from "./InputField";
import * as rrrService from "../services/rrrService";
import * as cbgService from "../services/cbgService";
import * as cbgCriticalService from "../services/cbgCriticalService";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import WithAbbrTooltips from "./WithAbbrTooltips";

const EntryForm = ({
  globalFields,
  topGlobalFields,
  bottomGlobalFields,
  entryFields,
  moduleKey,
  editId,
  sectionClass,
  gridClass,
  fieldClass,
  groupClass,
  labelClass,
  rowClass,
  containerClass
}) => {
  const navigate = useNavigate();
  const { user, refreshPlantInfo } = useAuth();
  const formRef = useRef(null);
  const isSubmittingRef = useRef(false);

  const effectiveTopGlobal = topGlobalFields || globalFields || [];
  const effectiveBottomGlobal = bottomGlobalFields || [];
  // useMemo prevents a new array reference every render, which would cause useEffect loops
  const allGlobalFields = useMemo(
    () => [...effectiveTopGlobal, ...effectiveBottomGlobal],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topGlobalFields, globalFields, bottomGlobalFields]
  );

  // Helper to get all field definitions, whether flat or grouped
  const getFlatFields = useCallback((fields) => {
    if (!fields) return [];
    return fields.reduce((acc, f) => {
      if (f.fields) {
        return [...acc, ...getFlatFields(f.fields)];
      }
      return [...acc, f];
    }, []);
  }, []);

  const getAutoFillValue = (field) => {
    if (field.autoFillKey === "data_entered_by") {
      return user?.plant?.data_entered_by || user?.plant?.client_name || "";
    }
    return "";
  };

  const initGlobal = () => getFlatFields(allGlobalFields).reduce((acc, f) => {
    acc[f.name] = getAutoFillValue(f);
    return acc;
  }, {});

  const sortedPlantDigesters = useMemo(() => {
    const digesters = user?.plant?.digesters || [];
    return [...digesters].sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
  }, [user?.plant?.digesters]);

  const initEntry = useCallback((index = 0) => {
    return getFlatFields(entryFields).reduce((acc, f) => {
      const d = sortedPlantDigesters?.[index];

      // ✅ RRR / CBG / CRITICAL safe block
      if ((moduleKey === "cbg" || moduleKey === "cbg-critical" || moduleKey === "rrr") && d) {

        // ✅ RRR mapping
        if (moduleKey === "rrr") {

          if (f.name === "digester_label") {
            acc[f.name] =
              d?.digester_label ||
              d?.digester_name ||
              d?.digester ||
              `D${index + 1}`;
            return acc;
          }

          const rrrMapping = {
            designed_wv_of_ad_m3_or_kl: "wv_of_ad",
            max_feed_inlet_fi_m3: "max_feed_inlet_fi",
            designed_fs_capacity_of_ad_kg_d: "max_fs_capacity_rrr_kg_d"
          };

          if (rrrMapping[f.name]) {
            acc[f.name] = d?.[rrrMapping[f.name]] || "";
            return acc;
          }
        }

        // ✅ CBG / CBG-Critical mapping
        if (moduleKey === "cbg" || moduleKey === "cbg-critical") {
          if (f.name === "digester") {
            acc[f.name] = d?.digester_label || d?.digester_name || d?.digester || `D${index + 1}`;
            return acc;
          }

          const cbgMapping = {
            wv_of_ad: "wv_of_ad",
            max_feed_inlet_fi: "max_feed_inlet_fi",
            max_fs_capacity_of_ad: "max_fs_capacity_cbg_tpd"
          };

          if (cbgMapping[f.name]) {
            acc[f.name] = d?.[cbgMapping[f.name]] || "";
            return acc;
          }
        }
      }

      // ✅ DEFAULT FALLBACK (VERY IMPORTANT)
      acc[f.name] = "";
      return acc;

    }, {});
  }, [entryFields, moduleKey, sortedPlantDigesters, getFlatFields]);
  useEffect(() => {
    if (moduleKey === "rrr" && sortedPlantDigesters.length > 0) {
      setEntries([initEntry(0)]);
    }
  }, [sortedPlantDigesters, moduleKey, initEntry]);


  const [globalData, setGlobalData] = useState(initGlobal());
  const [entries, setEntries] = useState([initEntry(0)]);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedDate, setSubmittedDate] = useState(null);

  // Sync auto-fill fields if user was null during initialization
  useEffect(() => {
    if (user && !editId) {
      console.log("[EntryForm] User loaded, checking sync needs...");

      // Auto-trigger refresh if plant info seems empty (no digesters)
      const needsRefresh = !user.plant?.digesters || user.plant.digesters.length === 0;
      if (needsRefresh) {
        console.log("[EntryForm] Plant details empty, triggering auto-refresh...");
        refreshPlantInfo().then(freshPlant => {
          if (freshPlant?.digesters?.length > 0) {
            setEntries(freshPlant.digesters.map((_, i) => initEntry(i)));
          }
        });
      }

      setGlobalData(prev => {
        const updated = { ...prev };
        let changed = false;
        getFlatFields(allGlobalFields).forEach(f => {
          if (f.autoFillKey === "data_entered_by" && (!updated[f.name] || updated[f.name] === "")) {
            updated[f.name] = getAutoFillValue(f) || "";
            changed = true;
          }
        });
        return changed ? updated : prev;
      });

      // Ensure the form is populated with all plant digesters for CBG or CBG-Critical
      if (moduleKey === "cbg" || moduleKey === "cbg-critical") {
        const plantDigesters = user?.plant?.digesters || [];
        if (plantDigesters.length > 0) {
          setEntries(prev => {
            const hasSpecData = Boolean(prev[0].wv_of_ad);
            const isPlaceholder = prev.length === 1 && (prev[0].digester === "D1") && !hasSpecData;

            if (isPlaceholder) {
              return plantDigesters.map((_, i) => initEntry(i));
            }
            return prev;
          });
        }
      }

      // Ensure the first entry is populated for RRR
      if (moduleKey === "rrr") {
        const plantDigesters = user?.plant?.digesters || [];

        if (plantDigesters.length > 0) {
          setEntries(() => {
            // ALWAYS reinitialize when digesters available
            return [initEntry(0)];
          });
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, editId, moduleKey, initEntry]);

  // PREFILL DATA FOR EDIT
  useEffect(() => {
    if (!editId) return;

    const fetchData = async () => {
      try {
        let allData;

        if (moduleKey === "rrr") {
          allData = await rrrService.getRRRData();
        } else if (moduleKey === "cbg") {
          allData = await cbgService.getCBGData();
        } else if (moduleKey === "cbg-critical") {
          allData = await cbgCriticalService.getCBGCriticalData();
        }

        const dataArr = Array.isArray(allData) ? allData : (allData?.data || []);
        const record = dataArr.find((item) => item.id === Number(editId));

        if (record) {
          const newGlobal = {};
          getFlatFields(allGlobalFields).forEach(f => {
            newGlobal[f.name] = record[f.name] ?? "";
          });
          setGlobalData(newGlobal);

          const newEntries = record.digesters.map(d => {
            const newEntry = {};
            if (d.id) newEntry.id = d.id;

            getFlatFields(entryFields).forEach(f => {
              newEntry[f.name] = d[f.name] ?? "";
            });

            return newEntry;
          });

          setEntries(newEntries.length ? newEntries : [initEntry(0)]);
        } else {
          const newEntry = {};
          if (record.id) newEntry.id = record.id;

          getFlatFields(entryFields).forEach(f => {
            newEntry[f.name] = record[f.name] ?? "";
          });
          setEntries([newEntry]);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, moduleKey, allGlobalFields, entryFields]);

  // HANDLE CHANGES
  const handleGlobalChange = (e) => {
    const { name, value } = e.target;
    setGlobalData(prev => ({ ...prev, [name]: value }));
  };

  const handleEntryChange = (index, e) => {
    const { name, value } = e.target;
    const updated = [...entries];
    updated[index][name] = value;
    setEntries(updated);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const current = e.target;
      if (!current || !formRef.current) return;
      const all = Array.from(formRef.current.querySelectorAll('input:not([readonly])'));
      const idx = all.indexOf(current);
      if (e.key === "ArrowRight" && idx < all.length - 1) all[idx + 1].focus();
      if (e.key === "ArrowLeft" && idx > 0) all[idx - 1].focus();
    }
  };

  // VALIDATION
  const validate = () => {
    if (!globalData.entry_date) {
      return "Entry Date is required";
    }
    // Validate Global (skip readOnly auto-filled fields)
    for (let f of getFlatFields(allGlobalFields)) {
      if (f.readOnly) continue;
      if (
        (globalData[f.name] === "" ||
          globalData[f.name] === null ||
          globalData[f.name] === undefined) &&
        !f.optional
      ) {
        console.error("Missing field:", f.name);
        return `Missing field: ${f.label}`;
      }
    }
    // Validate Entries
    const flatFields = getFlatFields(entryFields);
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      for (let f of flatFields) {
        // Skip read-only spec fields — they are auto-filled from plant data
        if (f.readOnly) continue;
        const val = entry[f.name];
        if (!val && val !== 0) return `Entry ${i + 1}: "${f.label}" is required`;

        // Logical checks if numeric
        if (f.type !== "text" && f.type !== "date") {
          const num = Number(val);
          if (isNaN(num)) return `Entry ${i + 1}: "${f.label}" must be a number`;
          // Allow negatives for fields like dewpoint
          const allowNegative = ["dewpoint"].includes(f.name);
          if (!allowNegative && num < 0) return `Entry ${i + 1}: "${f.label}" cannot be negative`;
          if (f.name.includes("ph") && num > 14) return `Entry ${i + 1}: "${f.label}" — pH must be ≤ 14`;
        }
      }
      if (flatFields.some(f => f.name === "titration_i_v1" || f.name === "titration_v1")) {
        const v1 = entry.titration_i_v1 || entry.titration_v1;
        const v2 = entry.titration_i_v2 || entry.titration_v2;
        if (v2 != null && v1 != null && Number(v2) < Number(v1)) {
          return `Entry ${i + 1}: V2 must be ≥ V1 in Titration I`;
        }
      }
    }
    return null;
  };

  const removeEntry = (index) => {
    if (entries.length === 1) return;
    setEntries(entries.filter((_, i) => i !== index));
  };

  // SUBMIT
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;

    isSubmittingRef.current = true;
    setSubmitting(true);
    setError("");
    setSuccess("");

    const vErr = validate();
    if (vErr) {
      setError(vErr);
      setSubmitting(false);
      isSubmittingRef.current = false;
      return;
    }

    try {
      const plant_id = user?.plant?.id;
      let payload;

      const sanitizedGlobal = {};
      getFlatFields(allGlobalFields).forEach(f => {
        const val = globalData[f.name];
        sanitizedGlobal[f.name] = (f.type === "text" || f.type === "date") ? val : (val === "" ? 0 : Number(val));
      });

      const SCHEMAS = {
        rrr: {
          daily: [
            "data_entered_by",
            "entry_date",
            "plant_id",
            "advisory_notes"
          ],
          digesters: [
            "digester_label",
            "designed_wv_of_ad_m3_or_kl",
            "max_feed_inlet_fi_m3",
            "designed_fs_capacity_of_ad_kg_d",

            "ph_of_ds",
            "titration_i_v1",
            "titration_i_v2",
            "titration_ii_a",
            "titration_ii_b",

            "ph_of_ptt",
            "fs_added_to_ptt_kg_d",
            "water_added_to_ptt_l",
            "special_culture_added_to_ptt_l",
            "water_added_to_fpt_l",
            "rs_added_to_fpt_l",

            "net_gas_produced_m3_d"
          ]
        },
        cbg: {
          daily: [
            "data_entered_by",
            "entry_date",
            "cbg_production",
            "eb_reading",
            "ch4_percent_cbg",
            "co2_percent_cbg",
            "o2_percent_cbg",
            "h2s_ppm_cbg",
            "n2_percent_cbg",
            "dewpoint",
            "calorific_value",
            "plant_id",
            "advisory_notes"
          ],
          digesters: [
            "digester",
            "wv_of_ad",
            "max_feed_inlet_fi",
            "max_fs_capacity_of_ad",
            "ph_of_ds",
            "temp",
            "titration_v1",
            "titration_v2",
            "titration_a",
            "titration_b",
            "ph_of_ptt",
            "fs_added_to_ptt",
            "water_added_to_ptt",
            "special_culture_added_to_ptt",
            "water_added_fpt",
            "rs_added_to_fpt",
            "net_gas_produced",
            "plant_id",
            "entry_date",
            "ch4_percent_raw",
            "co2_percent_raw",
            "o2_percent_raw",
            "h2s_ppm_raw",
            "n2_percent_raw"
          ]
        },

        "cbg-critical": {
          daily: [
            "data_entered_by", "entry_date", "cbg_production", "eb_reading",
            "ch4_percent_cbg", "co2_percent_cbg", "o2_percent_cbg", "h2s_ppm_cbg",
            "n2_percent_cbg", "calorific_value", "dewpoint",
            "expected_biogas_yield", "expected_methane_yield",
            "plant_id", "advisory_notes"
          ],
          digesters: [
            "digester", "wv_of_ad", "max_feed_inlet_fi", "max_fs_capacity_of_ad",
            "ph_of_ds", "orp", "temp",
            "titration_v1", "titration_v2", "titration_v3",
            "titration_v4", "titration_v5",
            "titration_a", "titration_b",
            "ph_of_ptt",
            "fs_added_to_ptt", "water_added_to_ptt",
            "special_culture_added_to_ptt",
            "water_added_fpt", "rs_added_to_fpt",
            "ph_booster",
            "plant_id", "entry_date"
          ]
        }
      };

      const schema = SCHEMAS[moduleKey];
      if (!schema) throw new Error("Unknown module schema configuration.");

      // 1. Build Strict Daily Payload
      const dailyPayload = { plant_id };
      schema.daily.forEach(key => {
        const val = sanitizedGlobal[key];

        if (val !== undefined && val !== "" && val !== null) {
          dailyPayload[key] = val;
        }
      });

      // 2. Build Strict Digesters Payload Array
      const digestersPayload = entries.map((entry, idx) => {
        // ── Step 1: Flatten & pre-process all entry-level field values ──
        // readOnly spec fields (designed_wv_of_ad_m3_or_kl etc.) are included for RRR
        // because the backend needs them for HRT/biogas yield calculations.
        const rawEntry = {};
        if (entry.id) rawEntry.id = entry.id;

        getFlatFields(entryFields).forEach(f => {
          const isSpecField = [
            "designed_wv_of_ad_m3_or_kl", "max_feed_inlet_fi_m3", "designed_fs_capacity_of_ad_kg_d", "digester_label",
            "wv_of_ad", "max_feed_inlet_fi", "max_fs_capacity_of_ad", "digester"
          ].includes(f.name);

          if (f.readOnly && !f.sync && !isSpecField) return;

          const val = entry[f.name];
          // Convert empty strings to 0 for numeric fields; keep text/date as-is
          rawEntry[f.name] = (f.type === "text" || f.type === "date")
            ? (val ?? "")
            : (val === "" || val === null || val === undefined ? 0 : Number(val));
        });

        // Ensure the digester label is always present
        const digesterKey = moduleKey === 'rrr' ? 'digester_label' : 'digester';
        if (!rawEntry[digesterKey]) rawEntry[digesterKey] = entry[digesterKey] || `Digester ${idx + 1}`;

        // ── Step 2: Build filtered payload from schema ──
        // Primary source  → rawEntry (pre-processed entry-level values)
        // Fallback source → sanitizedGlobal (global fields like data_entered_by, entry_date)
        const filtered = {
          plant_id,
          entry_date: sanitizedGlobal?.entry_date || globalData?.entry_date || ""
        };
        if (rawEntry.id) filtered.id = rawEntry.id;

        const numericSchemaFields = [
          "ph_of_ds", "temp", "orp",
          "titration_v1", "titration_v2", "titration_v3", "titration_v4", "titration_v5",
          "titration_a", "titration_b",
          "ph_of_ptt", "fs_added_to_ptt", "water_added_to_ptt",
          "special_culture_added_to_ptt", "water_added_fpt", "rs_added_to_fpt",
          "net_gas_produced", "net_gas_produced_m3_d", "ph_booster",
          "wv_of_ad", "max_feed_inlet_fi", "max_fs_capacity_of_ad",
          "designed_wv_of_ad_m3_or_kl", "max_feed_inlet_fi_m3", "designed_fs_capacity_of_ad_kg_d"
        ];

        schema.digesters.forEach(key => {
          let val = rawEntry[key];
          if (val === undefined || val === null || val === "") {
            val = sanitizedGlobal[key];
          }

          if (numericSchemaFields.includes(key)) {
            const num = Number(val);
            val = isNaN(num) ? 0 : num;
          }

          if (val !== undefined && val !== null) {
            filtered[key] = val;
          }
        });

        return filtered;
      });

      // Combine into the requested payload structure { daily: {}, digesters: [] }
      payload = {
        ...dailyPayload,
        digesters: digestersPayload
      };

      if (editId) {
        console.log(`[EntryForm] PUT /api/${moduleKey}/${editId} Payload:`, JSON.stringify(payload, null, 2));
        if (moduleKey === "rrr") {
          await rrrService.updateRRREntry(editId, payload);
        } else if (moduleKey === "cbg") {
          await cbgService.updateCBGEntry(editId, payload);
        } else if (moduleKey === "cbg-critical") {
          await cbgCriticalService.updateCBGCriticalEntry(editId, payload);
        }
        setSuccess("Record updated!");
      } else {
        console.log(`[EntryForm] POST /api/${moduleKey} Payload:`, JSON.stringify(payload, null, 2));
        if (moduleKey === "rrr") {
          await rrrService.createRRREntry(payload);
        } else if (moduleKey === "cbg") {
          await cbgService.createCBGEntry(payload);
        } else if (moduleKey === "cbg-critical") {
          await cbgCriticalService.createCBGCriticalEntry(payload);
        }
        setSuccess("Success! Shared entries submitted.");
      }

      setSubmittedDate(globalData.entry_date);
      if (!editId) setEntries([initEntry()]);

      setTimeout(() => {
        navigate(`/module/${moduleKey}/report/${globalData.entry_date}`);
      }, 1500);

    } catch (err) {
      console.error("[EntryForm] Submit error:", err);
      let errMsg = "";
      const data = err.response?.data;
      if (data?.message) errMsg = data.message;
      else if (data?.error) errMsg = data.error;

      // Handle structured RRR validation errors if present
      if (data?.errors && Array.isArray(data.errors)) {
        const specificErrors = data.errors.flatMap(item => {
          const prefix = item.index !== undefined ? `Entry ${item.index + 1}: ` : "";
          return item.errors.map(e => `${prefix}${e}`);
        }).join("\n");
        if (specificErrors) errMsg = specificErrors;
      }
      // Handle standard FastAPI/Zod detail errors
      else if (data?.detail) {
        if (Array.isArray(data.detail)) {
          errMsg = data.detail.map(d => {
            const field = d.loc ? d.loc.filter(x => x !== "body").join(" → ") : "";
            return field ? `"${field}": ${d.msg}` : d.msg;
          }).join("\n");
        } else if (typeof data.detail === "string") errMsg = data.detail;
        else errMsg = JSON.stringify(data.detail);
      } else if (data) errMsg = typeof data === "object" ? JSON.stringify(data) : String(data).substring(0, 300);

      if (!errMsg && err.message) errMsg = err.message;
      if (!errMsg) errMsg = "Submission failed. Please check all fields and try again.";

      // 🔥 CRITICAL: Log exact errors to console for developer debugging
      if (data?.errors) console.error("[EntryForm] Validation Errors:", data.errors);

      setError(errMsg);
    } finally {
      setSubmitting(false);
      isSubmittingRef.current = false;
    }
  };

  const renderGlobalFieldsArray = (fieldsArray) => {
    return fieldsArray.map((f, fIdx) => {
      if (f.group && f.fields) {
        return (
          <div key={`global-group-${f.group || fIdx}`} className="field-group-container" style={{
            gridColumn: "1 / -1",
            marginTop: "16px",
            padding: "16px",
            background: "rgba(0,0,0,0.2)",
            borderRadius: "12px",
            border: "1px solid var(--border-color)",
            position: "relative"
          }}>
            <h4 style={{
              fontSize: "0.95rem",
              color: "var(--accent-amber)",
              paddingBottom: "8px",
              marginBottom: "12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              borderBottom: "1px solid rgba(255,255,255,0.05)"
            }}>
              <span style={{ width: "8px", height: "8px", background: "var(--accent-amber)", borderRadius: "2px" }}></span>
              {f.group}
            </h4>
            <div className="form-grid">
              {f.fields.map(subF => (
                <InputField
                  key={subF.name}
                  label={<WithAbbrTooltips text={subF.label} />}
                  name={subF.name}
                  type={subF.type || "number"}
                  value={globalData[subF.name] ?? ""}
                  onChange={handleGlobalChange}
                  readOnly={subF.readOnly}
                  onKeyDown={handleKeyDown}
                  placeholder={subF.placeholder}
                  required={subF.required}
                />
              ))}
            </div>
          </div>
        );
      }
      const isEnteredByField = f.name === "data_entered_by";
      const fieldReadOnly = editId && isEnteredByField ? true : (f.readOnly || false);
      return (
        <InputField
          key={f.name}
          label={<WithAbbrTooltips text={f.label} />}
          name={f.name}
          type={f.type || "text"}
          value={globalData[f.name] ?? ""}
          onChange={handleGlobalChange}
          readOnly={fieldReadOnly}
          onKeyDown={handleKeyDown}
          placeholder={f.placeholder}
          required={f.required}
        />
      );
    });
  };

  return (
    <form className="flex flex-col gap-8 pb-12" onSubmit={handleSubmit} ref={formRef}>
      <div className="flex justify-between items-end border-b border-[var(--color-border)] pb-8 mb-4">
        <div>
          <h2 className="text-3xl font-extrabold text-[var(--green-darkest)] m-0 tracking-tight">
            {moduleKey === "cbg" ? "CBG Data Management" : (moduleKey?.toUpperCase() + " Entry")}
          </h2>
          <p className="text-sm text-[var(--color-text-muted)] mt-1 font-medium">Capture daily operations data with high precision.</p>
        </div>
      </div>

      {effectiveTopGlobal.length > 0 && (
        <div className="glass-card mb-8 p-8 border-l-[6px] border-l-[var(--green-primary)]">
          <h3 className="text-sm font-bold text-[var(--green-darkest)] mb-8 flex items-center gap-3 uppercase tracking-[0.1em] opacity-80">
            General Information
          </h3>
          <div className="form-grid">
            {renderGlobalFieldsArray(effectiveTopGlobal)}
          </div>
        </div>
      )}

      {entries.map((entry, index) => (
        <div key={entry.id || `entry-${index}`} className="flex flex-col gap-6">
          {index === 0 && effectiveBottomGlobal.length > 0 && (
            <div className="section-card">
              <div className="section-title">
                <span className="w-2 h-4 bg-[var(--accent-amber)] rounded-sm"></span>
                Post-Digester Output & Composition
              </div>

              {/* 🔥 KEY METRICS (FIRST 3 FIELDS) */}
              <div className="metric-container">
                {effectiveBottomGlobal.slice(0, 3).map(field => (
                  <div key={field.name} className="metric-box">
                    <InputField
                      label={<WithAbbrTooltips text={field.label} />}
                      name={field.name}
                      type={field.type || "number"}
                      value={globalData[field.name] ?? ""}
                      onChange={handleGlobalChange}
                      placeholder={field.placeholder}
                    />
                  </div>
                ))}
              </div>

              {/* 🔹 GROUPS (RAW + CBG) */}
              {effectiveBottomGlobal.slice(3).map((group, idx) => {
                if (group.group && group.fields) {
                  return (
                    <div key={group.group || idx} className="group-card">
                      <div className="group-title">
                        <span className="w-1.5 h-1.5 bg-[var(--green-primary)] rounded-full"></span>
                        {group.group}
                      </div>

                      <div className="field-grid">
                        {group.fields.map(subF => (
                          <InputField
                            key={subF.name}
                            label={<WithAbbrTooltips text={subF.label} />}
                            name={subF.name}
                            type={subF.type || "number"}
                            value={globalData[subF.name] ?? ""}
                            onChange={handleGlobalChange}
                            placeholder={subF.placeholder}
                          />
                        ))}
                      </div>
                    </div>
                  );
                }
                return null;
              })}
            </div>
          )}

          <div className="flex justify-between items-center mb-0 mt-6 px-2">
            <h3 className="text-xl font-extrabold text-[var(--green-darkest)] tracking-tight flex items-center gap-3">
              <span className="w-1.5 h-6 bg-[var(--green-primary)] rounded-full"></span>
              {moduleKey === "cbg"
                ? (entry.digester || `Digester ${index + 1}`)
                : (moduleKey === "rrr" ? (entry.digester_label || `Entry ${index + 1}`) : `Entry ${index + 1}`)}
            </h3>
            {entries.length > 1 && !editId && (
              <button type="button" onClick={() => removeEntry(index)}
                className="bg-red-50 text-red-600 border border-red-100 px-4 py-1.5 rounded-xl text-xs font-bold hover:bg-red-100 transition-all duration-200">
                REMOVE ENTRY
              </button>
            )}
          </div>

          <div className="glass-card p-10 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[var(--green-primary)] to-transparent opacity-20"></div>
            <div className="form-grid">
              {entryFields.map((f, fIdx) => {
                if (f.fields && !f.section && !f.container && !f.row) {
                  const groupKey = f.group || f.label || `nested-${fIdx}`;
                  return (
                    <div key={groupKey} className="col-span-full bg-white/20 backdrop-blur-sm border border-white/30 rounded-2xl p-6 mb-4 shadow-sm border-l-4 border-l-[var(--color-primary)]">
                      ...
                      <div className="form-grid">
                        {f.fields.map(subF => (
                          <InputField
                            key={`${index}-${subF.name}`}
                            label={<WithAbbrTooltips text={subF.label} />}
                            name={subF.name}
                            type={subF.type || "number"}
                            value={entry[subF.name] ?? ""}
                            onChange={(e) => handleEntryChange(index, e)}
                            placeholder={subF.placeholder}
                            readOnly={subF.readOnly}
                            onKeyDown={handleKeyDown}
                            required={subF.required}
                          />
                        ))}
                      </div>
                    </div>
                  );
                }

                if (f.section && f.fields) {
                  const isSpec = f.section.includes("Spec");
                  const accentClass = isSpec ? "bg-[var(--color-primary)]" : "bg-[var(--color-accent-cyan)]";
                  return (
                    <div key={`section-${fIdx}`} className={`col-span-full ${f.className || sectionClass || ""} backdrop-blur-md border border-white/40 rounded-2xl p-8 mb-4 shadow-md`}>
                      <h4 className="text-[var(--color-text-primary)] font-bold mb-6 flex items-center gap-3">
                        <span className={`w-2.5 h-2.5 rounded-full ${accentClass}`}></span>
                        {f.section}
                      </h4>
                      <div className="form-grid">
                        {f.fields.map(subF => (
                          <InputField
                            key={`${index}-${subF.name}`}
                            label={<WithAbbrTooltips text={subF.label} />}
                            name={subF.name}
                            type={subF.type || "number"}
                            value={entry[subF.name] ?? ""}
                            onChange={(e) => handleEntryChange(index, e)}
                            placeholder={subF.placeholder}
                            readOnly={subF.readOnly}
                            onKeyDown={handleKeyDown}
                          />
                        ))}
                      </div>
                    </div>
                  );
                }

                if (f.container && f.fields) {
                  return (
                    <div key={`container-${fIdx}`} className={`col-span-full ${f.className || containerClass || ""} backdrop-blur-md border border-[var(--color-border)] rounded-2xl p-8 shadow-md mb-6 border-l-4 border-l-[var(--accent-amber)]`}>
                      <h4 className="text-[var(--color-text-primary)] font-bold mb-6 flex items-center gap-3 border-b border-[var(--color-border)] pb-4">
                        <span className="w-2 h-4 bg-[var(--accent-amber)] rounded-full"></span>
                        {f.title}
                      </h4>
                      <div className="form-grid" style={{ gridTemplateColumns: f.cols ? `repeat(${f.cols}, 1fr)` : undefined, gap: "16px" }}>
                        {f.fields.map(subF => (
                          <InputField
                            key={`${index}-${subF.name}`}
                            label={<WithAbbrTooltips text={subF.label} />}
                            name={subF.name}
                            type={subF.type || "number"}
                            value={entry[subF.name] ?? ""}
                            onChange={(e) => handleEntryChange(index, e)}
                            placeholder={subF.placeholder}
                            readOnly={subF.readOnly}
                            onKeyDown={handleKeyDown}
                          />
                        ))}
                      </div>
                    </div>
                  );
                }

                if (f.row && f.fields) {
                  return (
                    <div key={`row-${fIdx}`} className="col-span-full grid gap-4 grid-cols-1 md:grid-cols-2 mb-4">
                      {f.fields.map((subF, i) => {
                        if (subF.container && subF.fields) {
                          const rp = [
                            { bg: "rgba(52, 211, 153, 0.05)", border: "var(--accent-border)", leftBorder: "var(--accent)" },
                            { bg: "rgba(245, 158, 11, 0.05)", border: "rgba(245, 158, 11, 0.2)", leftBorder: "var(--accent-amber)" },
                          ][i % 2];
                          return (
                            <div key={`row-container-${i}`} style={{ padding: "20px", background: rp.bg, borderRadius: "20px", border: `1px solid ${rp.border}`, borderLeft: `4px solid ${rp.leftBorder}`, backdropFilter: "blur(8px)", boxShadow: "var(--shadow-soft)" }}>
                              <h4 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--color-text-primary)", paddingBottom: "12px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px", borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
                                <span style={{ width: "10px", height: "10px", background: rp.leftBorder, borderRadius: "3px" }}></span>
                                {subF.title}
                              </h4>
                              <div className="form-grid" style={{ gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                                {subF.fields.map(inner => (
                                  <InputField key={`${index}-${inner.name}`} label={<WithAbbrTooltips text={inner.label} />} name={inner.name} type={inner.type || "number"} value={entry[inner.name] || ""} onChange={(e) => handleEntryChange(index, e)} placeholder={inner.placeholder} readOnly={inner.readOnly} onKeyDown={handleKeyDown} />
                                ))}
                              </div>
                            </div>
                          );
                        }
                        return (
                          <InputField key={`${index}-${subF.name}`} label={<WithAbbrTooltips text={subF.label} />} name={subF.name} type={subF.type || "number"} value={entry[subF.name] ?? ""} onChange={(e) => handleEntryChange(index, e)} placeholder={subF.placeholder} readOnly={subF.readOnly} onKeyDown={handleKeyDown} />
                        );
                      })}
                    </div>
                  );
                }
                return (
                  <InputField key={`${index}-${f.name}`} label={<WithAbbrTooltips text={f.label} />} name={f.name} type={f.type || "number"} value={entry[f.name] ?? ""} onChange={(e) => handleEntryChange(index, e)} placeholder={f.placeholder} readOnly={f.readOnly} onKeyDown={handleKeyDown} />
                );
              })}
            </div>
          </div>
        </div>
      ))}

      {error && (
        <div style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.4)", borderLeft: "4px solid #ef4444", borderRadius: "10px", padding: "14px 18px", marginTop: "8px", display: "flex", alignItems: "flex-start", gap: "10px" }}>
          <span style={{ fontSize: "1.1rem", flexShrink: 0, marginTop: "1px" }}>⚠️</span>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontSize: "0.85rem", fontWeight: 700, color: "#fca5a5", marginBottom: error.includes("\n") ? "6px" : 0 }}>Submission Error</p>
            {error.split("\n").map((line, i) => <p key={i} style={{ margin: 0, fontSize: "0.88rem", color: "#fecaca", lineHeight: 1.6 }}>{line}</p>)}
          </div>
          <button type="button" onClick={() => setError("")} style={{ background: "none", border: "none", color: "#fca5a5", cursor: "pointer", fontSize: "1rem", padding: 0, flexShrink: 0 }} title="Dismiss">✕</button>
        </div>
      )}

      {success && (
        <div style={{ background: "rgba(52, 211, 153, 0.1)", border: "1px solid rgba(52, 211, 153, 0.4)", borderLeft: "4px solid #34d399", borderRadius: "10px", padding: "14px 18px", marginTop: "8px", display: "flex", alignItems: "center", gap: "10px", color: "#6ee7b7", fontSize: "0.9rem", fontWeight: 600 }}>
          <span>✅</span> {success}
        </div>
      )}

      <div style={{ display: "flex", gap: 15, marginTop: 40, flexWrap: "wrap", alignItems: "center" }}>
        <button className="button" type="submit" disabled={submitting} style={{
          background: 'var(--accent-dark)',
          color: 'white',
          padding: '16px 48px',
          fontSize: '1rem',
          borderRadius: '16px',
          boxShadow: 'var(--shadow-md)',
          fontWeight: 800,
          border: '1px solid rgba(255,255,255,0.1)',
          cursor: 'pointer',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}>
          {submitting ? "Submitting..." : (editId ? "Update Record" : "Submit Entry")}
        </button>

        {!editId && (
          <button
            type="button"
            className="button"
            style={{
              backgroundColor: "white",
              color: "var(--accent-dark)",
              border: "2px solid var(--accent-dark)",
              padding: '14px 28px',
              borderRadius: '16px',
              fontSize: '0.95rem',
              fontWeight: 700
            }}
            onClick={() => setEntries([...entries, initEntry(entries.length)])}
          >
            + Add Another Digester
          </button>
        )}
        {submittedDate && (
          <button type="button" className="button" style={{
            backgroundColor: "var(--accent)",
            color: "var(--accent-dark)",
            padding: '14px 28px',
            borderRadius: '16px',
            fontWeight: 800,
            boxShadow: 'var(--shadow-radium)'
          }} onClick={() => navigate(`/module/${moduleKey}/report/${submittedDate}`)}>
            📄 View Report
          </button>
        )}
      </div>
    </form>
  );
};
export default EntryForm;
