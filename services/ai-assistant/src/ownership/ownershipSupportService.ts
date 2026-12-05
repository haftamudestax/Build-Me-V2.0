/**
 * Domain logic for ownership support. Loads ownership data for ONE user.
 *
 * Contract: the userId passed in must come from the verified session (set by
 * services/api and checked by serviceAuth). Never accept a userId from the
 * request body.
 *
 * This should call database/schema via the Drizzle client rather than
 * services/api directly, to avoid a circular service dependency.
 */

export interface OwnershipContext {
  userId: string;
  recordSummary: string;
}

export type OwnershipLoader = (userId: string) => Promise<OwnershipContext>;

export const getOwnershipContext: OwnershipLoader = async (userId) => {
  // TODO: replace with a real query against database/schema, scoped by userId.
  return {
    userId,
    recordSummary: 'No ownership records loaded yet (stub).',
  };
};
