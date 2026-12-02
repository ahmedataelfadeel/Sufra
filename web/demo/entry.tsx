import type { JSX } from 'react';
import { createRoot } from 'react-dom/client';

import { Shell } from '@/components/Shell';
import { StoreProvider } from '@/lib/store';
import Explore from '@/app/explore/page';
import Friends from '@/app/friends/page';
import Lists from '@/app/lists/page';
import Me from '@/app/me/page';
import Order from '@/app/order/page';
import Feed from '@/app/page';
import Post from '@/app/post/page';
import Rate from '@/app/rate/page';
import Recap from '@/app/recap/page';
import Restaurant from '@/app/restaurant/page';
import User from '@/app/user/page';
import Welcome from '@/app/welcome/page';

import { MemoryRouter, useNav } from './shims/router';

const routes: Record<string, () => JSX.Element> = {
  '/': Feed, '/explore/': Explore, '/friends/': Friends, '/lists/': Lists, '/me/': Me, '/order/': Order,
  '/post/': Post, '/rate/': Rate, '/recap/': Recap, '/restaurant/': Restaurant, '/user/': User, '/welcome/': Welcome,
};

function Screen() {
  const { url } = useNav();
  const path = url.split('?')[0];
  const Page = routes[path] ?? Feed;
  return <Page key={url} />;
}

createRoot(document.getElementById('root')!).render(
  <MemoryRouter>
    <StoreProvider>
      <Shell>
        <Screen />
      </Shell>
    </StoreProvider>
  </MemoryRouter>,
);
