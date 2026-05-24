import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassCard } from '../components/GlassCard';
import { MetricCard } from '../components/MetricCard';
import { StatusBadge } from '../components/StatusBadge';
import { useRobotConnection } from '../hooks/useRobotConnection';
import { useRobotStatus } from '../hooks/useRobotStatus';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

export function StatusScreen() {
  const { topics } = useRobotConnection();
  const { status } = useRobotStatus();

  return (
    <LinearGradient colors={[colors.background, '#FFFFFF', '#F7F8FA'] as const} style={styles.root}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View>
              <Text style={styles.kicker}>机器人状态</Text>
              <Text style={styles.title}>状态页</Text>
            </View>
            <StatusBadge
              label={status.rosConnected ? 'ROS 已连接' : 'ROS 未连接'}
              active={status.rosConnected}
              tone={status.rosConnected ? 'green' : 'red'}
            />
          </View>

          <GlassCard style={styles.panel} glow>
            <Text style={styles.sectionTitle}>机器人概况</Text>
            <View style={styles.statusGrid}>
              <StatusLine label="在线状态" value={status.online ? '在线' : '离线'} tone={status.online ? colors.green : colors.red} />
              <StatusLine label="电机状态" value={status.motorStatus} tone={status.emergencyTriggered ? colors.red : colors.green} />
              <StatusLine label="传感器状态" value={status.sensorStatus} tone={status.sensorStatus.includes('异常') ? colors.red : colors.green} />
              <StatusLine label="安全状态" value={status.emergencyTriggered ? '急停已触发' : '正常'} tone={status.emergencyTriggered ? colors.red : colors.green} />
            </View>
          </GlassCard>

          <View style={styles.metricsGrid}>
            <MetricCard label="电量" value={`${status.battery}%`} accent={colors.green} progress={status.battery} />
            <MetricCard label="电压" value={`${status.batteryVoltage.toFixed(1)}V`} accent={colors.blue} />
            <MetricCard label="网络延迟" value={`${status.latency} ms`} accent={colors.yellow} />
            <MetricCard label="Wi-Fi 信号" value={`${status.wifi}%`} accent={colors.green} progress={status.wifi} />
          </View>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>实时里程与雷达</Text>
            <View style={styles.statusGrid}>
              <StatusLine label="当前位置" value={`X ${status.poseX.toFixed(2)} / Y ${status.poseY.toFixed(2)}`} tone={colors.blue} />
              <StatusLine label="朝向" value={`${status.yaw.toFixed(2)} rad`} tone={colors.violet} />
              <StatusLine
                label="最近障碍"
                value={status.obstacleDistance > 0 ? `${status.obstacleDistance.toFixed(2)} m` : '--'}
                tone={colors.green}
              />
            </View>
          </GlassCard>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>预留订阅话题</Text>
            {[topics.battery, topics.robotStatus, topics.odom, topics.scan, topics.imu, topics.diagnostics].map((topic) => (
              <View key={topic} style={styles.topicRow}>
                <View style={styles.topicPulse} />
                <Text style={styles.topicName}>{topic}</Text>
                <Text style={styles.topicState}>模拟</Text>
              </View>
            ))}
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function StatusLine({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <View style={styles.statusLine}>
      <Text style={styles.statusLabel}>{label}</Text>
      <Text style={[styles.statusValue, { color: tone }]}>{value}</Text>
    </View>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 14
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
  statusGrid: {
    gap: 10
  },
  statusLine: {
    minHeight: 44,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  statusLabel: {
    color: colors.muted,
    fontWeight: '800'
  },
  statusValue: {
    fontWeight: '900'
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(15,23,42,0.06)'
  },
  topicPulse: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.blue,
    marginRight: 10
  },
  topicName: {
    flex: 1,
    color: colors.text,
    fontWeight: '900'
  },
  topicState: {
    color: colors.blue,
    fontWeight: '800'
  }
});
