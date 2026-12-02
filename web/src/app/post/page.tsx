'use client';

import { timeAgo } from '@data/queries';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { FeedCard } from '@/components/FeedCard';
import { Icon } from '@/components/Icon';
import { Avatar, href } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useBack } from '@/lib/back';

function PostPage() {
  const id = useSearchParams().get('id') ?? '';
  const router = useRouter();
  const goBack = useBack();
  const { ratings, user, me, comment } = useStore();
  const [draft, setDraft] = useState('');
  const rating = ratings.find((r) => r.id === id);
  if (!rating) return <p className="p-6 text-body">This post is gone.</p>;

  const send = () => {
    if (!draft.trim()) return;
    comment(rating.id, draft.trim());
    setDraft('');
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center border-b border-line px-3 py-2">
        <button type="button" onClick={() => goBack()} aria-label="Back" className="press flex size-11 items-center justify-center rounded-full hover:bg-sunken">
          <Icon name="chevronLeft" size={24} />
        </button>
        <h1 className="flex-1 text-center text-heading font-semibold">Post</h1>
        <span className="size-11" />
      </header>
      <div className="flex-1">
        <FeedCard rating={rating} showArt />
        <section className="border-t border-line px-5 pt-4 lg:px-6">
          <h2 className="eyebrow text-muted">{rating.comments.length === 1 ? '1 comment' : `${rating.comments.length} comments`}</h2>
          <ul className="mt-2 flex flex-col gap-4 pb-6">
            {rating.comments.map((c) => {
              const u = user(c.userId);
              if (!u) return null;
              return (
                <li key={c.id} className="flex gap-3">
                  <Link href={href.user(u.id)} aria-label={u.name}>
                    <Avatar user={u} size={32} />
                  </Link>
                  <div>
                    <p className="text-body">
                      <span className="font-semibold">{u.id === me.id ? 'You' : u.name.split(' ')[0]}</span>{' '}
                      <span className="text-caption font-medium text-muted">{timeAgo(c.createdAt)}</span>
                    </p>
                    <p className="text-body">{c.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <form
        className="sticky bottom-0 flex items-center gap-3 border-t border-line bg-paper px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:px-6"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <Avatar user={me} size={32} />
        <label className="flex-1">
          <span className="sr-only">Add a comment</span>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={300} placeholder="Add a comment" className="h-11 w-full rounded-full bg-sunken px-4 text-body placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-maroon/40" />
        </label>
        <button type="submit" aria-label="Send" disabled={!draft.trim()} className="press flex size-11 items-center justify-center rounded-full text-maroon disabled:text-faint">
          <Icon name="send" size={22} />
        </button>
      </form>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <PostPage />
    </Suspense>
  );
}
