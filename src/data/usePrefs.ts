import { useCallback } from 'react';

import { OPEN_PREFS, checkPrefs, useStore, visibleFor } from './store';
import type { Restaurant } from './types';

/** Your standard (or an open one before the questionnaire) plus helpers bound to it. */
export function usePrefs() {
  const { prefs } = useStore();
  const p = prefs ?? OPEN_PREFS;
  const check = useCallback((r: Restaurant) => checkPrefs(r, p), [p]);
  const visible = useCallback((r: Restaurant) => visibleFor(r, p), [p]);
  return { prefs: p, answered: prefs != null, check, visible };
}
