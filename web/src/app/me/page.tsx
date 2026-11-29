'use client';

import { Profile } from '@/components/Profile';
import { useStore } from '@/lib/store';

export default function Me() {
  const { me } = useStore();
  return <Profile userId={me.id} />;
}
