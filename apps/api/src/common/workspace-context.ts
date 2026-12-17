import { Injectable } from '@nestjs/common';
import { DEFAULT_WORKSPACE_ID } from '@incident/db';

/**
 * The caller's workspace. Every query filters by it. Until Google sign-in lands it is
 * the single MVP workspace; then it comes from the session, and only this class changes.
 */
@Injectable()
export class WorkspaceContext {
  get id(): string {
    return DEFAULT_WORKSPACE_ID;
  }
}
