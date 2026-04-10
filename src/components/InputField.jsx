const InputField = ({ label, name, value, onChange, type = "number", readOnly, onKeyDown, placeholder }) => {
  return (
    <div className="input-group">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label>{label}</label>
      </div>
      <div style={{ position: "relative" }}>
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          readOnly={readOnly}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          required
          style={{ 
            width: '100%',
            backgroundColor: readOnly ? "var(--color-bg-app)" : "#ffffff",
            cursor: readOnly ? "not-allowed" : "text",
            border: readOnly ? "1px dashed var(--color-border)" : "1px solid var(--color-border)",
            color: readOnly ? "var(--color-text-secondary)" : "var(--color-text-primary)",
            fontWeight: readOnly ? 600 : 400
          }}
        />
      </div>
    </div>
  );
};

export default InputField;
