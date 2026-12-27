import { useEffect } from 'react';

interface GlobalShortcutOptions {
  onFocusSearch?: () => void;
  disabled?: boolean;
}

export function useSearchShortcut({
  onFocusSearch,
  disabled = false,
}: GlobalShortcutOptions) {
  useEffect(() => {
    if (disabled || !onFocusSearch) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTypingField =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (isTypingField) return;

      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        event.stopPropagation();
        window.requestAnimationFrame(() => onFocusSearch());
      } else if (
        event.key.toLowerCase() === 'k' &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        event.stopPropagation();
        window.requestAnimationFrame(() => onFocusSearch());
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () =>
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [onFocusSearch, disabled]);
}
