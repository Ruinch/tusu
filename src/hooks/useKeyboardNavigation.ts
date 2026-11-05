import { useEffect } from 'react';
import { useApp } from '../context/AppContext';

function protectedContext(event: KeyboardEvent) {
  const target = event.composedPath().find(item => item instanceof HTMLElement);
  if (target instanceof HTMLElement && (target.isContentEditable
    || target.closest('input, textarea, select, [role="textbox"], [role="combobox"], [inert]'))) return true;
  return [...document.querySelectorAll<HTMLElement>('.auth-gate, [role="dialog"][aria-modal="true"]')]
    .some(element => !element.hidden && element.getAttribute('aria-hidden') !== 'true'
      && window.getComputedStyle(element).display !== 'none'
      && window.getComputedStyle(element).visibility !== 'hidden');
}

/** Deliberately uses Alt+Shift to avoid replacing ordinary browser shortcuts. */
export function useKeyboardNavigation() {
  const { setCurrentStage, openEssayStudio } = useApp();
  useEffect(() => {
    const navigate = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || !event.altKey || !event.shiftKey
        || event.ctrlKey || event.metaKey || protectedContext(event)) return;
      const code = event.code || ({ '1': 'Digit1', '2': 'Digit2', '3': 'Digit3', '4': 'Digit4', k: 'KeyK', e: 'KeyE' } as Record<string, string>)[event.key.toLowerCase()];
      if (!['Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyK', 'KeyE'].includes(code)) return;
      event.preventDefault();
      if (code === 'Digit1') setCurrentStage(1);
      if (code === 'Digit2') setCurrentStage(2);
      if (code === 'Digit3') setCurrentStage(4);
      if (code === 'Digit4') setCurrentStage(6);
      if (code === 'KeyK') window.dispatchEvent(new Event('open-account-hub'));
      if (code === 'KeyE') openEssayStudio();
    };
    window.addEventListener('keydown', navigate);
    return () => window.removeEventListener('keydown', navigate);
  }, [setCurrentStage, openEssayStudio]);
}
