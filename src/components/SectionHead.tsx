import type { ReactNode } from 'react';
import { View } from 'react-native';

import { PAD } from '../theme';
import { T } from './ui';

/** "YOUR LISTS" style section label with an optional action on the right. */
export function SectionHead({ title, right, inset = PAD }: { title: string; right?: ReactNode; inset?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: inset, marginTop: 18, marginBottom: 4 }}>
      <T v="title" style={{ flex: 1 }}>{title}</T>
      {right}
    </View>
  );
}
