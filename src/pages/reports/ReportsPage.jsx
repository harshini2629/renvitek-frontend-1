import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Download, Calendar, Search, AlertCircle } from 'lucide-react';
import './ReportsPage.css';

// Re-using generation logic concepts from existing pages
import { 
  getMonthlyRRRReport, 
  getDailyRRRReport,
  getMonthlyCBGReport,
  getDailyCBGReport 
} from '../../services/reportService';

const ReportsPage = () => {
  const { user } = useAuth();
  const [reportType, setReportType] = useState('rrr'); // 'rrr' or 'cbg'
  const [frequency, setFrequency] = useState('monthly'); // 'daily' or 'monthly'
  const [selectedDate, setSelectedDate] = useState(new Date());
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reportHtml, setReportHtml] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const iframeRef = useRef(null);

  const fetchReport = async () => {
    if (!user?.plant?.id) return;
    
    setLoading(true);
    setError(null);
    setReportHtml(null);

    try {
      let result;
      const plantId = user.plant.id;
      const pName = user.plant.name || user.plant.ad_name || (reportType === 'rrr' ? 'RRR-Dig' : 'CBG-Plant');
      const cName = user.plant.client_name || 'Mahesh';
      
      if (frequency === 'daily') {
        const year = selectedDate.getFullYear();
        const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
        const day = String(selectedDate.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;
        
        if (reportType === 'rrr') {
          result = await getDailyRRRReport(plantId, dateStr, pName, cName);
        } else {
          result = await getDailyCBGReport(plantId, dateStr, pName, cName);
        }
      } else {
        const year = selectedDate.getFullYear();
        const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
        const monthYear = `${year}-${month}`;
        
        if (reportType === 'rrr') {
          result = await getMonthlyRRRReport(plantId, monthYear, pName, cName);
        } else {
          result = await getMonthlyCBGReport(plantId, monthYear, pName, cName);
        }
      }

      if (result && result.isHtml) {
        if (result.empty) {
          setError("No data entry was found for this particular day or month selection.");
        } else {
          setReportHtml(result.html);
        }
      } else {
          setError("Data was not submitted for this period. Please check the date or month selection.");
      }
    } catch (err) {
      console.error("Report fetch error:", err);
      setError("An error occurred while fetching the report. Ensure you have a stable network connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType, frequency, selectedDate, user]);

  const handleDownloadReport = async () => {
    if (!iframeRef.current || !iframeRef.current.contentWindow) return;
    
    try {
      setDownloading(true);
      const win = iframeRef.current.contentWindow;
      // Many of our reports produce Chart.js or large tables.
      // Easiest is to trigger the print or use html2pdf logic if available inside the iframe helper.
      win.focus();
      win.print();
    } catch (err) {
      console.error("Download error:", err);
    } finally {
      setDownloading(false);
    }
  };

  const tabs = [
    { id: 'daily-rrr', label: 'Daily RRR', type: 'rrr', freq: 'daily' },
    { id: 'monthly-rrr', label: 'Monthly RRR', type: 'rrr', freq: 'monthly' },
    { id: 'daily-cbg', label: 'Daily CBG', type: 'cbg', freq: 'daily' },
    { id: 'monthly-cbg', label: 'Monthly CBG', type: 'cbg', freq: 'monthly' },
  ];

  const activeTabId = `${frequency}-${reportType}`;

  return (
    <div className="reports-page">
      <div className="reports-header">
        <div className="reports-title-area">
          <h1 className="reports-main-title">Reports</h1>
          <p className="reports-subtitle">View calculated values and analysis from report APIs</p>
        </div>

        <div className="reports-top-controls">
          <div className="reports-date-picker-wrapper">
             <Calendar className="date-icon" size={18} />
             <DatePicker
               selected={selectedDate}
               onChange={(date) => setSelectedDate(date)}
               dateFormat={frequency === 'daily' ? "dd-MM-yyyy" : "MMMM yyyy"}
               showMonthYearPicker={frequency === 'monthly'}
               className="reports-date-picker"
             />
          </div>
          <button 
            className="reports-download-btn"
            onClick={handleDownloadReport}
            disabled={loading || !!error || !reportHtml}
          >
            <Download size={18} />
            <span>{downloading ? 'Preparing...' : 'Download Report'}</span>
          </button>
        </div>
      </div>

      <div className="reports-tab-container">
        <div className="reports-tab-list">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`reports-tab-btn ${activeTabId === tab.id ? 'active' : ''}`}
              onClick={() => {
                setReportType(tab.type);
                setFrequency(tab.freq);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="reports-content">
        {loading && (
          <div className="reports-status-overlay">
            <div className="reports-spinner" />
            <p>Gathering report data...</p>
          </div>
        )}

        {error && !loading && (
          <div className="reports-error-card">
            <AlertCircle size={32} className="text-amber-500" />
            <p>{error}</p>
          </div>
        )}

        {reportHtml && !loading && !error && (
          <div className="reports-viewer">
            <iframe
              ref={iframeRef}
              srcDoc={reportHtml}
              title="Report Content"
              className="reports-iframe"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
