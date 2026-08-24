import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { P } from './api/permissions';
import Layout from './components/Layout';
import RequirePermission from './components/RequirePermission';
import { AuthProvider } from './context/AuthContext';
import { ThemeSettingsProvider } from './theme/ThemeSettingsContext';
import ApartmentsPage from './pages/ApartmentsPage';
import FeesPage from './pages/FeesPage';
import MaintenancePage from './pages/MaintenancePage';
import ReportsPage from './pages/ReportsPage';
import BuildingsPage from './pages/BuildingsPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import ResidentsPage from './pages/ResidentsPage';
import RolesPage from './pages/RolesPage';
import SettingsPage from './pages/SettingsPage';
import TenantsPage from './pages/TenantsPage';
import UsersPage from './pages/UsersPage';
import VehiclesPage from './pages/VehiclesPage';

export default function App() {
  return (
    <ThemeSettingsProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route
              element={
                <RequirePermission>
                  <Layout />
                </RequirePermission>
              }
            >
              <Route path="/" element={<DashboardPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/change-password" element={<ChangePasswordPage />} />
              <Route
                path="/users"
                element={
                  <RequirePermission permission={P.users.view}>
                    <UsersPage />
                  </RequirePermission>
                }
              />
              <Route
                path="/roles"
                element={
                  <RequirePermission permission={P.roles.view}>
                    <RolesPage />
                  </RequirePermission>
                }
              />
              <Route
                path="/apartments"
                element={
                  <RequirePermission permission={P.apartments.view}>
                    <ApartmentsPage />
                  </RequirePermission>
                }
              />
              <Route
                path="/residents"
                element={
                  <RequirePermission permission={P.residents.view}>
                    <ResidentsPage />
                  </RequirePermission>
                }
              />
              <Route
                path="/vehicles"
                element={
                  <RequirePermission permission={P.vehicles.view}>
                    <VehiclesPage />
                  </RequirePermission>
                }
              />
              <Route
                path="/fees"
                element={
                  <RequirePermission permission={P.invoices.view}>
                    <FeesPage />
                  </RequirePermission>
                }
              />
              <Route
                path="/maintenance"
                element={
                  <RequirePermission permission={P.maintenance.view}>
                    <MaintenancePage />
                  </RequirePermission>
                }
              />
              <Route
                path="/reports"
                element={
                  <RequirePermission permission={P.reports.view}>
                    <ReportsPage />
                  </RequirePermission>
                }
              />
              <Route
                path="/buildings"
                element={
                  <RequirePermission permission={P.buildings.view}>
                    <BuildingsPage />
                  </RequirePermission>
                }
              />
              <Route
                path="/tenants"
                element={
                  <RequirePermission permission={P.tenants.view}>
                    <TenantsPage />
                  </RequirePermission>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeSettingsProvider>
  );
}
