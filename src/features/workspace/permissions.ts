import { departments } from "../departments/data.ts";

export type WorkspacePermissions = {
  memberships: string[];
  roles: string[];
  scopes: string[];
};

export function canReadDepartment(access: WorkspacePermissions, id: string) {
  return departments.some((department) => department.id === id) && (
    access.memberships.includes(id) || (access.roles.some((role) => role === "operator" || role === "operations_lead") && access.scopes.includes(id))
  );
}

export function managedDepartments(access: WorkspacePermissions) {
  if (access.roles.includes("operations_lead")) return [...departments];
  return access.roles.includes("operator") ? departments.filter(({ id }) => access.scopes.includes(id)) : [];
}
