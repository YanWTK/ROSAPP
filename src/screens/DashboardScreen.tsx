import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CameraPlaceholder } from '../components/CameraPlaceholder';
import { ControlButton } from '../components/ControlButton';
import { GlassCard } from '../components/GlassCard';
import { MetricCard } from '../components/MetricCard';
import { StatusBadge } from '../components/StatusBadge';
import { useRobotConnection } from '../hooks/useRobotConnection';
import { useRobotControl } from '../hooks/useRobotControl';
import { useRobotStatus } from '../hooks/useRobotStatus';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

export function DashboardScreen() {
  const { connected, connecting, connect, disconnect } = useRobotConnection();
  const { executeCommand, emergencyStop } = useRobotControl();
  const { status, recentCommands } = useRobotStatus();

  return (
    <LinearGradient colors={[colors.background, colors.background2, '#FFFFFF'] as const} style={styles.root}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View>
              <Text style={styles.kicker}>机器人控制中台</Text>
              <Text style={styles.title}>小瓜助手</Text>
            </View>
            <Pressable
              onPress={connected ? disconnect : connect}
              style={[styles.connectButton, connected && styles.connectedButton]}
            >
              <Text style={styles.connectText}>{connecting ? '连接中' : connected ? '断开' : '连接'}</Text>
            </Pressable>
          </View>

          <View style={styles.badgeRow}>
            <StatusBadge label={connected ? '机器人在线' : '机器人离线'} active={connected} tone={connected ? 'green' : 'red'} />
            <StatusBadge
              label={status.emergencyTriggered ? '急停已触发' : '系统待命'}
              active
              tone={status.emergencyTriggered ? 'red' : 'cyan'}
            />
          </View>

          <View style={styles.metricsGrid}>
            <MetricCard label="电量" value={`${status.battery}%`} accent={colors.green} progress={status.battery} />
            <MetricCard label="Wi-Fi" value={`${status.wifi}%`} accent={colors.cyan} progress={status.wifi} />
            <MetricCard label="延迟" value={`${status.latency} ms`} accent={colors.yellow} />
            <MetricCard label="运行模式" value={modeLabel(status.mode)} accent={colors.violet} />
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>摄像头预览</Text>
            <Text style={styles.sectionMeta}>
              {status.resolution} · {status.fps} FPS
            </Text>
          </View>
          <CameraPlaceholder />

          <GlassCard style={styles.panel} glow>
            <View style={styles.sectionHeaderInline}>
              <Text style={styles.sectionTitle}>快捷控制</Text>
              <Text style={styles.sectionMeta}>模拟 /cmd_vel</Text>
            </View>
            <View style={styles.buttonGrid}>
              <ControlButton label="前进" icon="↑" onPress={() => executeCommand('forward')} />
              <ControlButton label="后退" icon="↓" onPress={() => executeCommand('backward')} />
            </View>
            <View style={styles.buttonGrid}>
              <ControlButton label="左转" icon="←" variant="secondary" onPress={() => executeCommand('left')} />
              <ControlButton label="右转" icon="→" variant="secondary" onPress={() => executeCommand('right')} />
            </View>
            <View style={styles.buttonGrid}>
              <ControlButton label="停止" icon="■" variant="stop" onPress={() => executeCommand('stop')} />
              <ControlButton label="急停" icon="!" variant="danger" onPress={emergencyStop} />
            </View>
          </GlassCard>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>最近指令</Text>
            {recentCommands.map((item) => (
              <View key={item.id} style={styles.commandRow}>
                <View style={styles.commandDot} />
                <Text style={styles.commandText}>{item.label}</Text>
                <Text style={styles.commandTime}>{formatTime(item.createdAt)}</Text>
              </View>
            ))}
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function modeLabel(mode: string) {
  const labels: Record<string, string> = {
    manual: '手动',
    voice: '语音',
    patrol: '巡逻',
    follow: '跟随'
  };
  return labels[mode] ?? mode;
}

function formatTime(date: Date) {
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  root: {
    flex: 1
  },
  safe: {
    flex: 1
  },
  content: {
    padding: 18,
    paddingBottom: 28,
    gap: 16
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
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
  connectButton: {
    minWidth: 84,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(47,107,255,0.08)',
    borderWidth: 1,
    borderColor: colors.border
  },
  connectedButton: {
    backgroundColor: 'rgba(18,183,106,0.10)',
    borderColor: 'rgba(18,183,106,0.24)'
  },
  connectText: {
    color: colors.text,
    fontWeight: '900'
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2
  },
  sectionHeaderInline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text
  },
  sectionMeta: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800'
  },
  panel: {
    marginTop: 2
  },
  buttonGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12
  },
  commandRow: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(15,23,42,0.06)'
  },
  commandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.green,
    marginRight: 10
  },
  commandText: {
    flex: 1,
    color: colors.text,
    fontWeight: '800'
  },
  commandTime: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700'
  }
});
