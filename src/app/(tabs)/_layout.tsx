import { Tabs } from 'expo-router';
import React from 'react';
import { FloatingTabBar } from '@/shared/components/FloatingTabBar';
import { useDesignTokens } from '@/shared/constants/theme';

export default function TabsLayout() {
  const tokens = useDesignTokens();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        sceneStyle: { backgroundColor: tokens.canvas },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="flows" options={{ title: 'Recordings' }} />
      <Tabs.Screen name="runs" options={{ title: 'History' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
