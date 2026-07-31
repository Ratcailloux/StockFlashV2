import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';

import { StoreProvider } from './src/context/StoreContext';
import { ChaletProvider } from './src/context/ChaletContext';
import CommandeGroupScreen from './src/screens/CommandeGroupScreen';
import ChaletPresentScreen from './src/screens/ChaletPresentScreen';

const Tab = createBottomTabNavigator();

const ICONS = {
  Commande: '🧾',
  Chalets: '🏔️',
};

const TAB_LABELS = {
  Commande: 'Commande',
  Chalets: 'Chalet présent',
};

// React Navigation v7 exige un objet "fonts" complet dans le thème (utilisé
// notamment par les libellés d'onglets). On part de DarkTheme pour l'avoir
// automatiquement, et on ne remplace que les couleurs.
const navTheme = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: '#2f6fed',
    background: '#0f1115',
    card: '#12141a',
    text: '#ffffff',
    border: '#2a2e37',
    notification: '#2f6fed',
  },
};

// initialMetrics est fourni automatiquement par `initialWindowMetrics` sur un
// vrai appareil (évite un écran vide le temps que les insets natifs arrivent).
// Le prop reste surchageable, ce qui permet aussi de tester l'app avec des
// métriques fixes (utilisé par les tests automatisés du dossier __tests__).
export default function App({ initialMetrics = initialWindowMetrics }) {
  return (
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <StoreProvider>
        <ChaletProvider>
          <NavigationContainer theme={navTheme}>
            <StatusBar style="light" />
            <Tab.Navigator
              screenOptions={({ route }) => ({
                headerShown: false,
                tabBarActiveTintColor: '#2f6fed',
                tabBarInactiveTintColor: '#8b909a',
                tabBarStyle: { backgroundColor: '#12141a', borderTopColor: '#2a2e37' },
                tabBarLabel: TAB_LABELS[route.name],
                tabBarIcon: () => <Text style={{ fontSize: 20 }}>{ICONS[route.name]}</Text>,
              })}
            >
              <Tab.Screen name="Commande" component={CommandeGroupScreen} />
              <Tab.Screen name="Chalets" component={ChaletPresentScreen} />
            </Tab.Navigator>
          </NavigationContainer>
        </ChaletProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
