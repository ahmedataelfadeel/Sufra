import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from 'react';
import { useNav } from './router';

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean; replace?: boolean; scroll?: boolean };

const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, prefetch: _p, replace, scroll: _s, onClick, ...rest }, ref) {
  const nav = useNav();
  const external = /^https?:/.test(href);
  return (
    <a
      ref={ref}
      href={external ? href : '#'}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (external || e.defaultPrevented) return;
        e.preventDefault();
        if (replace) nav.replace(href);
        else nav.push(href);
      }}
      {...rest}
    />
  );
});
export default Link;
