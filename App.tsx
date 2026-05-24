import React from 'react';
import { View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CameraScreen } from './src/screens/CameraScreen';
import { ControlScreen } from './src/screens/ControlScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { MapScreen } from './src/screens/MapScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { StatusScreen } from './src/screens/StatusScreen';
import { VoiceScreen } from './src/screens/VoiceScreen';
import { RobotProvider } from './src/hooks/RobotProvider';
import { colors } from './src/theme/colors';

export type RootTabParamList = {
  Dashboard: undefined;
  Control: undefined;
  Camera: undefined;
  Map: undefined;
  Voice: undefined;
  Status: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

const tabLabels: Record<keyof RootTabParamList, string> = {
  Dashboard: '首页',
  Control: '控制',
  Camera: '摄像头',
  Map: '建图',
  Voice: '语音',
  Status: '状态',
  Settings: '设置'
};

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    card: colors.panel,
    border: colors.border,
    primary: colors.blue,
    text: colors.text
  }
};

export default function App() {
  return (
    <SafeAreaProvider>
      <RobotProvider>
        <NavigationContainer theme={navTheme}>
          <StatusBar style="dark" />
          <Tab.Navigator
            screenOptions={{
              headerShown: false,
              tabBarActiveTintColor: colors.blue,
              tabBarInactiveTintColor: colors.muted,
              tabBarHideOnKeyboard: true,
              tabBarStyle: {
                height: 72,
                borderTopWidth: 0,
                borderRadius: 24,
                backgroundColor: 'rgba(255,255,255,0.92)',
                marginHorizontal: 14,
                marginBottom: 10,
                paddingTop: 8,
                paddingBottom: 10,
                shadowColor: '#101828',
                shadowOpacity: 0.08,
                shadowRadius: 24,
                shadowOffset: { width: 0, height: 8 },
                elevation: 8
              },
              tabBarLabelStyle: {
                fontSize: 11,
                fontWeight: '700'
              },
              tabBarIcon: ({ color, focused }) => (
                <View
                  style={{
                    width: 30,
                    height: 26,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 13,
                    backgroundColor: focused ? 'rgba(47, 107, 255, 0.08)' : 'transparent'
                  }}
                >
                  <View
                    style={{
                      width: focused ? 8 : 6,
                      height: focused ? 8 : 6,
                      borderRadius: 999,
                      backgroundColor: color
                    }}
                  />
                </View>
              )
            }}
          >
            <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ tabBarLabel: tabLabels.Dashboard }} />
            <Tab.Screen name="Control" component={ControlScreen} options={{ tabBarLabel: tabLabels.Control }} />
            <Tab.Screen name="Camera" component={CameraScreen} options={{ tabBarLabel: tabLabels.Camera }} />
            <Tab.Screen name="Map" component={MapScreen} options={{ tabBarLabel: tabLabels.Map }} />
            <Tab.Screen name="Voice" component={VoiceScreen} options={{ tabBarLabel: tabLabels.Voice }} />
            <Tab.Screen name="Status" component={StatusScreen} options={{ tabBarLabel: tabLabels.Status }} />
            <Tab.Screen name="Settings" component={SettingsScreen} options={{ tabBarLabel: tabLabels.Settings }} />
          </Tab.Navigator>
        </NavigationContainer>
      </RobotProvider>
    </SafeAreaProvider>
  );
}
