import React, { useState } from "react";
import { useAbbreviations } from "../context/AbbreviationsContext";

export const TooltipSpan = ({ abbr, meaning }) => {
  const [isHovered, setIsHovered] = useState(false);
  return (
    <span 
      style={{ 
        position: "relative", 
        display: "inline-block", 
        cursor: "help", 
        borderBottom: "2px solid #10b981",
        color: "#10b981",
        fontWeight: "700",
        padding: "0 2px"
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {abbr}
      {isHovered && (
        <span style={{
          position: "absolute",
          bottom: "100%",
          left: "50%",
          transform: "translateX(-50%)",
          marginBottom: "10px",
          padding: "8px 14px",
          backgroundColor: "#ffffff",
          color: "#1e293b",
          border: "1px solid #10b981",
          fontSize: "13px",
          fontWeight: "600",
          borderRadius: "8px",
          whiteSpace: "nowrap",
          zIndex: 1000,
          pointerEvents: "none",
          boxShadow: "0 10px 25px rgba(0, 0, 0, 0.2)"
        }}>
          <span style={{ color: "#10b981", marginRight: "4px" }}>{abbr}:</span> {meaning}
        </span>
      )}
    </span>
  );
}

const WithAbbrTooltips = ({ text }) => {
  const { abbreviations } = useAbbreviations();
  
  if (!text || typeof text !== "string" || !Array.isArray(abbreviations) || abbreviations.length === 0) {
    return <>{text}</>;
  }

  const sortedAbbrs = [...abbreviations].sort((a, b) => b.abbreviation.length - a.abbreviation.length);
  const escapedTerms = sortedAbbrs.map(a => a.abbreviation.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'));
  
  // Custom regex to find exact matches bounded by typical separators like spaces or slashes
  const patternStr = `(?<=^|\\b|\\/|\\s|-)(${escapedTerms.join('|')})(?=$|\\b|\\/|\\s|-)`;
  let pattern;
  try {
    pattern = new RegExp(patternStr, "g");
  } catch (e) {
    // Safari fallback if lookbehind is not supported
    pattern = new RegExp(`\\b(${escapedTerms.join('|')})\\b`, "g");
  }

  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }
    const matchedAbbr = match[0];
    const found = sortedAbbrs.find(a => a.abbreviation === matchedAbbr);
    parts.push(
      <TooltipSpan key={`${lastIndex}-${match.index}`} abbr={matchedAbbr} meaning={found ? found.meaning : matchedAbbr} />
    );
    lastIndex = Math.max(pattern.lastIndex, match.index + matchedAbbr.length);
    
    if (match.index === pattern.lastIndex) {
      pattern.lastIndex++;
    }
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return <>{parts.length > 0 ? parts : text}</>;
};

export default WithAbbrTooltips;
