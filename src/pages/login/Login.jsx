import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useNavigate } from "react-router-dom";
import logo from "../../renvitek-logo.png";
import "./Login.css";

const Login = () => {
  const [clientName, setClientName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const { login } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const res = await login(clientName.trim(), pin.trim());
      if (res.success) navigate("/");
      else setError(res.message);
    } catch {
      setError("Login failed");
    }
  };

  return (
    <div className={`login-page-wrapper ${theme}`}>
      <div className="animated-container">

        {/* LEFT (WELCOME) */}
        <div className="welcome-section login-welcome-pane">
          <img src={logo} alt="Renvitek Logo" className="login-logo" />
          <div className="content-box login-hero-text">
            <h1>Biogas-CBG <span>Intelligence</span></h1>
            <p>Real-time analytics and decentralized monitoring for modern enterprise biogas operations.</p>
          </div>
        </div>

        {/* RIGHT (LOGIN) */}
        <div className="form-section">
          <div className="form-content">
            <h2>Welcome back</h2>
            <p className="subtitle">Login using your Name and PIN</p>

            <form onSubmit={handleSubmit}>
              <div className="input-box">
                <input
                  type="text"
                  required
                  placeholder="Enter your name (e.g. Mahesh)"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  autoComplete="off"
                />
                <label>User Name</label>
              </div>

              <div className="input-box">
                <input
                  type="password"
                  required
                  placeholder="Enter your PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  autoComplete="current-password"
                />
                <label>PIN</label>
              </div>

              {error && <div className="modern-error">{error}</div>}

              <button className="btn" type="submit">
                Login
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;
