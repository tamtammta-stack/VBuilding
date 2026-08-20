/**
 * Tên permission khớp với backend:
 * - VBuilding.* khai báo trong VBuildingPermissionDefinitionProvider
 * - AbpIdentity.* / AbpTenantManagement.* do các module ABP cung cấp sẵn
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
