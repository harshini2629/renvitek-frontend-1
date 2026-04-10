import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { AbbreviationsProvider } from "./context/AbbreviationsContext";
import "./index.css";
import "./styles.css";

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
