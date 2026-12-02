/**
 * Permission names as defined on the backend:
 * - VBuilding.* comes from VBuildingPermissionDefinitionProvider
 * - AbpIdentity.* / AbpTenantManagement.* are provided by the ABP modules
 */
export const P = {
  projects: {
    view: 'VBuilding.Projects',
    create: 'VBuilding.Projects.Create',
    edit: 'VBuilding.Projects.Edit',
    delete: 'VBuilding.Projects.Delete',
  },
  buildings: {
    view: 'VBuilding.Buildings',
    create: 'VBuilding.Buildings.Create',
    edit: 'VBuilding.Buildings.Edit',
    delete: 'VBuilding.Buildings.Delete',
  },
  floors: {
    view: 'VBuilding.Floors',
    create: 'VBuilding.Floors.Create',
    edit: 'VBuilding.Floors.Edit',
    delete: 'VBuilding.Floors.Delete',
  },
  apartments: {
    view: 'VBuilding.Apartments',
    create: 'VBuilding.Apartments.Create',
    edit: 'VBuilding.Apartments.Edit',
    delete: 'VBuilding.Apartments.Delete',
  },
  residents: {
    view: 'VBuilding.Residents',
    create: 'VBuilding.Residents.Create',
    edit: 'VBuilding.Residents.Edit',
    delete: 'VBuilding.Residents.Delete',
    manageAccount: 'VBuilding.Residents.ManageAccount',
  },
  vehicles: {
    view: 'VBuilding.Vehicles',
    create: 'VBuilding.Vehicles.Create',
    edit: 'VBuilding.Vehicles.Edit',
    delete: 'VBuilding.Vehicles.Delete',
  },
  import: 'VBuilding.Import',
  feeTypes: {
    view: 'VBuilding.FeeTypes',
    create: 'VBuilding.FeeTypes.Create',
    edit: 'VBuilding.FeeTypes.Edit',
    delete: 'VBuilding.FeeTypes.Delete',
  },
  invoices: {
    view: 'VBuilding.Invoices',
    create: 'VBuilding.Invoices.Create',
    edit: 'VBuilding.Invoices.Edit',
    delete: 'VBuilding.Invoices.Delete',
    generate: 'VBuilding.Invoices.Generate',
    collect: 'VBuilding.Invoices.Collect',
  },
  /**
   * Vụ việc. The split follows the permission matrix of the specification, so assigning,
   * retiming, processing and closing are four different powers and are never bundled.
   * `viewAll` is what separates a resident — who sees only the cases they raised — from staff.
   */
  cases: {
    view: 'VBuilding.Cases',
    create: 'VBuilding.Cases.Create',
    viewAll: 'VBuilding.Cases.ViewAll',
    viewReporter: 'VBuilding.Cases.ViewReporter',
    assign: 'VBuilding.Cases.Assign',
    changeSla: 'VBuilding.Cases.ChangeSla',
    changeEta: 'VBuilding.Cases.ChangeEta',
    process: 'VBuilding.Cases.Process',
    publicNote: 'VBuilding.Cases.PublicNote',
    internalNote: 'VBuilding.Cases.InternalNote',
    proposeResolution: 'VBuilding.Cases.ProposeResolution',
    close: 'VBuilding.Cases.Close',
    escalate: 'VBuilding.Cases.Escalate',
    emergency: 'VBuilding.Cases.Emergency',
  },
  issueGroups: {
    view: 'VBuilding.IssueGroups',
    create: 'VBuilding.IssueGroups.Create',
    edit: 'VBuilding.IssueGroups.Edit',
    delete: 'VBuilding.IssueGroups.Delete',
  },
  reports: {
    view: 'VBuilding.Reports',
    export: 'VBuilding.Reports.Export',
  },
  invitations: {
    view: 'VBuilding.Invitations',
    create: 'VBuilding.Invitations.Create',
    resend: 'VBuilding.Invitations.Resend',
    revoke: 'VBuilding.Invitations.Revoke',
  },
  users: {
    view: 'AbpIdentity.Users',
    create: 'AbpIdentity.Users.Create',
    edit: 'AbpIdentity.Users.Update',
    delete: 'AbpIdentity.Users.Delete',
    managePermissions: 'AbpIdentity.Users.ManagePermissions',
  },
  roles: {
    view: 'AbpIdentity.Roles',
    create: 'AbpIdentity.Roles.Create',
    edit: 'AbpIdentity.Roles.Update',
    delete: 'AbpIdentity.Roles.Delete',
    managePermissions: 'AbpIdentity.Roles.ManagePermissions',
  },
  /** Who granted which right to whom. Read-only by design; there is nothing to create or delete. */
  permissionHistory: { view: 'VBuilding.PermissionHistory' },
  tenants: {
    view: 'AbpTenantManagement.Tenants',
    create: 'AbpTenantManagement.Tenants.Create',
  },
  /**
   * The SaaS plan catalogue. `assign` is separate from `edit` because putting a customer on a
   * different plan changes what they are billed, while editing a plan only changes the catalogue.
   *
   * `view` and `viewCatalogue` are two different questions. `view` is granted to a manager inside
   * every workspace and buys nothing but their own usage report; `viewCatalogue` is host-only and
   * is what the price list, and the customer count per tier, actually sit behind.
   */
  plans: {
    view: 'VBuilding.Plans',
    viewCatalogue: 'VBuilding.Plans.ViewCatalogue',
    create: 'VBuilding.Plans.Create',
    edit: 'VBuilding.Plans.Edit',
    delete: 'VBuilding.Plans.Delete',
    assign: 'VBuilding.Plans.Assign',
  },
};

/**
 * Either power opens the case board: reading every case (coordinator, board of residents) or
 * handling the ones assigned to you (staff). The server narrows the rows to match.
 */
export const CASE_BOARD_ACCESS = [P.cases.viewAll, P.cases.process];
