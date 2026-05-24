import React, { useState } from 'react';
import { LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ControlButton } from '../components/ControlButton';
import { GlassCard } from '../components/GlassCard';
import { JoystickPad } from '../components/JoystickPad';
import { StatusBadge } from '../components/StatusBadge';
import { useRobotControl } from '../hooks/useRobotControl';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { MovementMode, RobotCommand } from '../types/robot';

const modes: Array<{ key: MovementMode; label: string }> = [
  { key: 'manual', label: '手动模式' },
  { key: 'voice', label: '语音模式' },
  { key: 'patrol', label: '自动巡逻' },
  { key: 'follow', label: '跟随模式' }
];

export function ControlScreen() {
  const [speed, setSpeed] = useState(55);
  const [sliderWidth, setSliderWidth] = useState(1);
  const { executeCommand, emergencyStop, setMovementMode, mode } = useRobotControl();

  const runCommand = (command: RobotCommand) => {
    executeCommand(command, speed / 100);
  };

  const handleSliderPress = (locationX: number) => {
    const next = Math.round(Math.max(0, Math.min(1, locationX / sliderWidth)) * 100);
    setSpeed(next);
  };

  return (
    <LinearGradient colors={[colors.background, '#FFFFFF', '#F7F8FA'] as const} style={styles.root}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View>
              <Text style={styles.kicker}>运动控制</Text>
              <Text style={styles.title}>控制页</Text>
            </View>
            <StatusBadge label={`${speed}% 速度`} tone="cyan" />
          </View>

          <GlassCard style={styles.panel} glow>
            <Text style={styles.sectionTitle}>虚拟摇杆</Text>
            <JoystickPad onDirection={runCommand} />
          </GlassCard>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>方向控制</Text>
            <View style={styles.buttonGrid}>
              <ControlButton label="前进" icon="↑" onPress={() => runCommand('forward')} />
              <ControlButton label="后退" icon="↓" onPress={() => runCommand('backward')} />
            </View>
            <View style={styles.buttonGrid}>
              <ControlButton label="左转" icon="←" variant="secondary" onPress={() => runCommand('left')} />
              <ControlButton label="右转" icon="→" variant="secondary" onPress={() => runCommand('right')} />
            </View>
            <View style={styles.buttonGrid}>
              <ControlButton label="停止" icon="■" variant="stop" onPress={() => runCommand('stop')} />
              <ControlButton label="急停" icon="!" variant="danger" onPress={emergencyStop} />
            </View>
          </GlassCard>

          <GlassCard style={styles.panel}>
            <View style={styles.sectionHeaderInline}>
              <Text style={styles.sectionTitle}>速度滑块</Text>
              <Text style={styles.speedValue}>{speed}%</Text>
            </View>
            <Pressable
              style={styles.sliderTrack}
              onLayout={(event: LayoutChangeEvent) => setSliderWidth(event.nativeEvent.layout.width)}
              onPress={(event) => handleSliderPress(event.nativeEvent.locationX)}
            >
              <View style={[styles.sliderFill, { width: `${speed}%` }]} />
              <View style={[styles.sliderThumb, { left: `${speed}%` }]} />
            </Pressable>
            <View style={styles.sliderLabels}>
              <Text style={styles.muted}>0%</Text>
              <Text style={styles.muted}>100%</Text>
            </View>
          </GlassCard>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>运动模式</Text>
            <View style={styles.modeGrid}>
              {modes.map((item) => (
                <Pressable
                  key={item.key}
                  onPress={() => setMovementMode(item.key)}
                  style={[styles.modeButton, mode === item.key && styles.modeButtonActive]}
                >
                  <Text style={[styles.modeText, mode === item.key && styles.modeTextActive]}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  content: {
    padding: 18,
    paddingBottom: 28,
    gap: 16
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  kicker: {
    color: colors.cyan,
    fontSize: 11,
    fontWeight: '900'
  },
  title: {
    ...typography.title,
    color: colors.text
  },
  panel: {
    marginTop: 2
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text,
    marginBottom: 14
  },
  sectionHeaderInline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  buttonGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12
  },
  speedValue: {
    color: colors.green,
    fontSize: 22,
    fontWeight: '900'
  },
  sliderTrack: {
    height: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(15,23,42,0.08)',
    overflow: 'visible',
    justifyContent: 'center'
  },
  sliderFill: {
    height: 18,
    borderRadius: 999,
    backgroundColor: colors.cyan
  },
  sliderThumb: {
    position: 'absolute',
    width: 30,
    height: 30,
    marginLeft: -15,
    borderRadius: 15,
    backgroundColor: colors.text,
    borderWidth: 4,
    borderColor: colors.blue
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12
  },
  muted: {
    color: colors.muted,
    fontWeight: '800'
  },
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  modeButton: {
    width: '48%',
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.08)'
  },
  modeButtonActive: {
    backgroundColor: 'rgba(47,107,255,0.08)',
    borderColor: 'rgba(47,107,255,0.22)'
  },
  modeText: {
    color: colors.muted,
    fontWeight: '900'
  },
  modeTextActive: {
    color: colors.text
  }
});
