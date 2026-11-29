// In-memory router for the single-file demo: the artifact frame has no server routes,
// so paths live in React state instead of the address bar.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

type Nav = { url: string; push: (u: string) => void; replace: (u: string) => void; back: () => void };
const Ctx = createContext<Nav | null>(null);

const norm = (u: string) => {
  const [p, q = ''] = u.split('?');
  const path = p.endsWith('/') ? p : `${p}/`;
  return q ? `${path}?${q}` : path;
};

export function MemoryRouter({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<string[]>(['/']);
  const nav = useMemo<Nav>(
    () => ({
      url: stack[stack.length - 1],
      push: (u) => { setStack((s) => [...s, norm(u)]); window.scrollTo(0, 0); },
      replace: (u) => { setStack((s) => [...s.slice(0, -1), norm(u)]); window.scrollTo(0, 0); },
      back: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : ['/'])),
    }),
    [stack],
  );
  return <Ctx.Provider value={nav}>{children}</Ctx.Provider>;
}

export function useNav() {
  const n = useContext(Ctx);
  if (!n) throw new Error('no router');
  return n;
}
