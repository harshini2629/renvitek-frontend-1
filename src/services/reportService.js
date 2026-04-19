/**
 * reportService.js
 * 
 * FINAL VERSION: Centralized report service that forces 'format: html' 
 * to ensure the professional industrial layout (with charts) is always returned.
 */
import API from "../api/axios";

// ─── Helpers ───────────────────────────────────────────────────────────────

const toIsoDate = (dateIn) => {
  if (!dateIn) return null;
  
  // 1. If Date object, use local methods (assuming it came from a UI picker)
  if (dateIn instanceof Date) {
    const year = dateIn.getFullYear();
    const month = String(dateIn.getMonth() + 1).padStart(2, '0');
    const day = String(dateIn.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // 2. If already ISO string YYYY-MM-DD
  if (typeof dateIn === 'string' && /^\d{4}-\d{1,2}-\d{1,2}/.test(dateIn)) {
    const [y, m, d] = dateIn.split('T')[0].split('-');
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // 3. Handle DD-MM-YYYY strings
  if (typeof dateIn === 'string' && dateIn.includes('-')) {
    const parts = dateIn.split('-');
    if (parts[0].length === 2) {
      return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
  }

  // 4. Fallback: Parse and use UTC to avoid shift
  const d = new Date(dateIn);
  if (isNaN(d.getTime())) return dateIn;
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};

const toIsoMonth = (monthIn) => {
  if (!monthIn) return null;

  // 1. Date object (local picker)
  if (monthIn instanceof Date) {
    return `${monthIn.getFullYear()}-${String(monthIn.getMonth() + 1).padStart(2, '0')}`;
  }

  // 2. Already YYYY-MM or YYYY-M string
  if (typeof monthIn === 'string' && /^\d{4}-\d{1,2}/.test(monthIn)) {
    const [y, m] = monthIn.split('-');
    return `${y}-${m.padStart(2, '0')}`;
  }

  // 3. Fallback: UTC methods
  const d = new Date(monthIn);
  if (isNaN(d.getTime())) return monthIn;
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

// ─── Numeric Data Fetchers for Dashboard (Local Express) ──────────────────────

export const getDailyRRRReportData = async (plantId, dateIn) => {
  try {
    const dateStr = toIsoDate(dateIn);
    const response = await API.get("/api/rrr", { params: { plant_id: plantId, date: dateStr } });
    return Array.isArray(response.data) ? response.data : (response.data?.data || []);
  } catch (error) {
    console.error("Error fetching RRR data for dashboard:", error);
    throw error;
  }
};

export const getDailyCBGReportData = async (plantId, dateIn) => {
  try {
    const dateStr = toIsoDate(dateIn);
    const response = await API.get("/api/cbg", { params: { plant_id: plantId, date: dateStr } });
    return Array.isArray(response.data) ? response.data : (response.data?.data || []);
  } catch (error) {
    console.error("Error fetching CBG data for dashboard:", error);
    throw error;
  }
};

export const getDailyCBGCriticalReportData = async (plantId, dateIn) => {
  try {
    const dateStr = toIsoDate(dateIn);
    const response = await API.get("/api/cbg-critical", { params: { plant_id: plantId, date: dateStr } });
    return Array.isArray(response.data) ? response.data : (response.data?.data || []);
  } catch (error) {
    console.error("Error fetching CBG Critical data for dashboard:", error);
    throw error;
  }
};

// ─── HTML Report Fetchers (Supabase Edge Functions) ──────────────────────────

const fetchSupabaseReport = async (url, params) => {
  try {
    // Proxy through backend to eliminate console noise and handle 404s gracefully
    const response = await API.post("/api/admin/report-preview", { 
      ...params, 
      format: 'html' 
    });

    return { html: response.data || "" };
  } catch (error) {
    console.error("Report Proxy Error:", error);
    return { 
      html: `
        <div style="font-family:sans-serif; padding:40px; text-align:center; color:#666; background:#fafafa; border:1px solid #eee; border-radius:12px;">
          <div style="font-size:48px; margin-bottom:16px;">⚠️</div>
          <h3 style="color:#333;">Connection Issue</h3>
          <p style="font-size:14px;">Failed to communicate with the report generator. This maybe due to temporary network issues or the server being offline.</p>
        </div>`
    };
  }
};

export const getDailyRRRReport = async (plantId, dateIn, plantName, clientName) => {
  const url = "https://bleakokntceununukgzk.supabase.co/functions/v1/super-task";
  return fetchSupabaseReport(url, { 
    plant_id: parseInt(plantId), 
    date: toIsoDate(dateIn),
    plant_name: plantName,
    client_name: clientName,
    type: 'rrr_daily'
  });
};

export const getMonthlyRRRReport = async (plantId, monthIn, plantName, clientName) => {
  const url = "https://bleakokntceununukgzk.supabase.co/functions/v1/monthly-report";
  const monthStr = toIsoMonth(monthIn);
  const [y, m] = monthStr.split('-');
  
  return fetchSupabaseReport(url, { 
    plant_id: parseInt(plantId), 
    month: monthStr,
    year: parseInt(y),
    month_index: parseInt(m),
    date: toIsoDate(new Date()), // Populates the 'Report Date' in header
    plant_name: plantName,
    client_name: clientName,
    type: 'rrr_monthly'
  });
};

export const getDailyCBGReport = async (plantId, dateIn, plantName, clientName) => {
  const url = "https://bleakokntceununukgzk.supabase.co/functions/v1/daily-cbg-report";
  return fetchSupabaseReport(url, { 
    plant_id: parseInt(plantId), 
    date: toIsoDate(dateIn),
    plant_name: plantName,
    client_name: clientName,
    type: 'cbg_daily'
  });
};

export const getMonthlyCBGReport = async (plantId, monthIn, plantName, clientName) => {
  const url = "https://bleakokntceununukgzk.supabase.co/functions/v1/monthly-cbg-report";
  const monthStr = toIsoMonth(monthIn);
  const [y, m] = monthStr.split('-');

  return fetchSupabaseReport(url, { 
    plant_id: parseInt(plantId), 
    month: monthStr,
    year: parseInt(y),
    month_index: parseInt(m),
    date: toIsoDate(new Date()), // Populates the 'Report Date' in header
    plant_name: plantName,
    client_name: clientName,
    type: 'cbg_monthly'
  });
};

export const getDailyCBGCriticalReport = async (plantId, dateIn, plantName, clientName) => {
  const url = "https://bleakokntceununukgzk.supabase.co/functions/v1/cbg-critical-report-";
  return fetchSupabaseReport(url, { 
    plant_id: parseInt(plantId), 
    date: toIsoDate(dateIn), 
    entry_date: toIsoDate(dateIn),
    plant_name: plantName,
    client_name: clientName,
    type: 'cbg_critical'
  });
};
