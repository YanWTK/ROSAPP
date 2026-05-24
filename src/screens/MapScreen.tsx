import React, { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ControlButton } from '../components/ControlButton';
import { GlassCard } from '../components/GlassCard';
import { MetricCard } from '../components/MetricCard';
import { StatusBadge } from '../components/StatusBadge';
import { useRobotConnection } from '../hooks/useRobotConnection';
import { useRobotControl } from '../hooks/useRobotControl';
import { useRobotStatus } from '../hooks/useRobotStatus';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { OccupancyGridMessage, Pose2D } from '../types/ros';

type MapMode = 'mapping' | 'ready' | 'navigating';

type ScanPreview = {
  ranges: number[];
  angleMin: number;
  angleIncrement: number;
  rangeMin: number;
  rangeMax: number;
  receivedAt: number;
};

const FALLBACK_MAP: OccupancyGridMessage = {
  info: {
    width: 14,
    height: 14,
    resolution: 0.05,
    origin: { x: -0.35, y: -0.35, theta: 0 }
  },
  data: Array.from({ length: 14 * 14 }, (_, index) => {
    const x = index % 14;
    const y = Math.floor(index / 14);
    if (x === 0 || y === 0 || x === 13 || y === 13) return 100;
    if ((x === 4 && y > 2 && y < 11) || (y === 9 && x > 4 && x < 11)) return 35;
    if (x > 8 && x < 12 && y > 3 && y < 8) return 100;
    return -1;
  }),
  robot: { x: 5.3, y: 8.2, theta: 0.4 },
  goal: { x: 10.2, y: 5.1, theta: 0 },
  path: [
    { x: 5.3, y: 8.2 },
    { x: 6.4, y: 7.9 },
    { x: 7.5, y: 7.1 },
    { x: 8.7, y: 6.4 },
    { x: 9.9, y: 5.7 },
    { x: 10.2, y: 5.1 }
  ],
  frameId: 'map'
};

export function MapScreen() {
  const { topics, subscribeTopic, unsubscribeTopic } = useRobotConnection();
  const { status } = useRobotStatus();
  const { executeCommand, emergencyStop, startMapping, saveMapping, stopMapping } = useRobotControl();
  const [mapData, setMapData] = useState<OccupancyGridMessage>(FALLBACK_MAP);
  const [mapMode, setMapMode] = useState<MapMode>('mapping');
  const [mappingHint, setMappingHint] = useState('建图服务已就绪');
  const [mappingBusy, setMappingBusy] = useState(false);
  const [mapUpdatedAt, setMapUpdatedAt] = useState<Date | null>(null);
  const [scanPreview, setScanPreview] = useState<ScanPreview | null>(null);
  const [robotTrail, setRobotTrail] = useState<Pose2D[]>([
    { x: FALLBACK_MAP.robot?.x ?? 0, y: FALLBACK_MAP.robot?.y ?? 0, theta: FALLBACK_MAP.robot?.theta ?? 0 }
  ]);

  useEffect(() => {
    const topic = topics.map;
    subscribeTopic(topic, (message) => {
      if (message && typeof message === 'object' && Array.isArray(message.data) && message.info) {
        setMapData(message as OccupancyGridMessage);
        setMapUpdatedAt(new Date());
        setMappingHint('地图数据已更新');
      } else {
        setMapData(FALLBACK_MAP);
      }
    });

    return () => unsubscribeTopic(topic);
  }, [subscribeTopic, topics.map, unsubscribeTopic]);

  useEffect(() => {
    const topic = topics.scan;
    subscribeTopic(topic, (message) => {
      if (!message || typeof message !== 'object' || !Array.isArray(message.ranges)) {
        return;
      }

      const ranges = message.ranges.filter((value: unknown) => typeof value === 'number' && Number.isFinite(value));
      if (ranges.length === 0) {
        return;
      }

      setScanPreview({
        ranges,
        angleMin: typeof message.angle_min === 'number' ? message.angle_min : -Math.PI / 2,
        angleIncrement: typeof message.angle_increment === 'number' ? message.angle_increment : Math.PI / Math.max(ranges.length - 1, 1),
        rangeMin: typeof message.range_min === 'number' ? message.range_min : 0.12,
        rangeMax: typeof message.range_max === 'number' ? message.range_max : 4.5,
        receivedAt: Date.now()
      });
    });

    return () => unsubscribeTopic(topic);
  }, [subscribeTopic, topics.scan, unsubscribeTopic]);

  useEffect(() => {
    const pose: Pose2D = {
      x: status.poseX,
      y: status.poseY,
      theta: status.yaw
    };

    setRobotTrail((current) => {
      const last = current[current.length - 1];
      if (last) {
        const moved = Math.hypot(last.x - pose.x, last.y - pose.y);
        if (moved < 0.06) {
          return current;
        }
      }

      const next = [...current, pose];
      return next.slice(-80);
    });
  }, [status.poseX, status.poseY, status.yaw]);

  const stats = useMemo(() => {
    const total = mapData.data.length || 1;
    const occupied = mapData.data.filter((cell) => cell >= 65).length;
    const free = mapData.data.filter((cell) => cell === 0).length;
    const unknown = mapData.data.filter((cell) => cell < 0).length;
    return {
      occupiedPercent: Math.round((occupied / total) * 100),
      freePercent: Math.round((free / total) * 100),
      unknownPercent: Math.round((unknown / total) * 100)
    };
  }, [mapData.data]);

  const mapInfo = mapData.info;
  const robotMapPose = useMemo(() => meterPoseToCellPose({ x: status.poseX, y: status.poseY, theta: status.yaw }, mapInfo), [
    mapInfo,
    status.poseX,
    status.poseY,
    status.yaw
  ]);

  const trailPoints = useMemo(
    () => robotTrail.map((point) => meterPoseToCellPose(point, mapInfo)).filter(Boolean) as Pose2D[],
    [mapInfo, robotTrail]
  );

  const scanPoints = useMemo(() => {
    if (!scanPreview) {
      return [] as Pose2D[];
    }

    const pose = robotMapPose;
    return buildScanPoints(scanPreview, pose, mapInfo).slice(0, 180);
  }, [mapInfo, robotMapPose, scanPreview]);

  const runMappingAction = async (
    runner: () => Promise<any>,
    successLabel: string,
    nextMode: MapMode
  ) => {
    if (mappingBusy) {
      return;
    }

    setMappingBusy(true);
    try {
      const result = await runner();
      const message = typeof result?.message === 'string' ? result.message : successLabel;
      setMapMode(nextMode);
      setMappingHint(message);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setMappingHint(`${successLabel}失败：${message}`);
      Alert.alert(successLabel, message);
    } finally {
      setMappingBusy(false);
    }
  };

  const handleStartMapping = () => {
    void runMappingAction(startMapping, '开始建图', 'mapping');
  };

  const handleSaveMap = () => {
    void runMappingAction(saveMapping, '保存地图', 'ready');
  };

  const handleStopMapping = () => {
    void runMappingAction(stopMapping, '停止建图', 'ready');
  };

  const handleSendGoal = () => {
    setMapMode('navigating');
    setMappingHint(`未来会向 ${topics.goal} 发布目标点。`);
    Alert.alert('发送目标点', `未来会向 ${topics.goal} 发布目标点。`);
  };

  return (
    <LinearGradient colors={[colors.background, colors.background2, '#FFFFFF'] as const} style={styles.root}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View>
              <Text style={styles.kicker}>建图与导航</Text>
              <Text style={styles.title}>地图页</Text>
            </View>
            <StatusBadge
              label={mapMode === 'mapping' ? '建图中' : mapMode === 'navigating' ? '导航中' : '地图就绪'}
              active
              tone={mapMode === 'navigating' ? 'cyan' : mapMode === 'ready' ? 'green' : 'yellow'}
            />
          </View>

          <GlassCard style={styles.panel} glow>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>栅格地图</Text>
                <Text style={styles.sectionMeta}>实时订阅 {topics.map}</Text>
              </View>
              <View style={styles.inlineState}>
                <Text style={styles.inlineStateLabel}>ROS</Text>
                <Text style={styles.inlineStateValue}>{status.rosConnected ? '在线' : '离线'}</Text>
              </View>
            </View>
            <Text style={styles.operationHint}>{mappingHint}</Text>
            <View style={styles.subHintRow}>
              <Text style={styles.subHintText}>实时叠加：{topics.map} · {topics.odom} · {topics.scan}</Text>
              <Text style={styles.subHintText}>
                {mapUpdatedAt ? `更新时间 ${mapUpdatedAt.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : '等待地图数据'}
              </Text>
            </View>

            <View style={styles.mapFrame}>
              <View style={styles.mapGrid}>
                {renderOccupancyGrid(mapData.data, mapInfo.width, mapInfo.height)}
                {trailPoints.length > 1 ? renderMarker(trailPoints, styles.pathDot, mapInfo.width, mapInfo.height) : null}
                {scanPoints.length > 0 ? renderMarker(scanPoints, styles.scanDot, mapInfo.width, mapInfo.height) : null}
                {mapData.goal ? renderMarker([mapData.goal], styles.goalDot, mapInfo.width, mapInfo.height, 'G') : null}
                {mapData.robot
                  ? renderMarker([mapData.robot], styles.robotDot, mapInfo.width, mapInfo.height, 'R')
                  : renderMarker([robotMapPose], styles.robotDot, mapInfo.width, mapInfo.height, 'R')}
              </View>
            </View>

            <View style={styles.legendRow}>
              <LegendItem color="#1F2937" label="障碍物" />
              <LegendItem color="#FFFFFF" label="空闲" />
              <LegendItem color="#DCE7FF" label="未知" />
              <LegendItem color={colors.violet} label="轨迹" />
              <LegendItem color={colors.blue} label="机器人" />
              <LegendItem color={colors.cyan} label="激光点" />
            </View>

            <View style={styles.mapActionHeader}>
              <View>
                <Text style={styles.sectionTitle}>地图移动</Text>
                <Text style={styles.sectionMeta}>看着地图直接操控机器人</Text>
              </View>
              <StatusBadge label={mappingBusy ? '指令忙碌' : '可操作'} active tone={mappingBusy ? 'yellow' : 'green'} />
            </View>
            <View style={styles.actionsRow}>
              <ControlButton label="前进" icon="↑" onPress={() => executeCommand('forward')} />
              <ControlButton label="后退" icon="↓" onPress={() => executeCommand('backward')} />
            </View>
            <View style={styles.actionsRow}>
              <ControlButton label="左转" icon="←" variant="secondary" onPress={() => executeCommand('left')} />
              <ControlButton label="右转" icon="→" variant="secondary" onPress={() => executeCommand('right')} />
            </View>
            <View style={styles.actionsRow}>
              <ControlButton label="停止" icon="■" variant="stop" onPress={() => executeCommand('stop')} />
              <ControlButton label="急停" icon="!" variant="danger" onPress={emergencyStop} />
            </View>
          </GlassCard>

          <View style={styles.metricsGrid}>
            <MetricCard label="空闲占比" value={`${stats.freePercent}%`} accent={colors.green} progress={stats.freePercent} />
            <MetricCard label="障碍占比" value={`${stats.occupiedPercent}%`} accent={colors.red} progress={stats.occupiedPercent} />
            <MetricCard label="分辨率" value={`${mapData.info.resolution.toFixed(2)} m`} accent={colors.blue} />
            <MetricCard label="未知占比" value={`${stats.unknownPercent}%`} accent={colors.violet} progress={stats.unknownPercent} />
          </View>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>地图操作</Text>
            <View style={styles.actionsRow}>
              <ControlButton
                label={mappingBusy ? '启动中' : '开始建图'}
                icon="▶"
                onPress={handleStartMapping}
              />
              <ControlButton label={mappingBusy ? '保存中' : '保存地图'} icon="✓" onPress={handleSaveMap} />
            </View>
            <View style={styles.actionsRow}>
              <ControlButton
                label={mappingBusy ? '停止中' : '停止建图'}
                icon="■"
                variant="stop"
                onPress={handleStopMapping}
              />
              <ControlButton label="居中" icon="◎" variant="secondary" onPress={() => Alert.alert('居中', '后续可回到机器人当前位置。')} />
            </View>
            <View style={styles.actionsRow}>
              <ControlButton label="发送目标" icon="➤" variant="primary" onPress={handleSendGoal} />
              <ControlButton label="重置预览" icon="↺" variant="secondary" onPress={() => setMapMode('mapping')} />
            </View>
          </GlassCard>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>导航状态</Text>
            <View style={styles.infoList}>
              <InfoRow label="机器人位置" value={`X ${status.poseX.toFixed(2)} / Y ${status.poseY.toFixed(2)}`} />
              <InfoRow label="目标点" value={mapData.goal ? `${mapData.goal.x.toFixed(1)}, ${mapData.goal.y.toFixed(1)}` : '--'} />
              <InfoRow label="路径点数" value={`${mapData.path?.length ?? 0}`} />
              <InfoRow label="轨迹点数" value={`${trailPoints.length}`} />
              <InfoRow label="激光样本" value={scanPreview ? `${scanPreview.ranges.length}` : '--'} />
              <InfoRow label="地图话题" value={topics.map} />
              <InfoRow label="目标话题" value={topics.goal} />
            </View>
          </GlassCard>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>预留话题</Text>
            {[topics.map, topics.odom, topics.tf, topics.tfStatic, topics.goal].map((topic) => (
              <View key={topic} style={styles.topicRow}>
                <View style={styles.topicDot} />
                <Text style={styles.topicName}>{topic}</Text>
                <Text style={styles.topicState}>就绪</Text>
              </View>
            ))}
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function renderMarker(
  points: { x: number; y: number }[],
  style: StyleProp<ViewStyle>,
  width: number,
  height: number,
  label?: string
) {
  return points.map((point, index) => {
    const left = `${(point.x / width) * 100}%` as ViewStyle['left'];
    const top = `${100 - (point.y / height) * 100}%` as ViewStyle['top'];
    return (
      <View key={`${label ?? 'point'}-${index}`} style={[styles.markerBase, style, { left, top }]}>
        {label ? <Text style={styles.markerText}>{label}</Text> : null}
      </View>
    );
  });
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendSwatch, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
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
    gap: 12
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text
  },
  operationHint: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 12
  },
  subHintRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
    marginBottom: 12
  },
  subHintText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700'
  },
  sectionMeta: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 4
  },
  mapActionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 12,
    gap: 12
  },
  inlineState: {
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(47,107,255,0.06)'
  },
  inlineStateLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800'
  },
  inlineStateValue: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '900',
    marginTop: 2
  },
  mapFrame: {
    aspectRatio: 1,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#EEF2F7'
  },
  mapGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    position: 'relative'
  },
  cell: {
    borderWidth: 0.5,
    borderColor: 'rgba(15,23,42,0.05)'
  },
  markerBase: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    marginLeft: -11,
    marginTop: -11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#101828',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },
  pathDot: {
    backgroundColor: colors.violet
  },
  scanDot: {
    backgroundColor: colors.cyan
  },
  goalDot: {
    backgroundColor: colors.green
  },
  robotDot: {
    backgroundColor: colors.blue
  },
  markerText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900'
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.08)'
  },
  legendText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800'
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12
  },
  infoList: {
    gap: 10
  },
  infoRow: {
    minHeight: 44,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  infoLabel: {
    color: colors.muted,
    fontWeight: '800'
  },
  infoValue: {
    color: colors.text,
    fontWeight: '900',
    maxWidth: '62%'
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(15,23,42,0.06)'
  },
  topicDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.blue,
    marginRight: 10
  },
  topicName: {
    flex: 1,
    color: colors.text,
    fontWeight: '900'
  },
  topicState: {
    color: colors.green,
    fontWeight: '800'
  }
});

function renderOccupancyGrid(data: number[], width: number, height: number) {
  const cellWidth = `${100 / Math.max(width, 1)}%`;
  const cellHeight = `${100 / Math.max(height, 1)}%`;
  return data.map((cell, index) => {
    const backgroundColor =
      cell >= 65 ? '#1F2937' : cell === 0 ? '#FFFFFF' : cell > 0 ? '#DCE7FF' : '#EEF2F7';
    return (
      <View
        key={`${index}-${cell}`}
        style={[
          styles.cell,
          {
            backgroundColor,
            width: cellWidth as ViewStyle['width'],
            height: cellHeight as ViewStyle['height']
          }
        ]}
      />
    );
  });
}

function meterPoseToCellPose(point: Pose2D, info: OccupancyGridMessage['info']): Pose2D {
  const resolution = info.resolution || 0.05;
  const cellX = (point.x - info.origin.x) / resolution;
  const cellY = (point.y - info.origin.y) / resolution;
  return {
    x: Number.isFinite(cellX) ? cellX : 0,
    y: Number.isFinite(cellY) ? cellY : 0,
    theta: point.theta
  };
}

function buildScanPoints(scan: ScanPreview, robotPose: Pose2D, info: OccupancyGridMessage['info']): Pose2D[] {
  const points: Pose2D[] = [];
  const step = Math.max(1, Math.round(scan.ranges.length / 80));
  const yaw = robotPose.theta ?? 0;

  for (let index = 0; index < scan.ranges.length; index += step) {
    const distance = scan.ranges[index];
    if (!Number.isFinite(distance) || distance < scan.rangeMin || distance > scan.rangeMax) {
      continue;
    }

    const angle = scan.angleMin + index * scan.angleIncrement + yaw;
    const worldX = robotPose.x + Math.cos(angle) * distance;
    const worldY = robotPose.y + Math.sin(angle) * distance;
    points.push(meterPoseToCellPose({ x: worldX, y: worldY }, info));
  }

  return points;
}
