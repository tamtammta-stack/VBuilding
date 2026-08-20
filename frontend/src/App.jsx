import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import RequirePermission from './components/RequirePermission';
import { AuthProvider } from './context/AuthContext';
import { P } from './api/permissions';
import ApartmentsPage from './pages/ApartmentsPage';
import BuildingsPage from './pages/BuildingsPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import ResidentsPage from './pages/ResidentsPage';
import RolesPage from './pages/RolesPage';
import TenantsPage from './pages/TenantsPage';
import UsersPage from './pages/UsersPage';
import VehiclesPage from './pages/VehiclesPage';

const theme = createTheme({
  palette: { primary: { main: '#1565c0' }, secondary: { main: '#ef6c00' } },
  typography: { fontFamily: 'Segoe UI, Roboto, Arial, sans-serif' },
});

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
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
                  <RequirePermission permission={P.roles.managePermissions}>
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
    </ThemeProvider>
  );
}
