import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "./auth/AuthProvider";
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicOnlyRoute from "./routes/PublicOnlyRoute";
import RoleRoute from "./routes/RoleRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import UserLayout from "./layouts/UserLayout";
import HospitalLayout from "./layouts/HospitalLayout";
import Overview from "./pages/user/Overview";
import ReportIncident from "./pages/user/ReportIncident";
import IncidentTracking from "./pages/user/IncidentTracking";
import MyIncidents from "./pages/user/MyIncidents";
import EmergencyProfilePage from "./pages/user/EmergencyProfilePage";
import SettingsPage from "./pages/user/SettingsPage";
import HospitalOverview from "./pages/hospital/HospitalOverview";
import IncomingIncidents from "./pages/hospital/IncomingIncidents";
import IncidentDetails from "./pages/hospital/IncidentDetails";
import ActiveCases from "./pages/hospital/ActiveCases";
import IncidentHistory from "./pages/hospital/IncidentHistory";
import HospitalProfile from "./pages/hospital/HospitalProfile";
import HospitalSettings from "./pages/hospital/HospitalSettings";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <Login />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/signup"
              element={
                <PublicOnlyRoute>
                  <Signup />
                </PublicOnlyRoute>
              }
            />

            {/* ---------- guided report flow: opens from Home, not a sidebar item ---------- */}
            <Route
              path="/dashboard/report"
              element={
                <ProtectedRoute>
                  <RoleRoute allow={["USER", "BYSTANDER", "ADMIN"]}>
                    <ReportIncident />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />

            {/* ---------- user portal ---------- */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <RoleRoute allow={["USER", "BYSTANDER", "ADMIN"]}>
                    <UserLayout />
                  </RoleRoute>
                </ProtectedRoute>
              }
            >
              <Route index element={<Overview />} />
              <Route path="incidents" element={<MyIncidents />} />
              <Route path="incidents/:id" element={<IncidentTracking />} />
              <Route path="profile" element={<EmergencyProfilePage />} />
              {/* Retired sections: contacts live in Emergency Profile; assistance moves into the report flow. */}
              <Route path="contacts" element={<Navigate to="/dashboard/profile" replace />} />
              <Route path="assistance" element={<Navigate to="/dashboard" replace />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>

            {/* ---------- hospital portal (HOSPITAL_STAFF only) ---------- */}
            <Route
              path="/hospital"
              element={
                <ProtectedRoute>
                  <RoleRoute allow={["HOSPITAL_STAFF"]}>
                    <HospitalLayout />
                  </RoleRoute>
                </ProtectedRoute>
              }
            >
              <Route index element={<HospitalOverview />} />
              <Route path="incidents" element={<IncomingIncidents />} />
              <Route path="incidents/:id" element={<IncidentDetails />} />
              <Route path="active" element={<ActiveCases />} />
              <Route path="history" element={<IncidentHistory />} />
              <Route path="profile" element={<HospitalProfile />} />
              <Route path="settings" element={<HospitalSettings />} />
              <Route path="*" element={<Navigate to="/hospital" replace />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
