import { BrowserRouter, Routes, Route } from "react-router-dom";
import { DateProvider } from "./context/DateContext";

import Dashboard from "./pages/dashboard/Dashboard";
import Login from "./pages/login/Login";

import RRRFormPage from "./pages/rrr/rrr-f-h/RRRFormPage";
import RRRHistoryPage from "./pages/rrr/rrr-f-h/RRRHistoryPage";
import RRRReportPage from "./pages/rrr/rrr-report/RRRReportPage";
import RRRMonthlyReportPage from "./pages/rrr/rrr-report/RRRMonthlyReportPage";

import CBGFormPage from "./pages/cbg/cbg-f-h/CBGFormPage";
import CBGHistoryPage from "./pages/cbg/cbg-f-h/CBGHistoryPage";
import CBGReportPage from "./pages/cbg/cbg-report/CBGReportPage";
import CBGMonthlyReportPage from "./pages/cbg/cbg-report/CBGMonthlyReportPage";
import CBGCriticalFormPage from "./pages/cbg-critical/cbg-critical-f-h/CBGCriticalFormPage";
import CBGCriticalHistoryPage from "./pages/cbg-critical/cbg-critical-f-h/CBGCriticalHistoryPage";
import CBGCriticalReportPage from "./pages/cbg-critical/cbg-critical-report/CBGCriticalReportPage";


import ProtectedRoute from "./components/ProtectedRoute";
import ChangePinPage from "./pages/chnagepin/ChangePinPage";
import AbbreviationsPage from "./pages/abbrevations/AbbreviationsPage";
import Visuals from "./pages/visuals/Visuals";
import HistoryHub from "./pages/history/HistoryHub";
import ReportsPage from "./pages/reports/ReportsPage";
import FeedPreparationFormPage from "./pages/feed-preparation/FeedPreparationFormPage";
import FeedPreparationHistoryPage from "./pages/feed-preparation/FeedPreparationHistoryPage";


function App() {
  return (
    <BrowserRouter>
      <DateProvider>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />

          {/* Protected */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* CHANGE PIN */}
          <Route
            path="/change-pin"
            element={
              <ProtectedRoute>
                <ChangePinPage />
              </ProtectedRoute>
            }
          />

          {/* ABBREVIATIONS */}
          <Route
            path="/abbreviations"
            element={
              <ProtectedRoute>
                <AbbreviationsPage />
              </ProtectedRoute>
            }
          />

          {/* VISUALS */}
          <Route
            path="/visuals"
            element={
              <ProtectedRoute>
                <Visuals />
              </ProtectedRoute>
            }
          />

          {/* HISTORY HUB */}
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <HistoryHub />
              </ProtectedRoute>
            }
          />

          {/* UNIFIED REPORTS PAGE */}
          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <ReportsPage />
              </ProtectedRoute>
            }
          />

          {/* FEED PREPARATION ROUTES */}
          <Route
            path="/feed-prep"
            element={
              <ProtectedRoute>
                <FeedPreparationFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/feed-prep/history"
            element={
              <ProtectedRoute>
                <FeedPreparationHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/feed-prep/edit/:id"
            element={
              <ProtectedRoute>
                <FeedPreparationFormPage />
              </ProtectedRoute>
            }
          />

          {/* RRR ENTRY PAGE */}
          <Route
            path="/module/rrr"
            element={
              <ProtectedRoute>
                <RRRFormPage />
              </ProtectedRoute>
            }
          />

          {/* RRR HISTORY PAGE */}
          <Route
            path="/module/rrr/history"
            element={
              <ProtectedRoute>
                <RRRHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/module/rrr/edit/:id"
            element={
              <ProtectedRoute>
                <RRRFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/module/rrr/report/:date"
            element={
              <ProtectedRoute>
                <RRRReportPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/module/rrr/monthly-report/:year/:month"
            element={
              <ProtectedRoute>
                <RRRMonthlyReportPage />
              </ProtectedRoute>
            }
          />

          {/* CBG MODULE ROUTES */}
          <Route
            path="/module/cbg"
            element={
              <ProtectedRoute>
                <CBGFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/module/cbg/history"
            element={
              <ProtectedRoute>
                <CBGHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/module/cbg/edit/:id"
            element={
              <ProtectedRoute>
                <CBGFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/module/cbg/report/:date"
            element={
              <ProtectedRoute>
                <CBGReportPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/module/cbg/monthly-report/:year/:month"
            element={
              <ProtectedRoute>
                <CBGMonthlyReportPage />
              </ProtectedRoute>
            }
          />

          {/* CBG CRITICAL MODULE ROUTES */}
          <Route
            path="/module/cbg-critical"
            element={
              <ProtectedRoute>
                <CBGCriticalFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/module/cbg-critical/history"
            element={
              <ProtectedRoute>
                <CBGCriticalHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/module/cbg-critical/edit/:id"
            element={
              <ProtectedRoute>
                <CBGCriticalFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/module/cbg-critical/report/:date"
            element={
              <ProtectedRoute>
                <CBGCriticalReportPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </DateProvider>
    </BrowserRouter>
  );
}

export default App;