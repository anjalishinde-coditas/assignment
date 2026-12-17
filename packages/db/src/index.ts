export * from '@prisma/client';

/**
 * Fixed ID of the single MVP workspace, stable across environments. Every record
 * still carries workspace_id so the app can go multi-tenant later.
 */
export const DEFAULT_WORKSPACE_ID = '00000000-0000-4000-8000-000000000001';
