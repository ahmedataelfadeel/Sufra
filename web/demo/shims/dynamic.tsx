import { lazy, Suspense, type ComponentType } from 'react';
// next/dynamic stand-in: React.lazy around a loader that resolves to a component.
export default function dynamic<P extends object>(loader: () => Promise<ComponentType<P> | { default: ComponentType<P> }>) {
  const L = lazy(async () => {
    const m = await loader();
    return { default: 'default' in (m as object) ? (m as { default: ComponentType<P> }).default : (m as ComponentType<P>) };
  });
  return (props: P) => (
    <Suspense fallback={null}>
      <L {...props} />
    </Suspense>
  );
}
