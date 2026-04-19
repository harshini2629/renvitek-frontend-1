import React, { createContext, useCallback, useContext, useState } from "react";
import API from "../api/axios";

const AbbreviationsContext = createContext();

export const AbbreviationsProvider = ({ children }) => {
  const [abbreviations, setAbbreviations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  const loadAbbreviations = useCallback(async () => {
    if (loading || loaded) return;

    setLoading(true);
    setError("");

    try {
      const res = await API.get("/api/abbreviations");
      const actualData = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      const sortedData = Array.isArray(actualData)
        ? [...actualData].sort((a, b) => Number(a.id) - Number(b.id))
        : [];

      setAbbreviations(sortedData);
      setLoaded(true);
    } catch (err) {
      setAbbreviations([]);
      setError("Abbreviations are temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }, [loaded, loading]);

  return (
    <AbbreviationsContext.Provider
      value={{ abbreviations, loadAbbreviations, loading, loaded, error }}
    >
      {children}
    </AbbreviationsContext.Provider>
  );
};

export const useAbbreviations = () => useContext(AbbreviationsContext);
