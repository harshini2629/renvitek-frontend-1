import React, { createContext, useContext, useState, useEffect } from "react";
import API from "../api/axios";
import { useAuth } from "./AuthContext";

const AbbreviationsContext = createContext();

export const AbbreviationsProvider = ({ children }) => {
  const [abbreviations, setAbbreviations] = useState([]);
  const { user } = useAuth(); // fetch only if user is logged in

  useEffect(() => {
    if (user) {
      API.get("/api/abbreviations")
        .then((res) => {
          const actualData = Array.isArray(res.data) ? res.data : (res.data?.data || []);
          if (Array.isArray(actualData) && actualData.length > 0) {
            const sortedData = [...actualData].sort((a, b) => Number(a.id) - Number(b.id));
            setAbbreviations(sortedData);
          } else {
            console.error("Invalid or empty data received:", res.data);
            setAbbreviations([]);
          }
        })
        .catch((err) => {
          console.error("Failed to load abbreviations:", err);
          setAbbreviations([]);
        });
    }
  }, [user]);

  return (
    <AbbreviationsContext.Provider value={{ abbreviations }}>
      {children}
    </AbbreviationsContext.Provider>
  );
};

export const useAbbreviations = () => useContext(AbbreviationsContext);
