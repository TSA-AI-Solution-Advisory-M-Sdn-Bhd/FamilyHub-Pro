import { useCallback, useEffect, useState } from 'react';
import { ViewState } from '../types';

// Each screen has its own URL (e.g. #/bills), so browser back/forward, reload,
// bookmarks and PWA shortcuts work. Hash URLs need no server rewrite rules.
export const viewToHash = (view: ViewState) => `#/${view.toLowerCase().replace(/_/g, '-')}`;

const hashToView = (): ViewState => {
  const key = window.location.hash.replace(/^#\/?/, '').toUpperCase().replace(/-/g, '_');
  return key in ViewState ? (key as ViewState) : ViewState.HOME;
};

export const useHashView = (): [ViewState, (view: ViewState) => void] => {
  const [view, setView] = useState<ViewState>(hashToView);

  useEffect(() => {
    const onHashChange = () => setView(hashToView());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: ViewState) => {
    window.location.hash = viewToHash(next);
  }, []);

  return [view, navigate];
};
