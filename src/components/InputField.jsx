const InputField = ({ label, name, value, onChange, type = "number", readOnly, onKeyDown, placeholder, required }) => {
  return (
    <div className="input-group">
      <label className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold text-[var(--green-primary)] uppercase tracking-widest opacity-80">
          {label} {required && <span className="text-red-500 ml-1">*</span>}
        </span>
      </label>
      <div className="relative group">
        {type === "textarea" ? (
          <textarea
            name={name}
            value={value ?? ""}
            onChange={onChange}
            readOnly={readOnly}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            required={required}
            rows={3}
            className={`
              w-full outline-none transition-all duration-200
              ${readOnly 
                ? "bg-[var(--green-mint)] cursor-not-allowed border-dashed text-[var(--color-text-muted)] opacity-70" 
                : "bg-[var(--green-mint)] focus:ring-4 focus:ring-[var(--green-primary)]/10 text-[var(--green-darkest)]"}
            `}
            style={{ 
              border: "1.5px solid var(--color-border)",
              borderRadius: "12px",
              padding: "11px 16px",
              fontSize: "14px",
              fontWeight: readOnly ? 600 : 500,
              resize: "vertical",
              minHeight: "100px"
            }}
          />
        ) : (
          <input
            type={type}
            name={name}
            value={value ?? ""}
            onChange={onChange}
            readOnly={readOnly}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            required={required}
            className={`
              w-full outline-none transition-all duration-200
              ${readOnly 
                ? "bg-[var(--green-mint)] cursor-not-allowed border-dashed text-[var(--color-text-muted)] opacity-70" 
                : "bg-[var(--green-mint)] focus:ring-4 focus:ring-[var(--green-primary)]/10 text-[var(--green-darkest)]"}
            `}
            style={{ 
              border: "1.5px solid var(--color-border)",
              borderRadius: "12px",
              padding: "11px 16px",
              fontSize: "14px",
              fontWeight: readOnly ? 600 : 500
            }}
          />
        )}
      </div>
    </div>
  );
};

export default InputField;
