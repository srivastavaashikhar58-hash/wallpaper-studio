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
        onFocusSearch();
      } else if (
        event.key.toLowerCase() === 'k' &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        onFocusSearch();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onFocusSearch, disabled]);
}
