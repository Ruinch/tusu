import { useEffect, useRef } from 'react';

type CloseRef = { current: (() => void) | undefined };

type InlineStyleValue = {
  value: string;
  priority: string;
};

type ModalEntry = {
  id: symbol;
  closeRef: CloseRef;
  dialog: HTMLElement | null;
  dialogsBeforeOpen: Set<HTMLElement>;
  dismissible: boolean;
  returnFocus: HTMLElement | null;
};

type ScrollLockState = {
  body: HTMLElement;
  root: HTMLElement;
  bodyStyles: Map<string, InlineStyleValue>;
  rootStyles: Map<string, InlineStyleValue>;
  initiallyFocused: HTMLElement | null;
  scrollX: number;
  scrollY: number;
};

const BODY_STYLE_PROPERTIES = [
  'left',
  'overflow',
  'overscroll-behavior',
  'padding-right',
  'position',
  'top',
  'width',
] as const;

const ROOT_STYLE_PROPERTIES = [
  'overflow',
  'overscroll-behavior',
  'scroll-behavior',
] as const;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'object',
  'embed',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const modalStack: ModalEntry[] = [];
const touchPoints = new Map<number, { x: number; y: number }>();
const MODAL_HISTORY_KEY = '__tysuModalLayer';
const modalHistoryToken = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
let scrollLock: ScrollLockState | null = null;
let listenersAttached = false;
let historyListenerAttached = false;
let historyEntryActive = false;
let historyBackInProgress = false;
let unlockVersion = 0;

function activeHTMLElement() {
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

function captureInlineStyles(element: HTMLElement, properties: readonly string[]) {
  return new Map(properties.map(property => [property, {
    value: element.style.getPropertyValue(property),
    priority: element.style.getPropertyPriority(property),
  }]));
}

function restoreInlineStyle(
  element: HTMLElement,
  property: string,
  snapshot: Map<string, InlineStyleValue>,
) {
  const previous = snapshot.get(property);
  if (!previous || previous.value === '') {
    element.style.removeProperty(property);
    return;
  }
  element.style.setProperty(property, previous.value, previous.priority);
}

function restoreInlineStyles(
  element: HTMLElement,
  properties: readonly string[],
  snapshot: Map<string, InlineStyleValue>,
) {
  properties.forEach(property => restoreInlineStyle(element, property, snapshot));
}

function isVisible(element: HTMLElement) {
  if (!element.isConnected || element.hidden || element.getAttribute('aria-hidden') === 'true') return false;

  let current: HTMLElement | null = element;
  while (current) {
    const style = window.getComputedStyle(current);
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') return false;
    current = current.parentElement;
  }
  return true;
}

function visibleDialogs() {
  return [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')]
    .filter(isVisible);
}

function stackingOrder(element: HTMLElement) {
  const ancestors: HTMLElement[] = [];
  let current: HTMLElement | null = element;
  while (current) {
    ancestors.unshift(current);
    current = current.parentElement;
  }

  return ancestors.flatMap(ancestor => {
    const value = window.getComputedStyle(ancestor).zIndex;
    const zIndex = value === 'auto' ? Number.NaN : Number.parseInt(value, 10);
    return Number.isFinite(zIndex) ? [zIndex] : [];
  });
}

function compareStackingOrder(left: HTMLElement, right: HTMLElement) {
  const leftOrder = stackingOrder(left);
  const rightOrder = stackingOrder(right);
  const length = Math.max(leftOrder.length, rightOrder.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (leftOrder[index] ?? 0) - (rightOrder[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

function topmostDialog(dialogs: HTMLElement[]) {
  return dialogs.reduce<HTMLElement | null>((top, candidate) => {
    if (!top) return candidate;
    const stackingDifference = compareStackingOrder(candidate, top);
    if (stackingDifference !== 0) return stackingDifference > 0 ? candidate : top;
    return top.compareDocumentPosition(candidate) & Node.DOCUMENT_POSITION_FOLLOWING ? candidate : top;
  }, null);
}

function getTopVisibleDialog() {
  return topmostDialog(visibleDialogs());
}

function claimDialog(entry: ModalEntry) {
  const assignedDialogs = new Set(
    modalStack
      .filter(candidate => candidate !== entry && candidate.dialog?.isConnected)
      .map(candidate => candidate.dialog as HTMLElement),
  );
  const available = visibleDialogs().filter(dialog => !assignedDialogs.has(dialog));
  const newlyRendered = available.filter(dialog => !entry.dialogsBeforeOpen.has(dialog));
  entry.dialog = topmostDialog(newlyRendered.length > 0 ? newlyRendered : available);
  return entry.dialog;
}

function resolveDialog(entry: ModalEntry) {
  if (entry.dialog && isVisible(entry.dialog)) return entry.dialog;
  return claimDialog(entry);
}

function getManagedTopContext() {
  const entry = modalStack.at(-1);
  if (!entry) return null;
  const dialog = resolveDialog(entry);
  if (!dialog || getTopVisibleDialog() !== dialog) return null;
  return { dialog, entry };
}

function isFocusable(element: HTMLElement) {
  if (element.tabIndex < 0 || element.closest('[inert]')) return false;
  return isVisible(element);
}

function focusableElements(dialog: HTMLElement) {
  return [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(isFocusable);
}

function focusWithoutScrolling(element: HTMLElement) {
  try {
    element.focus({ preventScroll: true });
  } catch {
    element.focus();
  }
}

function focusDialog(dialog: HTMLElement) {
  if (dialog.contains(document.activeElement)) return;
  const autofocus = dialog.querySelector<HTMLElement>('[autofocus]');
  const target = autofocus && isFocusable(autofocus) ? autofocus : focusableElements(dialog)[0];
  if (target) {
    focusWithoutScrolling(target);
    return;
  }

  const previousTabIndex = dialog.getAttribute('tabindex');
  dialog.setAttribute('tabindex', '-1');
  focusWithoutScrolling(dialog);
  if (previousTabIndex === null) dialog.removeAttribute('tabindex');
  else dialog.setAttribute('tabindex', previousTabIndex);
}

function focusManagedTop(preferredTarget?: HTMLElement | null) {
  const context = getManagedTopContext();
  if (!context) return;
  if (preferredTarget?.isConnected && context.dialog.contains(preferredTarget)) {
    focusWithoutScrolling(preferredTarget);
    return;
  }
  focusDialog(context.dialog);
}

function eventElement(event: Event) {
  const pathElement = event.composedPath().find(target => target instanceof Element);
  if (pathElement instanceof HTMLElement) return pathElement;
  if (pathElement instanceof Element) return pathElement.parentElement;
  return event.target instanceof HTMLElement ? event.target : null;
}

function canScroll(element: HTMLElement, deltaX: number, deltaY: number) {
  const useVerticalAxis = Math.abs(deltaY) >= Math.abs(deltaX);
  let current: HTMLElement | null = element;

  while (current) {
    const style = window.getComputedStyle(current);
    if (useVerticalAxis) {
      const maxScrollTop = current.scrollHeight - current.clientHeight;
      const scrollsVertically = /^(auto|scroll|overlay)$/.test(style.overflowY) && maxScrollTop > 1;
      if (scrollsVertically) {
        if (deltaY < 0 && current.scrollTop > 0) return true;
        if (deltaY > 0 && current.scrollTop < maxScrollTop - 1) return true;
      }
    } else {
      const maxScrollLeft = current.scrollWidth - current.clientWidth;
      const scrollsHorizontally = /^(auto|scroll|overlay)$/.test(style.overflowX) && maxScrollLeft > 1;
      if (scrollsHorizontally) {
        if (deltaX < 0 && current.scrollLeft > 0) return true;
        if (deltaX > 0 && current.scrollLeft < maxScrollLeft - 1) return true;
      }
    }

    const containingDialog: HTMLElement | null = current.closest('[role="dialog"][aria-modal="true"]');
    if (current === containingDialog) break;
    current = current.parentElement;
  }
  return false;
}

function shouldContainScroll(target: HTMLElement | null, deltaX: number, deltaY: number) {
  const dialog = getTopVisibleDialog();
  if (!dialog || !target || !dialog.contains(target)) return true;
  if (target.closest('input[type="range"]')) return false;
  if (Math.abs(deltaX) < 0.01 && Math.abs(deltaY) < 0.01) return false;
  return !canScroll(target, deltaX, deltaY);
}

function handleKeyDown(event: KeyboardEvent) {
  const context = getManagedTopContext();
  if (!context) return;

  if (event.key === 'Escape') {
    if (event.defaultPrevented) return;
    const close = context.entry.closeRef.current;
    if (!close) return;
    event.preventDefault();
    event.stopPropagation();
    close();
    return;
  }

  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const focusable = focusableElements(context.dialog);
  if (focusable.length === 0) {
    event.preventDefault();
    focusDialog(context.dialog);
    return;
  }

  const active = activeHTMLElement();
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!active || !context.dialog.contains(active)) {
    event.preventDefault();
    focusWithoutScrolling(event.shiftKey ? last : first);
  } else if (event.shiftKey && active === first) {
    event.preventDefault();
    focusWithoutScrolling(last);
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    focusWithoutScrolling(first);
  }
}

function handleFocusIn(event: FocusEvent) {
  const context = getManagedTopContext();
  if (!context || context.dialog.contains(event.target as Node)) return;
  focusDialog(context.dialog);
}

function handleWheel(event: WheelEvent) {
  if (event.ctrlKey || !event.cancelable) return;
  if (shouldContainScroll(eventElement(event), event.deltaX, event.deltaY)) event.preventDefault();
}

function handleTouchStart(event: TouchEvent) {
  [...event.changedTouches].forEach(touch => {
    touchPoints.set(touch.identifier, { x: touch.clientX, y: touch.clientY });
  });
}

function handleTouchMove(event: TouchEvent) {
  if (event.touches.length !== 1) return;
  const touch = event.touches[0];
  const previous = touchPoints.get(touch.identifier);
  touchPoints.set(touch.identifier, { x: touch.clientX, y: touch.clientY });
  if (!previous || !event.cancelable) return;

  // Finger movement is the inverse of the scroll direction.
  const deltaX = previous.x - touch.clientX;
  const deltaY = previous.y - touch.clientY;
  if (shouldContainScroll(eventElement(event), deltaX, deltaY)) event.preventDefault();
}

function handleTouchEnd(event: TouchEvent) {
  [...event.changedTouches].forEach(touch => touchPoints.delete(touch.identifier));
}

function isHistoryRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isModalHistoryState(value: unknown = window.history.state) {
  return isHistoryRecord(value) && value[MODAL_HISTORY_KEY] === modalHistoryToken;
}

function hasDismissibleModal() {
  return modalStack.some(entry => entry.dismissible);
}

function attachHistoryListener() {
  if (historyListenerAttached) return;
  historyListenerAttached = true;
  window.addEventListener('popstate', handlePopState);
}

function detachHistoryListenerIfIdle() {
  if (!historyListenerAttached || historyEntryActive || historyBackInProgress) return;
  historyListenerAttached = false;
  window.removeEventListener('popstate', handlePopState);
}

function ensureModalHistoryEntry() {
  if (historyBackInProgress || historyEntryActive || !hasDismissibleModal()) return;
  if (isModalHistoryState()) {
    historyEntryActive = true;
    attachHistoryListener();
    return;
  }

  attachHistoryListener();
  const currentState = isHistoryRecord(window.history.state) ? window.history.state : {};
  try {
    window.history.pushState(
      { ...currentState, [MODAL_HISTORY_KEY]: modalHistoryToken },
      '',
      window.location.href,
    );
    historyEntryActive = true;
  } catch {
    historyEntryActive = false;
    detachHistoryListenerIfIdle();
  }
}

function removeModalHistoryEntry() {
  if (!historyEntryActive) {
    detachHistoryListenerIfIdle();
    return;
  }
  if (!isModalHistoryState()) {
    historyEntryActive = false;
    detachHistoryListenerIfIdle();
    return;
  }

  historyEntryActive = false;
  historyBackInProgress = true;
  window.history.back();
}

function synchronizeModalHistory() {
  if (hasDismissibleModal()) {
    ensureModalHistoryEntry();
  } else if (historyEntryActive) {
    removeModalHistoryEntry();
  } else {
    detachHistoryListenerIfIdle();
  }
}

function handlePopState(event: PopStateEvent) {
  const wasActive = historyEntryActive;
  const wasCleanupNavigation = historyBackInProgress;
  historyBackInProgress = false;
  historyEntryActive = isModalHistoryState(event.state);

  if (wasCleanupNavigation) {
    synchronizeModalHistory();
    return;
  }

  // A stale sentinel can only be reached through Forward after its modal was closed.
  if (historyEntryActive && !hasDismissibleModal()) {
    const state = { ...(event.state as Record<string, unknown>) };
    delete state[MODAL_HISTORY_KEY];
    window.history.replaceState(state, '', window.location.href);
    historyEntryActive = false;
    detachHistoryListenerIfIdle();
    return;
  }

  if (!wasActive || historyEntryActive) return;
  const context = getManagedTopContext();
  const close = context?.entry.dismissible ? context.entry.closeRef.current : undefined;
  close?.();

  // If a close callback declines to close, put the guard back before the next Back action.
  window.setTimeout(synchronizeModalHistory, 0);
}

function attachGlobalListeners() {
  if (listenersAttached) return;
  listenersAttached = true;
  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('focusin', handleFocusIn);
  document.addEventListener('wheel', handleWheel, { capture: true, passive: false });
  document.addEventListener('touchstart', handleTouchStart, { capture: true, passive: true });
  document.addEventListener('touchmove', handleTouchMove, { capture: true, passive: false });
  document.addEventListener('touchend', handleTouchEnd, true);
  document.addEventListener('touchcancel', handleTouchEnd, true);
}

function detachGlobalListeners() {
  if (!listenersAttached) return;
  listenersAttached = false;
  document.removeEventListener('keydown', handleKeyDown);
  document.removeEventListener('focusin', handleFocusIn);
  document.removeEventListener('wheel', handleWheel, true);
  document.removeEventListener('touchstart', handleTouchStart, true);
  document.removeEventListener('touchmove', handleTouchMove, true);
  document.removeEventListener('touchend', handleTouchEnd, true);
  document.removeEventListener('touchcancel', handleTouchEnd, true);
  touchPoints.clear();
}

function acquireScrollLock(initiallyFocused: HTMLElement | null) {
  if (scrollLock) return;
  const body = document.body;
  const root = document.documentElement;
  const scrollbarGap = Math.max(0, window.innerWidth - root.clientWidth);
  const computedPaddingRight = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;

  scrollLock = {
    body,
    root,
    bodyStyles: captureInlineStyles(body, BODY_STYLE_PROPERTIES),
    rootStyles: captureInlineStyles(root, ROOT_STYLE_PROPERTIES),
    initiallyFocused,
    scrollX: window.scrollX,
    scrollY: window.scrollY,
  };

  // A fixed body is reliable on iOS Safari; the root lock covers desktop and Android.
  root.style.setProperty('overflow', 'hidden');
  root.style.setProperty('overscroll-behavior', 'none');
  root.style.setProperty('scroll-behavior', 'auto');
  body.style.setProperty('position', 'fixed');
  body.style.setProperty('top', `${-scrollLock.scrollY}px`);
  body.style.setProperty('left', `${-scrollLock.scrollX}px`);
  body.style.setProperty('width', '100%');
  body.style.setProperty('overflow', 'hidden');
  body.style.setProperty('overscroll-behavior', 'none');
  if (scrollbarGap > 0) body.style.setProperty('padding-right', `${computedPaddingRight + scrollbarGap}px`);

  attachGlobalListeners();
}

function releaseScrollLock(focusTarget: HTMLElement | null) {
  const state = scrollLock;
  if (!state) return;
  scrollLock = null;
  detachGlobalListeners();

  restoreInlineStyles(state.body, BODY_STYLE_PROPERTIES, state.bodyStyles);
  restoreInlineStyle(state.root, 'overflow', state.rootStyles);
  restoreInlineStyle(state.root, 'overscroll-behavior', state.rootStyles);

  // Keep smooth scrolling disabled until both focus and the saved coordinates are restored.
  try {
    if (focusTarget?.isConnected) focusWithoutScrolling(focusTarget);
    window.scrollTo({ left: state.scrollX, top: state.scrollY, behavior: 'auto' });
  } finally {
    restoreInlineStyle(state.root, 'scroll-behavior', state.rootStyles);
  }
}

function registerModal(
  id: symbol,
  closeRef: CloseRef,
  dialogsBeforeOpen: Set<HTMLElement>,
) {
  unlockVersion += 1;
  const returnFocus = activeHTMLElement();
  const entry: ModalEntry = {
    id,
    closeRef,
    dialog: null,
    dialogsBeforeOpen,
    dismissible: Boolean(closeRef.current),
    returnFocus,
  };
  modalStack.push(entry);
  acquireScrollLock(returnFocus);
  claimDialog(entry);
  synchronizeModalHistory();

  queueMicrotask(() => {
    if (modalStack.at(-1) === entry) focusManagedTop();
  });
}

function unregisterModal(id: symbol) {
  const index = modalStack.findIndex(entry => entry.id === id);
  if (index === -1) return;
  const wasTop = index === modalStack.length - 1;
  const [entry] = modalStack.splice(index, 1);
  const version = ++unlockVersion;

  if (modalStack.length > 0) {
    synchronizeModalHistory();
    if (wasTop) queueMicrotask(() => focusManagedTop(entry.returnFocus));
    return;
  }

  // Deferring one microtask avoids unlocking between modal replacements and React StrictMode's effect replay.
  queueMicrotask(() => {
    if (version !== unlockVersion || modalStack.length > 0) return;
    synchronizeModalHistory();
    const initialFocus = scrollLock?.initiallyFocused ?? null;
    const returnFocus = entry.returnFocus?.isConnected ? entry.returnFocus : initialFocus;
    releaseScrollLock(returnFocus);
  });
}

/** Locks the page and keeps keyboard/touch interaction inside the active modal. */
export function useModalAccessibility(isOpen: boolean, onClose?: () => void) {
  const idRef = useRef(Symbol('modal'));
  const closeRef = useRef(onClose);
  const dialogsBeforeOpenRef = useRef<Set<HTMLElement>>(new Set());

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      dialogsBeforeOpenRef.current = typeof document === 'undefined'
        ? new Set()
        : new Set(visibleDialogs());
      return;
    }
    if (typeof document === 'undefined') return;

    const id = idRef.current;
    registerModal(id, closeRef, dialogsBeforeOpenRef.current);
    return () => unregisterModal(id);
  }, [isOpen]);
}
