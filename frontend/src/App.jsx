
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { LoginPage, RegisterPage } from "./pages/AuthPage";
import LandingPage from "./pages/LandingPage";
import Dashboard from "./pages/Dashboard";
import InterviewSetup from "./pages/InterviewSetup";
import DeviceCheck from "./pages/DeviceCheck";
import InterviewRoom from "./pages/InterviewRoom";
import InterviewReport from "./pages/InterviewReport";
import InterviewHistory from "./pages/InterviewHistory";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/interview/setup" element={<InterviewSetup />} />
          <Route path="/interview/device-check" element={<DeviceCheck />} />
          <Route path="/interview/room" element={<InterviewRoom />} />
          <Route path="/interview/report" element={<InterviewReport />} />
          <Route path="/interview/history" element={<InterviewHistory />} />

          {/* Profile and settings return to Dashboard */}
          <Route
            path="/profile"
            element={<Navigate to="/dashboard" replace />}
          />

          <Route
            path="/settings"
            element={<Navigate to="/dashboard" replace />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
