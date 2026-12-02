'use client';

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

// In-app moves since this tab opened Sufra. A page opened straight from a shared link has none,
// so Back and Close there go to a sensible page instead of doing nothing (or leaving the app).
let moves = 0;

export function noteNavigation() {
  moves += 1;
}

export function useBack(fallback = '/') {
  const router = useRouter();
  return useCallback(() => {
    if (moves > 0) router.back();
    else router.replace(fallback);
  }, [router, fallback]);
}
