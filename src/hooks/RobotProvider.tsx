import React, { createContext, PropsWithChildren, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { DEFAULT_ROBOT_CONFIG } from '../config/robotConfig';
import { DEFAULT_SERVICE_CONFIG } from '../config/serviceConfig';
import { DEFAULT_TOPIC_CONFIG } from '../config/topicConfig';
import { MockRobotAdapter } from '../services/robot/MockRobotAdapter';
import { RobotAdapter } from '../services/robot/RobotAdapter';
import { RosbridgeRobotAdapter } from '../services/robot/RosbridgeRobotAdapter';
import { CommandRecord, MovementMode, RobotCommand, RobotConfig, RobotStatus, TopicConfig } from '../types/robot';
import { commandToChinese, commandToMotion } from '../utils/commandMapper';
import { logger } from '../utils/logger';

interface RobotContextValue {
  connected: boolean;
  connecting: boolean;
  config: RobotConfig;
  topics: TopicConfig;
  status: RobotStatus;
  recentCommands: CommandRecord[];
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  updateConfig: (config: RobotConfig) => void;
  updateTopics: (topics: TopicConfig) => void;
  executeCommand: (command: RobotCommand, speedRatio?: number, sourceLabel?: string) => void;
  publishCmdVel: (linearX: number, angularZ: number) => void;
  publishVoiceCommand: (command: string) => void;
  emergencyStop: () => void;
  setMovementMode: (mode: MovementMode) => void;
  startMapping: () => Promise<any>;
  saveMapping: () => Promise<any>;
  stopMapping: () => Promise<any>;
  subscribeTopic: (topic: string, callback: (message: any) => void) => void;
  unsubscribeTopic: (topic: string) => void;
}

const initialStatus: RobotStatus = {
  online: false,
  battery: 100,
  batteryVoltage: 12.0,
  wifi: 88,
  latency: 36,
  mode: 'manual',
  motorStatus: '正常',
  rosConnected: false,
  sensorStatus: '在线',
  poseX: 0,
  poseY: 0,
  yaw: 0,
  obstacleDistance: 0,
  fps: 30,
  resolution: '1280 x 720',
  videoLatency: 82,
  videoOnline: true,
  emergencyTriggered: false
};

const RobotContext = createContext<RobotContextValue | null>(null);

function createAdapter(config: RobotConfig, topics: TopicConfig): RobotAdapter {
  if (config.connectionMode === 'rosbridge') {
    return new RosbridgeRobotAdapter(config, topics);
  }
  return new MockRobotAdapter(config, topics);
}

function randomBetween(min: number, max: number) {
  return Math.round(min + Math.random() * (max - min));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function voltageToBatteryPercent(voltage: number) {
  const minVoltage = 9.2;
  const maxVoltage = 12.0;
  const percent = ((voltage - minVoltage) / (maxVoltage - minVoltage)) * 100;
  return Math.round(clamp(percent, 0, 100));
}

function quaternionToYaw(q: any) {
  const x = Number(q?.x ?? 0);
  const y = Number(q?.y ?? 0);
  const z = Number(q?.z ?? 0);
  const w = Number(q?.w ?? 1);
  const sinyCosp = 2 * (w * z + x * y);
  const cosyCosp = 1 - 2 * (y * y + z * z);
  return Math.atan2(sinyCosp, cosyCosp);
}

function normalizeVoltage(message: any): number | null {
  const candidates = [message?.data, message?.voltage, message?.value];
  for (const candidate of candidates) {
    if (typeof candidate === 'number' && Number.isFinite(candidate)) {
      return candidate;
    }
  }
  return null;
}

function normalizeOdom(message: any) {
  const position = message?.pose?.pose?.position ?? message?.pose?.position;
  const orientation = message?.pose?.pose?.orientation ?? message?.pose?.orientation;
  const linear = message?.twist?.twist?.linear ?? message?.twist?.linear;
  return {
    x: typeof position?.x === 'number' ? position.x : null,
    y: typeof position?.y === 'number' ? position.y : null,
    yaw: orientation ? quaternionToYaw(orientation) : null,
    speed: typeof linear?.x === 'number' ? linear.x : null
  };
}

function normalizeScan(message: any) {
  const ranges = Array.isArray(message?.ranges) ? message.ranges.filter((value: any) => typeof value === 'number' && Number.isFinite(value)) : [];
  const minRange = ranges.length > 0 ? Math.min(...ranges) : null;
  const obstacleFront = typeof minRange === 'number' ? minRange < 0.45 : null;
  return { minRange, obstacleFront };
}

function normalizeRobotStatus(message: any): Partial<RobotStatus> {
  return {
    online: typeof message?.online === 'boolean' ? message.online : undefined,
    rosConnected: typeof message?.rosConnected === 'boolean' ? message.rosConnected : undefined,
    mode: typeof message?.mode === 'string' ? message.mode : undefined,
    motorStatus: typeof message?.motorStatus === 'string' ? message.motorStatus : undefined,
    sensorStatus: typeof message?.sensorStatus === 'string' ? message.sensorStatus : undefined,
    latency: typeof message?.latency === 'number' ? message.latency : undefined,
    wifi: typeof message?.wifi === 'number' ? message.wifi : undefined,
    emergencyTriggered: typeof message?.emergencyTriggered === 'boolean' ? message.emergencyTriggered : undefined
  };
}

export function RobotProvider({ children }: PropsWithChildren) {
  const [config, setConfig] = useState<RobotConfig>(DEFAULT_ROBOT_CONFIG);
  const [topics, setTopics] = useState<TopicConfig>(DEFAULT_TOPIC_CONFIG);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [recentCommands, setRecentCommands] = useState<CommandRecord[]>([
    { id: 'seed-1', label: '前进', command: 'forward', createdAt: new Date() },
    { id: 'seed-2', label: '停止', command: 'stop', createdAt: new Date() },
    { id: 'seed-3', label: '语音：左转', command: 'left', createdAt: new Date() }
  ]);
  const [status, setStatus] = useState<RobotStatus>(initialStatus);

  const adapterRef = useRef<RobotAdapter>(createAdapter(DEFAULT_ROBOT_CONFIG, DEFAULT_TOPIC_CONFIG));
  const configRef = useRef<RobotConfig>(DEFAULT_ROBOT_CONFIG);
  const topicsRef = useRef<TopicConfig>(DEFAULT_TOPIC_CONFIG);
  const externalSubscribersRef = useRef(new Map<string, Set<(message: any) => void>>());

  const addCommandRecord = useCallback((label: string, command: RobotCommand | string) => {
    setRecentCommands((current) => [
      { id: `${Date.now()}-${Math.random()}`, label, command, createdAt: new Date() },
      ...current
    ].slice(0, 6));
  }, []);

  const handleRosTopic = useCallback((topic: string, message: any) => {
    setStatus((current) => {
      if (topic === topicsRef.current.battery) {
        const voltage = normalizeVoltage(message);
        if (voltage !== null) {
          return {
            ...current,
            online: true,
            rosConnected: true,
            batteryVoltage: voltage,
            battery: voltageToBatteryPercent(voltage)
          };
        }
      }

      if (topic === topicsRef.current.odom) {
        const odom = normalizeOdom(message);
        return {
          ...current,
          online: true,
          rosConnected: true,
          poseX: odom.x ?? current.poseX,
          poseY: odom.y ?? current.poseY,
          yaw: odom.yaw ?? current.yaw
        };
      }

      if (topic === topicsRef.current.scan) {
        const scan = normalizeScan(message);
        return {
          ...current,
          online: true,
          rosConnected: true,
          obstacleDistance: scan.minRange ?? current.obstacleDistance,
          sensorStatus: scan.obstacleFront ? '部分离线' : '在线'
        };
      }

      if (topic === topicsRef.current.imu) {
        const yaw = typeof message?.yaw === 'number' ? message.yaw : null;
        return {
          ...current,
          online: true,
          rosConnected: true,
          yaw: yaw ?? current.yaw
        };
      }

      if (topic === topicsRef.current.diagnostics) {
        return {
          ...current,
          online: true,
          rosConnected: true
        };
      }

      if (topic === topicsRef.current.robotStatus) {
        const robotStatus = normalizeRobotStatus(message);
        return {
          ...current,
          ...robotStatus,
          online: robotStatus.online ?? current.online,
          rosConnected: robotStatus.rosConnected ?? current.rosConnected
        };
      }

      return current;
    });
  }, []);

  const subscribeLiveTopics = useCallback(() => {
    const liveTopics = [
      topicsRef.current.battery,
      topicsRef.current.robotStatus,
      topicsRef.current.odom,
      topicsRef.current.scan,
      topicsRef.current.imu,
      topicsRef.current.diagnostics
    ];

    liveTopics.forEach((topic) => {
      adapterRef.current.subscribeTopic(topic, (message) => handleRosTopic(topic, message));
    });
  }, [handleRosTopic]);

  const replayExternalSubscriptions = useCallback(() => {
    externalSubscribersRef.current.forEach((callbacks, topic) => {
      callbacks.forEach((callback) => {
        adapterRef.current.subscribeTopic(topic, callback);
      });
    });
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      await adapterRef.current.connect();
      const isConnected = adapterRef.current.isConnected() || configRef.current.connectionMode === 'mock';
      setConnected(isConnected);
      setStatus((current) => ({
        ...current,
        online: isConnected,
        rosConnected: isConnected,
        emergencyTriggered: false
      }));
      subscribeLiveTopics();
      replayExternalSubscriptions();
    } catch (error) {
      logger.error('Robot connect failed', error);
      setConnected(false);
      setStatus((current) => ({
        ...current,
        online: false,
        rosConnected: false
      }));
    } finally {
      setConnecting(false);
    }
  }, [replayExternalSubscriptions, subscribeLiveTopics]);

  const disconnect = useCallback(async () => {
    await adapterRef.current.disconnect();
    setConnected(false);
    setStatus((current) => ({
      ...current,
      online: false,
      rosConnected: false
    }));
  }, []);

  const publishCmdVel = useCallback((linearX: number, angularZ: number) => {
    adapterRef.current.publishCmdVel(linearX, angularZ);
  }, []);

  const publishVoiceCommand = useCallback((command: string) => {
    adapterRef.current.publishVoiceCommand(command);
  }, []);

  const callMappingService = useCallback(async (service: string) => {
    const adapter = adapterRef.current as RobotAdapter & {
      callService?: (service: string, args?: Record<string, unknown>) => Promise<any>;
    };

    if (adapter.callService) {
      return adapter.callService(service, {});
    }

    logger.warn('Mapping service is not available on current adapter', service);
    return { success: false, message: `service unavailable: ${service}` };
  }, []);

  const startMapping = useCallback(() => {
    return callMappingService(DEFAULT_SERVICE_CONFIG.mappingStart);
  }, [callMappingService]);

  const saveMapping = useCallback(() => {
    return callMappingService(DEFAULT_SERVICE_CONFIG.mappingSave);
  }, [callMappingService]);

  const stopMapping = useCallback(() => {
    return callMappingService(DEFAULT_SERVICE_CONFIG.mappingStop);
  }, [callMappingService]);

  const subscribeTopic = useCallback((topic: string, callback: (message: any) => void) => {
    const callbacks = externalSubscribersRef.current.get(topic) ?? new Set<(message: any) => void>();
    callbacks.add(callback);
    externalSubscribersRef.current.set(topic, callbacks);
    adapterRef.current.subscribeTopic(topic, callback);
  }, []);

  const unsubscribeTopic = useCallback((topic: string) => {
    externalSubscribersRef.current.delete(topic);
    adapterRef.current.unsubscribeTopic(topic);
  }, []);

  const emergencyStop = useCallback(() => {
    adapterRef.current.emergencyStop();
    addCommandRecord('急停已触发', 'emergency_stop');
    setStatus((current) => ({
      ...current,
      emergencyTriggered: true,
      mode: 'manual'
    }));
  }, [addCommandRecord]);

  const executeCommand = useCallback(
    (command: RobotCommand, speedRatio = 0.55, sourceLabel?: string) => {
      if (command === 'emergency_stop') {
        emergencyStop();
        return;
      }

      const { linearX, angularZ } = commandToMotion(command, speedRatio);
      adapterRef.current.publishCmdVel(linearX, angularZ);
      if (sourceLabel?.startsWith('语音')) {
        adapterRef.current.publishVoiceCommand(command);
      }

      const label = sourceLabel ?? commandToChinese(command);
      addCommandRecord(label, command);
      setStatus((current) => ({
        ...current,
        emergencyTriggered: false
      }));
    },
    [addCommandRecord, emergencyStop]
  );

  const updateConfig = useCallback((nextConfig: RobotConfig) => {
    configRef.current = nextConfig;
    setConfig(nextConfig);
    adapterRef.current = createAdapter(nextConfig, topicsRef.current);
    replayExternalSubscriptions();
    setConnected(false);
    setStatus((current) => ({
      ...current,
      online: false,
      rosConnected: false
    }));
  }, [replayExternalSubscriptions]);

  const updateTopics = useCallback((nextTopics: TopicConfig) => {
    topicsRef.current = nextTopics;
    setTopics(nextTopics);
    adapterRef.current = createAdapter(configRef.current, nextTopics);
    replayExternalSubscriptions();
  }, [replayExternalSubscriptions]);

  const setMovementMode = useCallback((mode: MovementMode) => {
    setStatus((current) => ({ ...current, mode }));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setStatus((current) => ({
        ...current,
        wifi: randomBetween(72, 98),
        latency: randomBetween(24, 78),
        fps: randomBetween(27, 31),
        videoLatency: randomBetween(68, 118),
        motorStatus: current.emergencyTriggered ? '警告' : '正常',
        sensorStatus: current.obstacleDistance > 0 && current.obstacleDistance < 0.45 ? '部分离线' : current.sensorStatus
      }));
    }, 2800);

    return () => clearInterval(timer);
  }, []);

  const value = useMemo<RobotContextValue>(
    () => ({
      connected,
      connecting,
      config,
      topics,
      status,
      recentCommands,
      connect,
      disconnect,
      updateConfig,
      updateTopics,
      executeCommand,
      publishCmdVel,
      publishVoiceCommand,
      emergencyStop,
      setMovementMode,
      startMapping,
      saveMapping,
      stopMapping,
      subscribeTopic,
      unsubscribeTopic
    }),
    [
      connected,
      connecting,
      config,
      topics,
      status,
      recentCommands,
      connect,
      disconnect,
      updateConfig,
      updateTopics,
      executeCommand,
      publishCmdVel,
      publishVoiceCommand,
      emergencyStop,
      setMovementMode,
      startMapping,
      saveMapping,
      stopMapping,
      subscribeTopic,
      unsubscribeTopic
    ]
  );

  return <RobotContext.Provider value={value}>{children}</RobotContext.Provider>;
}

export function useRobotContext() {
  const context = React.useContext(RobotContext);
  if (!context) {
    throw new Error('useRobotContext must be used inside RobotProvider');
  }
  return context;
}
