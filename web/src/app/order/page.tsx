'use client';

import { demoMenu, money, orderLinks, orderTotals, type MenuItem } from '@data/menu';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';

import { Icon } from '@/components/Icon';
import { Button, Tabs, cx } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useBack } from '@/lib/back';

type Mode = 'pickup' | 'delivery';
type Step = 'menu' | 'checkout' | 'sent';

/**
 * Order inside Sufra: menu, cart, checkout. This build is a demo: the menu is a sample, prices
 * are placeholders and nothing is charged or sent. Links out to real ordering apps sit below.
 */
function OrderPage() {
  const id = useSearchParams().get('id') ?? '';
  const router = useRouter();
  const goBack = useBack();
  const { restaurant, me } = useStore();
  const place = restaurant(id);
  const menu = useMemo(() => (place ? demoMenu(place) : []), [place]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [mode, setMode] = useState<Mode>('pickup');
  const [step, setStep] = useState<Step>('menu');
  const [note, setNote] = useState('');

  if (!place) return <p className="p-6 text-body">We couldn’t find that place.</p>;

  const lines = menu.filter((m) => cart[m.id]).map((m) => ({ ...m, qty: cart[m.id] }));
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const t = orderTotals(lines, mode);
  const add = (m: MenuItem, d: number) => setCart((c) => ({ ...c, [m.id]: Math.max(0, (c[m.id] ?? 0) + d) }));
  const sections = (['Mains', 'Sides', 'Drinks'] as const).map((s) => ({ s, items: menu.filter((m) => m.section === s) })).filter((x) => x.items.length);

  if (step === 'sent') {
    return (
      <div className="flex min-h-dvh flex-col px-5 pt-16 pb-6 lg:px-6">
        <div className="flex-1 animate-rise">
          <span className="flex size-16 items-center justify-center rounded-full bg-olive text-paper">
            <Icon name="check" size={32} strokeWidth={2.4} />
          </span>
          <h1 className="mt-6 font-display text-display font-semibold">Order placed</h1>
          <p className="mt-2 text-body text-ink-soft">
            {place.name} · {mode === 'pickup' ? 'Pickup in about 20 minutes' : 'Delivery in about 35 minutes'}
          </p>
          <ol className="mt-8 flex flex-col gap-4">
            {['Sent to the restaurant', 'Being made', mode === 'pickup' ? 'Ready for pickup' : 'On the way'].map((s, i) => (
              <li key={s} className="flex items-center gap-3">
                <span className={cx('size-3 rounded-full', i === 0 ? 'bg-olive' : 'border-[1.5px] border-line-strong')} />
                <span className={cx('text-body', i === 0 ? 'font-semibold' : 'text-muted')}>{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-8 rounded-md bg-sunken p-3 text-small text-ink-soft">This is a demo order. Nothing was charged and nothing was sent to {place.name}.</p>
        </div>
        <Button onClick={() => goBack()} className="w-full">
          Done
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center border-b border-line px-3 py-2">
        <button type="button" onClick={() => (step === 'checkout' ? setStep('menu') : goBack())} aria-label="Back" className="press flex size-11 items-center justify-center rounded-full hover:bg-sunken">
          <Icon name="chevronLeft" size={24} />
        </button>
        <h1 className="flex-1 truncate text-center text-heading font-semibold">{step === 'checkout' ? 'Checkout' : `Order from ${place.name}`}</h1>
        <span className="size-11" />
      </header>

      {step === 'menu' ? (
        <div className="flex-1 pb-32">
          <div className="border-b border-line px-5 lg:px-6">
            <Tabs value={mode} onChange={setMode} options={[{ key: 'pickup', label: 'Pickup' }, { key: 'delivery', label: 'Delivery' }]} />
          </div>
          <p className="mx-5 mt-4 rounded-md bg-sunken p-3 text-small text-ink-soft lg:mx-6">Sample menu with placeholder prices. Ordering in Sufra is a demo in this build.</p>
          {sections.map(({ s, items }) => (
            <section key={s} className="mt-6">
              <h2 className="eyebrow px-5 text-muted lg:px-6">{s}</h2>
              <ul className="mt-1">
                {items.map((m, i) => {
                  const q = cart[m.id] ?? 0;
                  return (
                    <li key={m.id}>
                      {i > 0 && <div className="mx-5 h-px bg-line lg:mx-6" />}
                      <div className="flex items-center gap-3 px-5 py-3 lg:px-6">
                        <div className="min-w-0 flex-1">
                          <p className="text-body font-semibold">{m.name}</p>
                          <p className="text-small text-ink-soft tabular-nums">{money(m.price)}</p>
                        </div>
                        {q > 0 ? (
                          <div className="flex items-center gap-1 rounded-full border border-line-strong bg-card">
                            <button type="button" onClick={() => add(m, -1)} aria-label={`Remove one ${m.name}`} className="press flex size-11 items-center justify-center rounded-full text-heading">
                              −
                            </button>
                            <span key={q} className="w-5 animate-pop text-center text-body font-semibold tabular-nums">
                              {q}
                            </span>
                            <button type="button" onClick={() => add(m, 1)} aria-label={`Add another ${m.name}`} className="press flex size-11 items-center justify-center rounded-full">
                              <Icon name="plus" size={18} strokeWidth={2.2} />
                            </button>
                          </div>
                        ) : (
                          <button type="button" onClick={() => add(m, 1)} aria-label={`Add ${m.name}`} className="press flex h-11 items-center gap-1 rounded-full border border-line-strong bg-card px-4 text-small font-semibold hover:border-ink-soft">
                            <Icon name="plus" size={16} strokeWidth={2.2} />
                            Add
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          <section className="mx-5 mt-8 border-t border-line pt-4 lg:mx-6">
            <h2 className="eyebrow text-muted">Or order through</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {orderLinks(place).map((l) => (
                <a key={l.label} href={l.url} target="_blank" rel="noreferrer" className="press flex h-11 items-center rounded-md border border-line-strong bg-card px-4 text-small font-semibold hover:border-ink-soft">
                  {l.label}
                </a>
              ))}
            </div>
            <p className="mt-2 text-caption text-muted">These open a search on each service. We haven’t checked that every place is listed there.</p>
          </section>
        </div>
      ) : (
        <div className="flex-1 px-5 pt-4 pb-32 lg:px-6">
          <p className="text-small text-ink-soft">
            {mode === 'pickup' ? 'Pickup' : 'Delivery'} · {place.name}
          </p>
          <ul className="mt-3 flex flex-col gap-2">
            {lines.map((l) => (
              <li key={l.id} className="flex text-body">
                <span className="w-8 font-semibold tabular-nums">{l.qty}×</span>
                <span className="flex-1">{l.name}</span>
                <span className="tabular-nums">{money(l.price * l.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 flex flex-col gap-1 border-t border-line pt-3 text-small">
            <Row label="Subtotal" value={money(t.subtotal)} />
            <Row label="Service fee" value={money(t.service)} />
            {mode === 'delivery' && <Row label="Delivery" value={money(t.delivery)} />}
            <Row label="Total" value={money(t.total)} strong />
          </dl>
          <label className="mt-5 block">
            <span className="eyebrow mb-2 block text-muted">Note for the restaurant</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Extra garlic sauce, no onions…" className="h-11 w-full rounded-md border border-line-strong bg-card px-3 text-body placeholder:text-muted focus:border-maroon focus:outline-none" />
          </label>
          <div className="mt-5 rounded-md border border-line bg-card p-3 text-small">
            <p className="font-semibold">{mode === 'pickup' ? `Pickup for ${me.name.split(' ')[0]}` : 'Deliver to USC campus'}</p>
            <p className="text-ink-soft">{mode === 'pickup' ? place.address : 'Demo address'} · ASAP</p>
          </div>
          <p className="mt-3 text-caption text-muted">Demo checkout: no payment is taken and the order isn’t sent.</p>
        </div>
      )}

      {count > 0 && (
        <div className="sticky bottom-0 border-t border-line bg-paper px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:px-6">
          {step === 'menu' ? (
            <Button onClick={() => setStep('checkout')} className="w-full justify-between">
              <span>
                View cart · {count} {count === 1 ? 'item' : 'items'}
              </span>
              <span className="tabular-nums">{money(t.subtotal)}</span>
            </Button>
          ) : (
            <Button onClick={() => setStep('sent')} className="w-full justify-between">
              <span>Place order</span>
              <span className="tabular-nums">{money(t.total)}</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cx('flex', strong ? 'mt-1 text-body font-semibold' : 'text-ink-soft')}>
      <dt className="flex-1">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <OrderPage />
    </Suspense>
  );
}
