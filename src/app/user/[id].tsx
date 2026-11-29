import { useLocalSearchParams } from 'expo-router';

import { Profile } from '../../components/Profile';

export default function UserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Profile userId={id} back />;
}
