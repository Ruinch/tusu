export type WorkspacePage = 'route' | 'account' | 'essay';

/** Other fragments, including the skip link, do not change the current page. */
export function workspacePageFromHash(hash: string): WorkspacePage | null {
  if (hash === '#account') return 'account';
  if (hash === '#essay') return 'essay';
  if (hash === '' || hash === '#route') return 'route';
  return null;
}

export function workspaceNavigation(href: string, historyState: unknown, page: WorkspacePage) {
  const url = new URL(href);
  url.hash = page === 'route' ? '' : page;
  const state: Record<string, unknown> = historyState && typeof historyState === 'object' && !Array.isArray(historyState)
    ? { ...historyState as Record<string, unknown> }
    : {};
  // Replace an open dialog's history guard with the destination page. Its
  // cleanup must not go Back over the page we have just opened.
  const replace = '__tysuModalLayer' in state;
  delete state.__tysuModalLayer;
  return { url: `${url.pathname}${url.search}${url.hash}`, state, replace };
}
