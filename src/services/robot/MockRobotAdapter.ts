import { DEFAULT_TOPIC_CONFIG } from '../../config/topicConfig';
import { RobotConfig, TopicConfig } from '../../types/robot';
import { OccupancyGridMessage, TwistMessage } from '../../types/ros';
import { logger } from '../../utils/logger';
import { RobotAdapter } from './RobotAdapter';

type Subscriber = (message: any) => void;

export class MockRobotAdapter implements RobotAdapter {
  private connected = false;
  private subscribers = new Map<string, Subscriber>();
  private mappingRunning = false;

  constructor(
    private robotConfig?: RobotConfig,
    private topicConfig: TopicConfig = DEFAULT_TOPIC_CONFIG
  ) {}

  async connect(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 260));
    this.connected = true;
    logger.info('Mock robot connected', this.robotConfig?.robotIp ?? 'local mock');
  }

  async disconnect(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 160));
    this.connected = false;
    this.mappingRunning = false;
    logger.info('Mock robot disconnected');
  }

  isConnected(): boolean {
    return this.connected;
  }

  publishCmdVel(linearX: number, angularZ: number): void {
    const msg: TwistMessage = {
      linear: { x: Number(linearX.toFixed(2)), y: 0, z: 0 },
      angular: { x: 0, y: 0, z: Number(angularZ.toFixed(2)) }
    };
    logger.mockPublish(this.topicConfig.cmdVel, msg);
  }

  publishVoiceCommand(command: string): void {
    logger.mockPublish(this.topicConfig.voiceCmd, { command, source: 'mobile_app' });
  }

  emergencyStop(): void {
    this.publishCmdVel(0, 0);
    logger.mockPublish('/emergency_stop', { active: true, source: 'RoboPilot' });
  }

  async callService<TResponse = any>(service: string, args: Record<string, unknown> = {}): Promise<TResponse> {
    logger.mockService(service, args);

    if (service === '/mapping/start') {
      if (this.mappingRunning) {
        return { success: true, message: 'mapping already running' } as TResponse;
      }
      this.mappingRunning = true;
      return { success: true, message: 'mapping started' } as TResponse;
    }

    if (service === '/mapping/save') {
      return { success: true, message: 'mapping saved', stdout: 'mock save map done' } as TResponse;
    }

    if (service === '/mapping/stop') {
      if (!this.mappingRunning) {
        return { success: true, message: 'mapping not running' } as TResponse;
      }
      this.mappingRunning = false;
      return { success: true, message: 'mapping stopped' } as TResponse;
    }

    return { success: true, message: `mock service handled: ${service}` } as TResponse;
  }

  subscribeTopic(topic: string, callback: Subscriber): void {
    this.subscribers.set(topic, callback);
    logger.mockSubscribe(topic);
    callback(this.createMockMessage(topic));
  }

  unsubscribeTopic(topic: string): void {
    this.subscribers.delete(topic);
    logger.mockUnsubscribe(topic);
  }

  emit(topic: string): void {
    const subscriber = this.subscribers.get(topic);
    if (subscriber) {
      subscriber(this.createMockMessage(topic));
    }
  }

  private createMockMessage(topic: string) {
    if (topic === this.topicConfig.battery) {
      return { voltage: 11.2, status: 'normal' };
    }
    if (topic === this.topicConfig.odom) {
      return { pose: { x: 1.24, y: -0.38, theta: 0.18 }, speed: 0.22 };
    }
    if (topic === this.topicConfig.scan) {
      return { minRange: 0.72, obstacleFront: false, sampleCount: 720 };
    }
    if (topic === this.topicConfig.map) {
      return this.createMockMap();
    }
    if (topic === this.topicConfig.imu) {
      return { roll: 0.01, pitch: -0.02, yaw: 0.18 };
    }
    if (topic === this.topicConfig.diagnostics) {
      return { level: 'OK' };
    }
    return { topic, ok: true, timestamp: Date.now() };
  }

  private createMockMap(): OccupancyGridMessage {
    const width = 14;
    const height = 14;
    const data = Array.from({ length: width * height }, (_, index) => {
      const x = index % width;
      const y = Math.floor(index / width);
      const border = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      const corridor = (x === 4 && y > 2 && y < 11) || (y === 9 && x > 4 && x < 11);
      const room = x > 7 && x < 12 && y > 3 && y < 8;
      if (border) return 100;
      if (room && (x === 8 || x === 11 || y === 4 || y === 7)) return 100;
      if (corridor) return 35;
      if ((x === 6 && y === 6) || (x === 7 && y === 6) || (x === 8 && y === 6)) return 0;
      return -1;
    });

    return {
      info: {
        width,
        height,
        resolution: 0.05,
        origin: { x: -0.35, y: -0.35, theta: 0 }
      },
      data,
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
  }
}
