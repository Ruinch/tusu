import type { WorkspacePage } from './workspaceNavigation';

export type PublicLandingState = {
  workspacePage: WorkspacePage;
  currentStage: number;
  isCampusExplorerOpen: boolean;
  isDiscoveryLabOpen: boolean;
  hasCompletedRoute: boolean;
};

/** Public introduction only. Account, essays, research and route data stay gated. */
export function isPublicLanding(state: PublicLandingState): boolean {
  return state.workspacePage === 'route'
    && state.currentStage === 1
    && state.isCampusExplorerOpen === false
    && state.isDiscoveryLabOpen === false
    && state.hasCompletedRoute === false;
}
