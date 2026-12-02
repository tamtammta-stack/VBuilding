import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ApartmentIcon from '@mui/icons-material/Apartment';
import AssessmentIcon from '@mui/icons-material/Assessment';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BusinessIcon from '@mui/icons-material/Business';
import CategoryIcon from '@mui/icons-material/Category';
import DashboardIcon from '@mui/icons-material/Dashboard';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import DomainIcon from '@mui/icons-material/Domain';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import GroupsIcon from '@mui/icons-material/Groups';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import PeopleIcon from '@mui/icons-material/People';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import SecurityIcon from '@mui/icons-material/Security';
import SettingsIcon from '@mui/icons-material/Settings';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import { F } from '../../api/features';
import { CASE_BOARD_ACCESS, P } from '../../api/permissions';

/**
 * The navigation model, kept apart from the sidebar that draws it: adding a screen means adding a
 * route in App.jsx and an entry here, and the two lists are easier to keep in step when this one
 * is a plain list of data rather than markup.
 *
 * `icon` holds the icon component rather than an element, which keeps this file free of JSX, and
 * `permission: null` marks an entry everyone signed in may see.
 *
 * `feature` is optional and answers a different question from `permission`: the permission says
 * whether this user is allowed in, the feature says whether the tenant bought the module at all.
 * Both have to hold for the entry to appear.
 *
 * `key` names the group heading under `nav.section.*`; `labelKey` names the entry itself.
 */
export const MENU_GROUPS = [
  {
    key: 'operations',
    items: [
      {
        labelKey: 'nav.dashboard',
        path: '/',
        icon: DashboardIcon,
        permission: null,
      },
      {
        labelKey: 'nav.projects',
        path: '/projects',
        icon: DomainIcon,
        permission: P.projects.view,
      },
      {
        labelKey: 'nav.buildings',
        path: '/buildings',
        icon: ApartmentIcon,
        permission: P.buildings.view,
      },
      {
        labelKey: 'nav.apartments',
        path: '/apartments',
        icon: MeetingRoomIcon,
        permission: P.apartments.view,
      },
      {
        labelKey: 'nav.residents',
        path: '/residents',
        icon: GroupsIcon,
        permission: P.residents.view,
      },
      {
        labelKey: 'nav.vehicles',
        path: '/vehicles',
        icon: DirectionsCarIcon,
        permission: P.vehicles.view,
      },
      {
        labelKey: 'nav.fees',
        path: '/fees',
        icon: ReceiptLongIcon,
        permission: P.invoices.view,
      },
      // Three entries for one module on purpose: management arrives at the board, while a
      // resident — who neither reads every case nor handles any — only sees the two that
      // concern them.
      {
        labelKey: 'nav.cases',
        path: '/cases',
        icon: AssignmentIcon,
        permission: CASE_BOARD_ACCESS,
      },
      {
        labelKey: 'nav.myCases',
        path: '/cases/mine',
        icon: FactCheckIcon,
        permission: P.cases.view,
      },
      {
        labelKey: 'nav.newCase',
        path: '/cases/new',
        icon: AddCircleOutlineIcon,
        permission: P.cases.create,
      },
      {
        labelKey: 'nav.reports',
        path: '/reports',
        icon: AssessmentIcon,
        permission: P.reports.view,
        feature: F.modules.reports,
      },
    ],
  },
  {
    key: 'administration',
    items: [
      {
        labelKey: 'nav.users',
        path: '/users',
        icon: PeopleIcon,
        permission: P.users.view,
      },
      {
        labelKey: 'nav.roles',
        path: '/roles',
        icon: SecurityIcon,
        // The screen is useless without ManagePermissions: the permission tree it edits is
        // served by an endpoint guarded by that very permission.
        permission: P.roles.managePermissions,
      },
      {
        labelKey: 'nav.issueGroups',
        path: '/settings/issue-groups',
        icon: CategoryIcon,
        permission: P.issueGroups.view,
      },
      {
        labelKey: 'nav.tenants',
        path: '/tenants',
        icon: BusinessIcon,
        permission: P.tenants.view,
      },
      {
        labelKey: 'nav.plans',
        path: '/plans',
        icon: WorkspacePremiumIcon,
        // The catalogue is what the operator sells, so this is the host-side permission rather
        // than the tenant-side one that only buys a workspace its own usage report.
        permission: P.plans.viewCatalogue,
      },
      {
        labelKey: 'nav.settings',
        path: '/settings',
        icon: SettingsIcon,
        permission: null,
      },
    ],
  },
];

/**
 * The entries of a group the given user may open. A group whose entries are all hidden returns an
 * empty list, which is how the sidebar knows to drop the heading as well.
 *
 * The two gates are spelled out as two named predicates rather than one long condition, so adding
 * a third one later is a new line instead of a rewrite.
 */
export function visibleItems(group, can, hasFeature) {
  const isPermitted = (item) => !item.permission || can(item.permission);
  const isIncluded = (item) => !item.feature || hasFeature(item.feature);

  return group.items.filter((item) => isPermitted(item) && isIncluded(item));
}
