import { useMemo } from 'react';
import { useNav } from './router';

export function useRouter() {
  const n = useNav();
  return { push: n.push, replace: n.replace, back: n.back, prefetch: () => {}, refresh: () => {}, forward: () => {} };
}
export function usePathname() {
  return useNav().url.split('?')[0];
}
export function useSearchParams() {
  const url = useNav().url;
  return useMemo(() => new URLSearchParams(url.split('?')[1] ?? ''), [url]);
}
