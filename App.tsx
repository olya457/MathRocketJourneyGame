import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackNavigationOptions } from '@react-navigation/native-stack';

import LoaderScreen from './src/screens/LoaderScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import MainScreen from './src/screens/MainScreen';
import SpeedGameScreen from './src/screens/SpeedGameScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import LevelsScreen from './src/screens/LevelsScreen';
import GameLevelScreen from './src/screens/GameLevelScreen';

export type RootStackParamList = {
  Loader: undefined;
  Onboarding: undefined;
  Main: undefined;
  Levels: undefined;
  GameLevel: { level: number };
  SpeedGame: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const screenOptions: NativeStackNavigationOptions = {
  headerShown: false,
  animation: 'fade',
};

export default function App() {
  const theme = {
    ...DefaultTheme,
    colors: { ...DefaultTheme.colors, background: '#000' },
  };

  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator initialRouteName="Loader" screenOptions={screenOptions}>
        <Stack.Screen name="Loader" component={LoaderScreen} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="Main" component={MainScreen} />
        <Stack.Screen name="Levels" component={LevelsScreen} />
        <Stack.Screen name="GameLevel" component={GameLevelScreen} />
        <Stack.Screen name="SpeedGame" component={SpeedGameScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}