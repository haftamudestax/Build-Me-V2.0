export const ADMIN_ROLES = ["admin", "super_admin"] as const;

export interface UserRef {
  id: string;
  role: string | null;
}

export interface UserFilters {
  search?: string;
  role?: string;
}

export interface Searchable {
  email: string | null;
  name: string | null;
  role: string | null;
}

function isAdminRole(role: string | null): boolean {
  return role !== null && (ADMIN_ROLES as readonly string[]).includes(role);
}

/**
 * Why this account cannot be deleted, or null when it can. The dashboard shows
 * the reason, and the API checks the same rule again before deleting.
 */
export function deleteBlockedReason(
  actor: UserRef,
  target: UserRef,
  superAdminCount: number,
): string | null {
  if (actor.id === target.id) {
    return "You cannot delete your own account.";
  }

  if (actor.role === null) {
    return "Your own role could not be determined, so deleting users is switched off.";
  }

  if (isAdminRole(target.role) && actor.role !== "super_admin") {
    return "Only a super admin can delete an admin.";
  }

  if (target.role === "super_admin" && superAdminCount <= 1) {
    return "This is the last super admin, so it cannot be deleted.";
  }

  return null;
}

function stringOf(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function fieldOf(source: unknown, key: string): string | null {
  return typeof source === "object" && source !== null
    ? stringOf((source as Record<string, unknown>)[key])
    : null;
}

/** The profile's role wins, then the sign-in account's metadata. */
export function roleOf(
  profileRole: string | null,
  appMetadata: unknown,
  userMetadata: unknown,
): string | null {
  return (
    stringOf(profileRole) ??
    fieldOf(appMetadata, "role") ??
    fieldOf(userMetadata, "role")
  );
}

export function displayNameOf(userMetadata: unknown): string | null {
  return (
    fieldOf(userMetadata, "full_name") ??
    fieldOf(userMetadata, "name") ??
    fieldOf(userMetadata, "display_name")
  );
}

export function matchesUserFilters(
  user: Searchable,
  filters: UserFilters,
): boolean {
  if (filters.role && user.role !== filters.role) {
    return false;
  }

  if (filters.search) {
    const term = filters.search.toLowerCase();

    return [user.email, user.name].some(
      (value) => value !== null && value.toLowerCase().includes(term),
    );
  }

  return true;
}