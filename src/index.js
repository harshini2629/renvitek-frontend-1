import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { AbbreviationsProvider } from "./context/AbbreviationsContext";
import "./index.css";
import "./styles.css";

// 🔇 GLOBAL ERROR SUPPRESSION (Permanently fix ResizeObserver noise)
// This catches the 'ResizeObserver loop completed with undelivered notifications' warning
// and prevents the React error overlay from popping up.
window.addEventListener('error', (e) => {
  const msg = e.message || "";
  if (msg.includes('ResizeObserver') || msg.includes('loop limit exceeded')) {
    e.stopImmediatePropagation();
    e.preventDefault();
  }
});
window.addEventListener('unhandledrejection', (e) => {
  const msg = (e.reason && e.reason.message) || "";
  if (msg.includes('ResizeObserver') || msg.includes('loop limit exceeded')) {
    e.stopImmediatePropagation();
    e.preventDefault();
  }
});

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <AuthProvider>
      <ThemeProvider>
        <AbbreviationsProvider>
          <App />
        </AbbreviationsProvider>
      </ThemeProvider>
    </AuthProvider>
  </React.StrictMode>,
);
