import { ScreenContent } from 'components/ScreenContent';
import { StatusBar } from 'expo-status-bar';
import HealthScreen from './screens/HealthScreen';

import './global.css';

export default function App() {
  return (
    <>
      <ScreenContent title="Health" path="screens/HealthScreen.tsx">
        <HealthScreen />
      </ScreenContent>
      <StatusBar style="auto" />
    </>
  );
}
