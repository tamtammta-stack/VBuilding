import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { F } from './api/features';
import { CASE_BOARD_ACCESS, P } from './api/permissions';
import Layout from './components/Layout';
import RequirePermission from './components/RequirePermission';
import { AuthProvider } from './context/AuthContext';
import ApartmentsPage from './pages/apartments/ApartmentsPage';
import BuildingsPage from './pages/buildings/BuildingsPage';
import CaseBoardPage from './pages/cases/CaseBoardPage';
import CreateCasePage from './pages/cases/CreateCasePage';
import IssueGroupsPage from './pages/cases/IssueGroupsPage';
import MyCasesPage from './pages/cases/MyCasesPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import FeesPage from './pages/fees/FeesPage';
import AcceptInvitePage from './pages/invitations/AcceptInvitePage';
import LoginPage from './pages/LoginPage';
import PlansPage from './pages/plans/PlansPage';
import ProjectsPage from './pages/projects/ProjectsPage';
import ReportsPage from './pages/reports/ReportsPage';
import ResidentsPage from './pages/residents/ResidentsPage';
import RolesPage from './pages/roles/RolesPage';
import SettingsPage from './pages/settings/SettingsPage';
import TenantsPage from './pages/TenantsPage';
import UsersPage from './pages/users/UsersPage';
import VehiclesPage from './pages/vehicles/VehiclesPage';
import { ThemeSettingsProvider } from './theme/ThemeSettingsContext';

/**
 * Routes that need a specific permission on top of being signed in. The bare `RequirePermission`
 * around `Layout` only checks authentication; these add the per-screen check, and `Layout`'s menu
 * filters itself with the same constants — a new screen has to be added in both places.
 *
 * `feature` is optional and asks the second question the menu already asks: the permission says
 * whether this user is allowed in, the feature says whether the workspace's plan includes the
 * module at all. A screen the menu hides for want of a feature has to be unreachable by URL too,
 * or a bookmark lands on a rendered page whose first request then fails.
 */
const GUARDED_ROUTES = [
  { path: '/users', permission: P.users.view, element: <UsersPage /> },
  { path: '/roles', permission: P.roles.managePermissions, element: <RolesPage /> },
  { path: '/apartments', permission: P.apartments.view, element: <ApartmentsPage /> },
  { path: '/residents', permission: P.residents.view, element: <ResidentsPage /> },
  { path: '/vehicles', permission: P.vehicles.view, element: <VehiclesPage /> },
  { path: '/fees', permission: P.invoices.view, element: <FeesPage /> },
  // The board is where cases are worked, so it opens for whoever reads them all or handles the
  // ones assigned to them. A resident follows their own on /cases/mine and has no business here.
  { path: '/cases', permission: CASE_BOARD_ACCESS, element: <CaseBoardPage /> },
  { path: '/cases/new', permission: P.cases.create, element: <CreateCasePage /> },
  { path: '/cases/mine', permission: P.cases.view, element: <MyCasesPage /> },
  { path: '/settings/issue-groups', permission: P.issueGroups.view, element: <IssueGroupsPage /> },
  {
    path: '/reports',
    permission: P.reports.view,
    feature: F.modules.reports,
    element: <ReportsPage />,
  },
  { path: '/projects', permission: P.projects.view, element: <ProjectsPage /> },
  { path: '/buildings', permission: P.buildings.view, element: <BuildingsPage /> },
  { path: '/tenants', permission: P.tenants.view, element: <TenantsPage /> },
  // The catalogue, not the caller's own subscription: host-side, so it asks for ViewCatalogue.
  { path: '/plans', permission: P.plans.viewCatalogue, element: <PlansPage /> },
];

export default function App() {
  return (
    <ThemeSettingsProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public: neither visitor has an authenticated session yet. */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/accept-invite" element={<AcceptInvitePage />} />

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

              {GUARDED_ROUTES.map(({ path, permission, feature, element }) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    <RequirePermission permission={permission} feature={feature}>
                      {element}
                    </RequirePermission>
                  }
                />
              ))}
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeSettingsProvider>
  );
}
