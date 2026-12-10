import { Tabs } from 'expo-router';
import React from 'react';
import { FloatingTabBar } from '@/components/navigation/FloatingTabBar';
import { useDesignTokens } from '@/constants/theme';

export default function TabsLayout() {
  const tokens = useDesignTokens();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: tokens.canvas },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="flows" options={{ title: 'Flows' }} />
      <Tabs.Screen name="analytics" options={{ title: 'Insights' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
