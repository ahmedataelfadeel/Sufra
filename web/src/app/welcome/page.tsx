'use client';

import { OPEN_PREFS, TRUST_OPTIONS, visibleFor } from '@data/queries';
import type { HalalPrefs, TrustSource } from '@data/types';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState, type ReactNode } from 'react';

import { Icon } from '@/components/Icon';
import { Button, cx } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useBack } from '@/lib/back';

/**
 * The halal-standard questionnaire. One question a screen, answers you can change later from
 * your profile. Every requirement is optional: "any halal" is a valid standard.
 */
function Welcome() {
  const router = useRouter();
  const goBack = useBack();
  const editing = useSearchParams().get('edit') === '1';
  const { prefs, setPrefs, restaurants } = useStore();
  const [p, setP] = useState<HalalPrefs>(prefs ?? OPEN_PREFS);
  const [step, setStep] = useState(editing ? 1 : 0);
  const set = (patch: Partial<HalalPrefs>) => setP((x) => ({ ...x, ...patch }));
  const count = useMemo(() => restaurants.filter((r) => visibleFor(r, p)).length, [restaurants, p]);

  const finish = () => {
    setPrefs(p);
    if (editing) goBack();
    else router.replace('/');
  };

  const steps: { title: string; body?: string; content: ReactNode; canNext?: boolean }[] = [
    {
      title: 'Halal means different things to different people.',
      body: 'Tell us your standard once and Sufra only shows you places that fit it. It takes a minute, and you can change it any time.',
      content: null,
    },
    {
      title: 'How strict are you on meat?',
      content: (
        <>
          <Group label="Meat">
            <Choice on={!p.zabihaOnly} onClick={() => set({ zabihaOnly: false })} title="Any halal meat" detail="Zabiha or general halal are both fine." />
            <Choice on={p.zabihaOnly} onClick={() => set({ zabihaOnly: true })} title="Zabiha only" detail="Slaughtered by a Muslim with the name of Allah." />
          </Group>
          <Group label="Slaughter">
            <Choice on={!p.handSlaughterOnly} onClick={() => set({ handSlaughterOnly: false })} title="Hand or machine" />
            <Choice on={p.handSlaughterOnly} onClick={() => set({ handSlaughterOnly: true })} title="Hand-slaughtered only" />
          </Group>
        </>
      ),
    },
    {
      title: 'What can be on the menu?',
      body: 'Some places serve halal meat alongside pork or wine.',
      content: (
        <>
          <Group label="Pork">
            <Choice on={p.noPork} onClick={() => set({ noPork: true })} title="Skip places that serve pork" />
            <Choice on={!p.noPork} onClick={() => set({ noPork: false })} title="Fine if they serve pork" detail="As long as my food is halal." />
          </Group>
          <Group label="Alcohol and wine">
            <Choice on={p.noAlcohol} onClick={() => set({ noAlcohol: true })} title="Skip places that serve alcohol or wine" />
            <Choice on={!p.noAlcohol} onClick={() => set({ noAlcohol: false })} title="Fine if they serve alcohol or wine" />
          </Group>
        </>
      ),
    },
    {
      title: 'What about the kitchen?',
      body: 'Cross-contamination is when halal food shares grills, fryers or utensils with non-halal food.',
      content: (
        <Group label="Cross-contamination">
          <Choice on={p.noCrossContamination} onClick={() => set({ noCrossContamination: true })} title="Avoid it" detail="Halal food must be cooked separately." />
          <Choice on={!p.noCrossContamination} onClick={() => set({ noCrossContamination: false })} title="Not a dealbreaker" />
        </Group>
      ),
    },
    {
      title: 'Whose word do you trust?',
      body: 'Places are only shown when their halal status comes from a source you pick.',
      canNext: p.trust.length > 0,
      content: (
        <Group label="Trusted sources">
          {TRUST_OPTIONS.map((t) => {
            const on = p.trust.includes(t.key);
            return (
              <Choice
                key={t.key}
                multi
                on={on}
                onClick={() => set({ trust: on ? p.trust.filter((k) => k !== t.key) : ([...p.trust, t.key] as TrustSource[]) })}
                title={t.label}
                detail={t.detail}
              />
            );
          })}
        </Group>
      ),
    },
    {
      title: 'When something isn’t confirmed yet?',
      body: 'We only mark facts we’ve confirmed. For most places some details are still unknown.',
      content: (
        <Group label="Unconfirmed details">
          <Choice on={!p.strict} onClick={() => set({ strict: false })} title="Show the place, marked “Not confirmed yet”" detail="Recommended while we fill in the details." />
          <Choice on={p.strict} onClick={() => set({ strict: true })} title="Hide it until it’s confirmed" />
        </Group>
      ),
    },
  ];
  const last = step === steps.length - 1;
  const s = steps[step];

  return (
    <div className="flex min-h-dvh flex-col px-5 pt-4 pb-6 lg:px-8 lg:pt-8">
      <div className="flex items-center gap-3">
        {step > 0 ? (
          <button type="button" onClick={() => setStep(step - 1)} aria-label="Back" className="press -ml-2 flex size-11 items-center justify-center rounded-full hover:bg-sunken">
            <Icon name="chevronLeft" size={24} />
          </button>
        ) : (
          <span className="font-display text-title font-bold text-maroon">Sufra</span>
        )}
        <div className="flex flex-1 gap-1" aria-hidden="true">
          {steps.map((_, k) => (
            <span key={k} className={cx('h-1 flex-1 rounded-full transition-colors duration-200 ease-out', k <= step ? 'bg-maroon' : 'bg-line')} />
          ))}
        </div>
        {editing && (
          <button type="button" onClick={() => goBack()} aria-label="Close" className="press -mr-2 flex size-11 items-center justify-center rounded-full hover:bg-sunken">
            <Icon name="close" size={22} />
          </button>
        )}
      </div>

      <div key={step} className="flex-1 animate-rise pt-8">
        {step === 0 && <p className="eyebrow text-maroon">Your halal standard</p>}
        <h1 className={cx('font-display font-semibold text-balance', step === 0 ? 'mt-2 text-poster tracking-[-1.5px]' : 'text-display tracking-[-0.6px]')}>{s.title}</h1>
        {s.body && <p className="mt-3 text-body text-ink-soft">{s.body}</p>}
        <div className="mt-6 flex flex-col gap-6">{s.content}</div>
      </div>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper px-5 pt-4 lg:-mx-8 lg:px-8">
        {step > 0 && (
          <p className="mb-3 text-center text-small text-ink-soft" aria-live="polite">
            <span className="font-semibold text-ink">{count.toLocaleString('en-US')}</span> of {restaurants.length.toLocaleString('en-US')} places fit so far
          </p>
        )}
        <Button className="w-full" disabled={s.canNext === false} onClick={() => (last ? finish() : setStep(step + 1))}>
          {step === 0 ? 'Set my standard' : last ? 'Show me places' : 'Next'}
        </Button>
        {step === 0 && !editing && (
          <button type="button" onClick={() => { setPrefs(OPEN_PREFS); router.replace('/'); }} className="mt-2 h-11 w-full text-small font-semibold text-ink-soft hover:text-ink">
            Skip for now
          </button>
        )}
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="eyebrow mb-2 text-muted">{label}</legend>
      <div className="flex flex-col gap-2">{children}</div>
    </fieldset>
  );
}

function Choice({ on, onClick, title, detail, multi }: { on: boolean; onClick: () => void; title: string; detail?: string; multi?: boolean }) {
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={on}
      onClick={onClick}
      className={cx('press flex min-h-14 items-center gap-3 rounded-md border px-4 py-3 text-left', on ? 'border-maroon bg-maroon-tint' : 'border-line-strong bg-card hover:border-ink-soft')}
    >
      <span
        className={cx(
          'flex size-6 shrink-0 items-center justify-center border-[1.5px] transition-colors duration-150 ease-out',
          multi ? 'rounded-sm' : 'rounded-full',
          on ? 'border-maroon bg-maroon text-white' : 'border-line-strong bg-card',
        )}
        aria-hidden="true"
      >
        {on && <Icon name="check" size={16} strokeWidth={2.4} />}
      </span>
      <span>
        <span className="block text-body font-semibold">{title}</span>
        {detail && <span className="block text-small text-ink-soft">{detail}</span>}
      </span>
    </button>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Welcome />
    </Suspense>
  );
}
