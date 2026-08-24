/**
 * Permission names as defined on the backend:
 * - VBuilding.* comes from VBuildingPermissionDefinitionProvider
 * - AbpIdentity.* / AbpTenantManagement.* are provided by the ABP modules
 */
export const P = {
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
  maintenance: {
    view: 'VBuilding.Maintenance',
    create: 'VBuilding.Maintenance.Create',
    edit: 'VBuilding.Maintenance.Edit',
    delete: 'VBuilding.Maintenance.Delete',
    assign: 'VBuilding.Maintenance.Assign',
    process: 'VBuilding.Maintenance.Process',
  },
  reports: {
    view: 'VBuilding.Reports',
    export: 'VBuilding.Reports.Export',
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
  tenants: {
    view: 'AbpTenantManagement.Tenants',
    create: 'AbpTenantManagement.Tenants.Create',
  },
};
