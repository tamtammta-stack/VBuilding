/** The form state behind the building dialog and how it turns into a request body. */

export function buildingDraftOf(building) {
  return {
    projectId: building.projectId ?? '',
    code: building.code ?? '',
    name: building.name ?? '',
    address: building.address ?? '',
    numberOfFloors: building.numberOfFloors ?? 0,
    isActive: building.isActive ?? true,
  };
}

export function buildingPayloadOf(draft) {
  return {
    projectId: draft.projectId || null,
    code: draft.code.trim(),
    name: draft.name.trim(),
    address: draft.address.trim() || null,
    numberOfFloors: Number(draft.numberOfFloors) || 0,
    isActive: Boolean(draft.isActive),
  };
}

/**
 * Projects a building may be placed under: the active ones, plus the one it already sits in even
 * if that project has since been deactivated, so the select can still show its current value.
 */
export function assignableProjects(projects, currentProjectId) {
  return projects.filter((project) => project.isActive || project.id === currentProjectId);
}
