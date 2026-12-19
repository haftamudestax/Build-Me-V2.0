import {
  createClient,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js";

import { pool } from "./bookings.service";
import {
  deleteBlockedReason,
  displayNameOf,
  matchesUserFilters,
  roleOf,
  type UserRef,
} from "./usersAdmin.rules";
import type { UsersListFilters } from "../validators/usersAdmin.validator";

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
  /** Why this account cannot be deleted, or null when it can. */
  deleteBlockedReason: string | null;
}

export interface UsersListResult {
  items: AdminUser[];
  total: number;
  limit: number;
  offset: number;
  roles: string[];
  actor: UserRef;
}

/** The rule said no. `reason` is safe to show to the administrator. */
export class UserDeleteBlockedError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super("USER_DELETE_BLOCKED");
    this.name = "UserDeleteBlockedError";
    this.reason = reason;
  }
}

interface LoadedUser {
  user: User;
  role: string | null;
}

const PER_PAGE = 200;
const MAX_USERS = 5000;

let adminClient: SupabaseClient | null = null;

function logUsersError(part: string, error: unknown): void {
  console.error("[UsersAdmin] Operation failed.", {
    part,
    message: error instanceof Error ? error.message : typeof error,
  });
}

function getAdminClient(): SupabaseClient {
  if (adminClient) return adminClient;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("USERS_NOT_CONFIGURED");
  }

  adminClient = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  return adminClient;
}

/** Who is making the request, from their (already verified) access token. */
export async function resolveActorId(accessToken: string): Promise<string> {
  const { data, error } = await getAdminClient().auth.getUser(accessToken);

  if (error || !data.user) {
    throw new Error("USERS_UNAUTHENTICATED");
  }

  return data.user.id;
}

async function loadAuthUsers(admin: SupabaseClient): Promise<User[]> {
  const users: User[] = [];

  for (let page = 1; users.length < MAX_USERS; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: PER_PAGE,
    });

    if (error) throw error;

    users.push(...data.users);

    if (data.users.length < PER_PAGE) break;
  }

  return users;
}

const PROFILES_TABLE = "profiles";
const PROFILE_KEY_COLUMNS = ["id", "user_id"] as const;
const PROFILE_ROLE_COLUMNS = ["role", "user_role", "role_name"] as const;

interface ProfileColumns {
  keyColumn: string | null;
  roleColumn: string | null;
}

let profileColumns: ProfileColumns | null = null;

/** Which columns the profiles table really has. Found once, then remembered. */
async function getProfileColumns(): Promise<ProfileColumns> {
  if (profileColumns) return profileColumns;

  const result = await pool.query<{ column_name: string }>(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = $1`,
    [PROFILES_TABLE],
  );

  const names = new Set(result.rows.map((row) => row.column_name));

  profileColumns = {
    keyColumn: PROFILE_KEY_COLUMNS.find((name) => names.has(name)) ?? null,
    roleColumn: PROFILE_ROLE_COLUMNS.find((name) => names.has(name)) ?? null,
  };

  if (profileColumns.roleColumn === null) {
    console.warn(
      "[UsersAdmin] The profiles table has no role column. Roles come from the sign-in account's metadata instead.",
    );
  }

  return profileColumns;
}

/** Roles kept in the profiles table, when it has a role column. */
async function loadProfileRoles(): Promise<Map<string, string>> {
  try {
    const { keyColumn, roleColumn } = await getProfileColumns();

    if (!keyColumn || !roleColumn) return new Map();

    const result = await pool.query<{ id: string; role: string | null }>(
      `SELECT "${keyColumn}"::text AS id, "${roleColumn}"::text AS role
       FROM ${PROFILES_TABLE}`,
    );

    return new Map(
      result.rows.flatMap((row) => (row.role ? [[row.id, row.role] as const] : [])),
    );
  } catch (error) {
    logUsersError("profiles", error);

    return new Map();
  }
}

async function loadUsers(admin: SupabaseClient): Promise<LoadedUser[]> {
  const [authUsers, profileRoles] = await Promise.all([
    loadAuthUsers(admin),
    loadProfileRoles(),
  ]);

  return authUsers.map((user) => ({
    user,
    role: roleOf(
      profileRoles.get(user.id) ?? null,
      user.app_metadata,
      user.user_metadata,
    ),
  }));
}

function toAdminUser(
  loaded: LoadedUser,
  actor: UserRef,
  superAdminCount: number,
): AdminUser {
  const { user, role } = loaded;
  const provider = user.app_metadata?.provider;

  return {
    id: user.id,
    email: user.email ?? null,
    name: displayNameOf(user.user_metadata),
    role,
    createdAt: user.created_at ?? null,
    lastSignInAt: user.last_sign_in_at ?? null,
    emailConfirmed: Boolean(user.email_confirmed_at ?? user.confirmed_at),
    banned:
      typeof user.banned_until === "string" &&
      new Date(user.banned_until).getTime() > Date.now(),
    provider: typeof provider === "string" ? provider : null,
    deleteBlockedReason: deleteBlockedReason(
      actor,
      { id: user.id, role },
      superAdminCount,
    ),
  };
}

function newestFirst(a: AdminUser, b: AdminUser): number {
  return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
}

export async function listAdminUsers(
  actorId: string,
  filters: UsersListFilters,
): Promise<UsersListResult> {
  try {
    const loaded = await loadUsers(getAdminClient());

    const superAdminCount = loaded.filter(
      (entry) => entry.role === "super_admin",
    ).length;

    const actor: UserRef = {
      id: actorId,
      role: loaded.find((entry) => entry.user.id === actorId)?.role ?? null,
    };

    const everyone = loaded
      .map((entry) => toAdminUser(entry, actor, superAdminCount))
      .sort(newestFirst);

    const matching = everyone.filter((user) =>
      matchesUserFilters(user, filters),
    );

    return {
      items: matching.slice(filters.offset, filters.offset + filters.limit),
      total: matching.length,
      limit: filters.limit,
      offset: filters.offset,
      roles: [
        ...new Set(
          everyone.flatMap((user) => (user.role ? [user.role] : [])),
        ),
      ].sort(),
      actor,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "USERS_NOT_CONFIGURED") {
      throw error;
    }

    logUsersError("list", error);

    throw new Error("USERS_LIST_FAILED", { cause: error });
  }
}

/** Deletes a person's sign-in account and their profile. */
export async function deleteAdminUser(
  actorId: string,
  targetId: string,
): Promise<void> {
  const admin = getAdminClient();

  let loaded: LoadedUser[];

  try {
    loaded = await loadUsers(admin);
  } catch (error) {
    logUsersError("delete.load", error);

    throw new Error("USER_DELETE_FAILED", { cause: error });
  }

  const target = loaded.find((entry) => entry.user.id === targetId);

  if (!target) {
    throw new Error("USER_NOT_FOUND");
  }

  const actor: UserRef = {
    id: actorId,
    role: loaded.find((entry) => entry.user.id === actorId)?.role ?? null,
  };

  const reason = deleteBlockedReason(
    actor,
    { id: target.user.id, role: target.role },
    loaded.filter((entry) => entry.role === "super_admin").length,
  );

  if (reason) {
    throw new UserDeleteBlockedError(reason);
  }

  const { error } = await admin.auth.admin.deleteUser(targetId);

  if (error) {
    if (error.status === 404) {
      throw new Error("USER_NOT_FOUND");
    }

    logUsersError("delete", error);

    throw new Error("USER_DELETE_FAILED", { cause: error });
  }

  // The profile usually goes with the account. This removes one left behind.
  try {
    const { keyColumn } = await getProfileColumns();

    if (keyColumn) {
      await pool.query(
        `DELETE FROM ${PROFILES_TABLE} WHERE "${keyColumn}" = $1`,
        [targetId],
      );
    }
  } catch (profileError) {
    logUsersError("delete.profile", profileError);
  }
}