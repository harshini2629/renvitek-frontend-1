import API from '../api/axios';

/**
 * Shared Styles for Official Reports
 */
const REPORT_STYLES = `
    body { font-family: Arial, sans-serif; padding: 0; margin: 0; color: #000; line-height: 1.2; background: #f3f4f6; }
    .report-wrapper { width: 794px; margin: 20px auto; background: #fff; padding: 20px; border: 1px solid #ddd; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
    .header-img { width: 100%; display: block; margin-bottom: 10px; }
    .title-section { text-align: center; margin: 10px 0; font-weight: bold; font-size: 14px; border-bottom: 2px solid #000; padding-bottom: 8px; text-transform: uppercase; }
    .intro-text { margin: 12px 0; font-size: 11.5px; border-bottom: 1px solid #ddd; padding-bottom: 8px; color: #333; }
    .section-hdr { background: #d9dee3; padding: 6px 10px; font-weight: bold; font-size: 13px; border-top: 1px solid #000; border-bottom: 1px solid #000; margin-top: 15px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { border: 1px solid #777; padding: 5px 8px; font-size: 11px; text-align: center; }
    th { background: #f2f2f2; font-weight: bold; }
    .label-cell { width: 60%; text-align: left; }
    .value-cell { width: 40%; text-align: right; font-weight: bold; }
    .phi-badge { text-align: center; font-weight: bold; padding: 4px; color: #fff; text-transform: uppercase; border: 1px solid #777; }
    .advice-box { padding: 10px; font-size: 11px; border: 1px solid #777; margin-top: 5px; min-height: 40px; }
    .footer { display: flex; justify-content: space-between; margin-top: 35px; font-size: 11px; }
    .sig-img { width: 100px; }
    .stamp-img { width: 80px; }
    .total-row { font-weight: bold; background: #eee; }
    @media print {
        body { background: #white; }
        .report-wrapper { margin: 0; box-shadow: none; border: none; width: 100%; }
    }
`;

const HEADER_IMG = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/headers/Header.png";
const SIG_IMG = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/signatures/signature.png";
const STAMP_IMG = "https://bleakokntceununukgzk.supabase.co/storage/v1/object/public/assets/stamps/stamp.png";

const getFooterHtml = () => `
    <div class="footer">
        <div>
            <b>Verified & Approved by</b><br/><br/>
            Dr. Srinivas Jukuiri<br/>
            MD & Chief Scientist
        </div>
        <div>
            <img src="${SIG_IMG}" class="sig-img"><br/>
            <img src="${STAMP_IMG}" class="stamp-img">
        </div>
    </div>
`;

/**
 * Data Fetchers
 */
export const getMonthlyRRRReportData = async (plantId, monthYear) => {
    try {
        const res = await API.get('/api/rrr');
        const allEntries = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        return allEntries.filter(e => e.entry_date.startsWith(monthYear) && String(e.plant_id) === String(plantId));
    } catch (err) { throw err; }
};

export const getMonthlyCBGReportData = async (plantId, monthYear) => {
    try {
        const res = await API.get('/api/cbg');
        const allEntries = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        return allEntries.filter(e => e.entry_date.startsWith(monthYear) && String(e.plant_id) === String(plantId));
    } catch (err) { throw err; }
};

export const getMonthlyCBGCriticalReportData = async (plantId, monthYear) => {
    try {
        const res = await API.get('/api/cbg-critical');
        const allEntries = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        return allEntries.filter(e => e.entry_date.startsWith(monthYear) && String(e.plant_id) === String(plantId));
    } catch (err) { throw err; }
};
export const getDailyRRRReportData = async (plantId, date) => {
    try {
        const res = await API.get(`/api/rrr?date=${date}&plant_id=${plantId}`);
        const dataArr = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        return dataArr.filter(e => e.entry_date === date && String(e.plant_id) === String(plantId));
    } catch (err) { throw err; }
};

export const getDailyCBGReportData = async (plantId, date) => {
    try {
        const res = await API.get(`/api/cbg?date=${date}&plant_id=${plantId}`);
        const dataArr = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        return dataArr.filter(e => e.entry_date === date && String(e.plant_id) === String(plantId));
    } catch (err) { throw err; }
};

export const getDailyCBGCriticalReportData = async (plantId, date) => {
    try {
        const res = await API.get(`/api/cbg-critical?date=${date}&plant_id=${plantId}`);
        const dataArr = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        return dataArr.filter(e => e.entry_date === date && String(e.plant_id) === String(plantId));
    } catch (err) { throw err; }
};

/**
 * Report Generators
 */

export const getDailyRRRReport = async (plantId, date, plantName = "RRR-Dig", clientName = "Mahesh") => {
    try {
        const res = await API.get(`/api/rrr?date=${date}&plant_id=${plantId}`);
        const dataArr = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        const filtered = dataArr.filter(e => e.entry_date === date && String(e.plant_id) === String(plantId));
        if (filtered.length === 0) return { isHtml: true, html: null, empty: true };
        
        const d = filtered[0];
        const tac = Number(d.titration_i_v1 || 0) * 250;
        const fos = ((Number(d.titration_i_v2 || 0) - Number(d.titration_i_v1 || 0)) * 1.66 - 0.15) * 500;
        const fosTac = tac > 0 ? (fos / tac).toFixed(2) : "—";
        const dateFmt = new Date(date + "T00:00:00").toLocaleDateString("en-GB", { day: '2-digit', month: 'long', year: 'numeric' });

        const html = `<!DOCTYPE html><html><head><style>${REPORT_STYLES}</style></head><body>
            <div class="report-wrapper">
                <img src="${HEADER_IMG}" class="header-img">
                <div class="title-section">DAILY RRR-DIG PERFORMANCE REPORT – BIOGAS PLANT AT ${plantName}<br/>DATE: ${dateFmt}</div>
                <div class="intro-text">Please find the Daily RRR-Dig performance report representing digester health, Biogas production, and RBHM expert advice notes for ${dateFmt}.</div>
                <div class="section-hdr">1. Biogas Plant General Information</div>
                <table>
                    <tr><td class="label-cell">Client Name / Location</td><td class="value-cell">${clientName} / —</td></tr>
                    <tr><td class="label-cell">Capacity (TPD) / Biogas Capacity (m³/day)</td><td class="value-cell">— / —</td></tr>
                    <tr><td class="label-cell">Digester type / Technology used</td><td class="value-cell">CSTR / RBHM T</td></tr>
                </table>
                <div class="section-hdr">2. Operational & Digester Health Data</div>
                <table>
                    <thead><tr><th>Parameter / Units</th><th>Value</th></tr></thead>
                    <tbody>
                        <tr><td class="label-cell">Total feedstock added to PTT (Kgs)</td><td class="value-cell">${d.fs_added_to_ptt_kg_d || "—"}</td></tr>
                        <tr><td class="label-cell">pH of Digester Slurry (DS)</td><td class="value-cell">${d.ph_of_ds || "—"}</td></tr>
                        <tr><td class="label-cell">TVFA (mg/L)</td><td class="value-cell">${d.tvfa_mg_l || "—"}</td></tr>
                        <tr><td class="label-cell">TAC (mg/l as CaCO₃)</td><td class="value-cell">${tac}</td></tr>
                        <tr><td class="label-cell">FOS:TAC Ratio</td><td class="value-cell">${fosTac}</td></tr>
                    </tbody>
                </table>
                <div class="section-hdr">3. Plant Performance Indicators</div>
                <table>
                    <tr><td class="label-cell">Total biogas produced (m³)</td><td class="value-cell">${d.net_gas_produced_m3_d || "—"}</td></tr>
                    <tr><td class="label-cell">Plant Health Index (PHI)</td><td class="value-cell"><div class="phi-badge" style="background: ${d.phi_color || '#9e9e9e'}">${(d.phi_label || 'Unknown')}</div></td></tr>
                </table>
                <div class="section-hdr">4. RBHM Expert Advisory Notes</div>
                <div class="advice-box"><b>Status:</b> ${d.phi_label || "No data"}<br/><b>Expert Recommendation:</b> ${d.remarks || "Continue standard operations."}</div>
                ${getFooterHtml()}
            </div></body></html>`;
        return { isHtml: true, html };
    } catch (err) { throw err; }
};

export const getMonthlyRRRReport = async (plantId, monthYear, plantName = "RRR-Dig", clientName = "Mahesh") => {
    try {
        const data = await getMonthlyRRRReportData(plantId, monthYear);
        if (!data || data.length === 0) return { isHtml: true, html: null, empty: true };
        const sorted = data.sort((a,b) => a.entry_date.localeCompare(b.entry_date));
        const [year, month] = monthYear.split('-');
        const monthName = new Date(year, month - 1).toLocaleString("en-GB", { month: "long" });

        const html = `<!DOCTYPE html><html><head><style>${REPORT_STYLES}</style></head><body>
            <div class="report-wrapper">
                <img src="${HEADER_IMG}" class="header-img">
                <div class="title-section">MONTHLY RRR PERFORMANCE REPORT – BIOGAS PLANT AT ${plantName}<br/>MONTH: ${monthName} ${year}</div>
                <div class="section-hdr">Operational Performance Aggregation</div>
                <table>
                    <thead><tr><th>Date</th><th>Feedstock (kg)</th><th>Gas (m³)</th><th>pH</th><th>FOS:TAC</th></tr></thead>
                    <tbody>
                        ${sorted.map(d => {
                            const tac = Number(d.titration_i_v1 || 0) * 250;
                            const fos = ((Number(d.titration_i_v2 || 0) - Number(d.titration_i_v1 || 0)) * 1.66 - 0.15) * 500;
                            return `<tr>
                                <td>${new Date(d.entry_date + "T00:00:00").toLocaleDateString("en-GB", { day: '2-digit', month: 'short' })}</td>
                                <td>${Math.round(d.fs_added_to_ptt_kg_d || 0).toLocaleString()}</td>
                                <td>${Math.round(d.net_gas_produced_m3_d || 0).toLocaleString()}</td>
                                <td>${d.ph_of_ds || "—"}</td>
                                <td>${tac > 0 ? (fos / tac).toFixed(2) : "—"}</td>
                            </tr>`;
                        }).join('')}
                    </tbody>
                </table>
                ${getFooterHtml()}
            </div></body></html>`;
        return { isHtml: true, html };
    } catch (err) { throw err; }
};

export const getDailyCBGReport = async (plantId, date, plantName = "CBG-Plant", clientName = "Mahesh") => {
    try {
        const res = await API.get(`/api/cbg?date=${date}&plant_id=${plantId}`);
        const dataArr = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        const filtered = dataArr.filter(e => e.entry_date === date && String(e.plant_id) === String(plantId));
        if (filtered.length === 0) return { isHtml: true, html: null, empty: true };
        const d = filtered[0];
        const fs = d.digesters?.reduce((s, dig) => s + Number(dig.fs_added_to_ptt || 0), 0) || 0;
        const gas = d.digesters?.reduce((s, dig) => s + Number(dig.net_gas_produced || 0), 0) || 0;
        const dateFmt = new Date(date + "T00:00:00").toLocaleDateString("en-GB", { day: '2-digit', month: 'long', year: 'numeric' });

        const html = `<!DOCTYPE html><html><head><style>${REPORT_STYLES}</style></head><body>
            <div class="report-wrapper">
                <img src="${HEADER_IMG}" class="header-img">
                <div class="title-section">DAILY CBG PRODUCTION REPORT – BIOGAS PLANT AT ${plantName}<br/>DATE: ${dateFmt}</div>
                <div class="section-hdr">1. Plant Operational Data</div>
                <table>
                    <tr><td class="label-cell">Total feedstock added (Kgs)</td><td class="value-cell">${fs.toLocaleString()}</td></tr>
                    <tr><td class="label-cell">Total Biogas Produced (scm)</td><td class="value-cell">${gas.toLocaleString()}</td></tr>
                    <tr><td class="label-cell">CBG Production (Kgs)</td><td class="value-cell">${d.cbg_production || "—"}</td></tr>
                    <tr><td class="label-cell">Power Consumption (KWh)</td><td class="value-cell">${d.power_consumption || d.eb_reading || "—"}</td></tr>
                </table>
                ${getFooterHtml()}
            </div></body></html>`;
        return { isHtml: true, html };
    } catch (err) { throw err; }
};

export const getMonthlyCBGReport = async (plantId, monthYear, plantName = "CBG-Plant", clientName = "Mahesh") => {
    try {
        const data = await getMonthlyCBGReportData(plantId, monthYear);
        if (!data || data.length === 0) return { isHtml: true, html: null, empty: true };
        const sorted = data.sort((a,b) => a.entry_date.localeCompare(b.entry_date));
        const [year, month] = monthYear.split('-');
        const monthName = new Date(year, month - 1).toLocaleString("en-GB", { month: "long" });

        const html = `<!DOCTYPE html><html><head><style>${REPORT_STYLES}</style></head><body>
            <div class="report-wrapper">
                <img src="${HEADER_IMG}" class="header-img">
                <div class="title-section">MONTHLY CBG PERFORMANCE REPORT – BIOGAS PLANT AT ${plantName}<br/>MONTH: ${monthName} ${year}</div>
                <div class="section-hdr">Operational Performance Aggregation</div>
                <table>
                    <thead><tr><th>Date</th><th>Feedstock (kg)</th><th>Gas (scm)</th><th>CBG (kg)</th><th>Power (kwh)</th></tr></thead>
                    <tbody>
                        ${sorted.map(d => {
                            const fs = d.digesters?.reduce((s, dig) => s + Number(dig.fs_added_to_ptt || 0), 0) || 0;
                            const gas = d.digesters?.reduce((s, dig) => s + Number(dig.net_gas_produced || 0), 0) || 0;
                            return `<tr>
                                <td>${new Date(d.entry_date + "T00:00:00").toLocaleDateString("en-GB", { day: '2-digit', month: 'short' })}</td>
                                <td>${Math.round(fs).toLocaleString()}</td>
                                <td>${Math.round(gas).toLocaleString()}</td>
                                <td>${d.cbg_production || 0}</td>
                                <td>${d.power_consumption || d.eb_reading || 0}</td>
                            </tr>`;
                        }).join('')}
                    </tbody>
                </table>
                ${getFooterHtml()}
            </div></body></html>`;
        return { isHtml: true, html };
    } catch (err) { throw err; }
};
