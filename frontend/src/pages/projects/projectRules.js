/** The form state behind the project dialog and how it turns into a request body. */

export function emptyProjectDraft() {
  return { code: '', name: '', address: '', isActive: true };
}

export function projectDraftOf(project) {
  if (!project) return emptyProjectDraft();

  return {
    code: project.code ?? '',
    name: project.name ?? '',
    address: project.address ?? '',
    isActive: project.isActive ?? true,
  };
}

export function projectPayloadOf(draft) {
  return {
    code: draft.code.trim(),
    name: draft.name.trim(),
    address: draft.address.trim() || null,
    isActive: Boolean(draft.isActive),
  };
}

/**
 * Buildings grouped under their project for the shared building picker, in the order the server
 * already gave them (project name, then code). A single project is not worth a heading.
 */
export function buildingSections(buildings) {
  const sections = new Map();

  for (const building of buildings) {
    const key = building.projectId ?? '';
    if (!sections.has(key)) sections.set(key, { key, label: building.projectName, buildings: [] });
    sections.get(key).buildings.push(building);
  }

  return [...sections.values()];
}
