import { cx } from './ui';

/** "sufra" in Hanken Grotesk 800, lowercase, tight, with سفرة in Reem Kufi beside it. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx('flex items-baseline gap-2 text-maroon', className)}>
      <span className="text-[28px] leading-8 font-extrabold tracking-[-1.2px]">sufra</span>
      <span className="font-arabic text-[19px] leading-6 font-semibold" lang="ar">
        سفرة
      </span>
    </span>
  );
}
