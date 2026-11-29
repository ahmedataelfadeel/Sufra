'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { Profile } from '@/components/Profile';

function UserPage() {
  const id = useSearchParams().get('id') ?? '';
  return <Profile userId={id} back />;
}

export default function Page() {
  return (
    <Suspense>
      <UserPage />
    </Suspense>
  );
}
