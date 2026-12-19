import { protectedApiDelete, protectedApiGet } from "../../lib/protectedApi";

export interface AdminUser {
  id: string;
  email: string | null;
  name: string | null;
  role: string | null;
  createdAt: string | null;
  lastSignInAt: string | null;
  emailConfirmed: boolean;
  banned: boolean;
  provider: string | null;
  deleteBlockedReason: string | null;
}

export interface UsersListResult {
  items: AdminUser[];
  total: number;
  limit: number;
  offset: number;
  roles: string[];
  actor: { id: string; role: string | null };
}

export interface UsersFilters {
  limit: number;
  offset: number;
  search: string;
  role: string;
}

const BASE = "/api/admin/users";

export async function fetchUsers(
  filters: UsersFilters,
  signal: AbortSignal,
): Promise<UsersListResult> {
  const response = await protectedApiGet<{ data: UsersListResult }>(BASE, {
    query: {
      limit: filters.limit,
      offset: filters.offset,
      search: filters.search || undefined,
      role: filters.role || undefined,
    },
    signal,
  });

  return response.data;
}

export async function removeUser(id: string): Promise<void> {
  await protectedApiDelete<{ data: { id: string } }>(`${BASE}/${id}`);
}

/** "active", "unconfirmed" or "banned". */
export function accountStatus(user: AdminUser): string {
  if (user.banned) return "banned";

  return user.emailConfirmed ? "active" : "unconfirmed";
}

export function userLabel(user: AdminUser): string {
  return user.name ?? user.email ?? "this user";
}