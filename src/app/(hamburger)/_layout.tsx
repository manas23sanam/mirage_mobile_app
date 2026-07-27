import { Stack } from 'expo-router';
import GlobalHeader from '../../components/GlobalHeader';

export default function HamburgerLayout() {
  return (
    <Stack
      screenOptions={{
        header: () => <GlobalHeader />,
        contentStyle: { backgroundColor: '#000' }
      }}
    />
  );
}
