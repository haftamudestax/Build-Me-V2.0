import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  index,
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { users } from './users';

export const USER_ROLES = ['user', 'admin', 'super_admin'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),

    fullName: varchar('full_name', { length: 255 }),
    avatarUrl: text('avatar_url'),
    bio: text('bio'),

    /**
     * What this person may do in the dashboard. Empty means "ordinary
     * visitor account". Only an administrator may change it, and only through
     * the API (see the trigger in the migration notes).
     */
    role: varchar('role', { length: 20 }).$type<UserRole>(),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('profiles_role_idx').on(table.role),

    check(
      'profiles_role_check',
      sql`${table.role} IS NULL OR ${table.role} IN (
        'user',
        'admin',
        'super_admin'
      )`,
    ),
  ],
);

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;