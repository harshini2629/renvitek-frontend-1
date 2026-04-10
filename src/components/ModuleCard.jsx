import { useNavigate } from "react-router-dom";

const ModuleCard = ({ module, theme = "blue" }) => {
  const navigate = useNavigate();

  // Map theme to CSS variables
  const themeStyles = {
    background: `var(--dash-${theme}-bg)`,
    border: `1px solid var(--dash-${theme}-border)`,
    accent: `var(--dash-${theme}-accent)`,
  };

  return (
    <div
      className="glass-panel"
      onClick={() => navigate(`/module/${module.key}`)}
      style={{
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        cursor: 'pointer',
        height: '100%',
        minHeight: '220px',
        backgroundColor: themeStyles.background,
        border: themeStyles.border,
        boxShadow: 'var(--shadow-soft)',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ 
          width: '56px', 
          height: '56px', 
          background: 'white', 
          borderRadius: '16px', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          color: themeStyles.accent,
          boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
          border: `1px solid ${themeStyles.border}`
        }}>
          {/* Default icon if none provided in module object */}
          <svg style={{ width: '32px', height: '32px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        </div>
        <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#000000', letterSpacing: '-0.02em' }}>
          {module.title}
        </h2>
      </div>

      {module.description && (
        <p style={{ 
          fontSize: "0.95rem", 
          color: "#000000", 
          margin: 0,
          lineHeight: "1.6",
          flex: 1,
          fontWeight: 500,
          opacity: 0.8
        }}>
          {module.description}
        </p>
      )}

      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '8px', 
        color: themeStyles.accent, 
        fontSize: '0.95rem', 
        fontWeight: 800,
        marginTop: '12px'
      }}>
        Open Module
        <svg style={{ width: '20px', height: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
        </svg>
      </div>
    </div>
  );
};

export default ModuleCard;
