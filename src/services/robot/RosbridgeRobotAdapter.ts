import { DEFAULT_ROBOT_CONFIG } from '../../config/robotConfig';
import { DEFAULT_SERVICE_CONFIG } from '../../config/serviceConfig';
import { DEFAULT_TOPIC_CONFIG } from '../../config/topicConfig';
import { RobotConfig, TopicConfig } from '../../types/robot';
import { logger } from '../../utils/logger';
import { RosClient } from '../ros/RosClient';
import { RobotAdapter } from './RobotAdapter';

type Subscriber = (message: any) => void;

export class RosbridgeRobotAdapter implements RobotAdapter {
  private client: RosClient;
  private connected = false;
  private subscribers = new Map<string, Set<Subscriber>>();

  constructor(
    private robotConfig: RobotConfig = DEFAULT_ROBOT_CONFIG,
    private topicConfig: TopicConfig = DEFAULT_TOPIC_CONFIG
  ) {
    this.client = new RosClient(this.robotConfig.rosbridgeUrl);
  }

  async connect(): Promise<void> {
    await this.client.connect();
    this.connected = this.client.isConnected();
    this.subscribeKnownTopics();
  }

  async disconnect(): Promise<void> {
    this.subscribers.clear();
    this.client.disconnect();
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected && this.client.isConnected();
  }

  publishCmdVel(linearX: number, angularZ: number): void {
    this.client.publish(this.topicConfig.cmdVel, {
      linear: { x: linearX, y: 0, z: 0 },
      angular: { x: 0, y: 0, z: angularZ }
    });
  }

  publishVoiceCommand(command: string): void {
    this.client.publish(this.topicConfig.voiceCmd, { command });
  }

  emergencyStop(): void {
    this.publishCmdVel(0, 0);
    this.client.publish('/emergency_stop', { active: true });
  }

  callService<TResponse = any>(service: string, args: Record<string, unknown> = {}): Promise<TResponse> {
    logger.info('[ROS SERVICE CALL]', service, args);
    return this.client.callService<TResponse>(service, args);
  }

  startMapping(): Promise<any> {
    return this.callService(DEFAULT_SERVICE_CONFIG.mappingStart, {});
  }

  saveMapping(): Promise<any> {
    return this.callService(DEFAULT_SERVICE_CONFIG.mappingSave, {});
  }

  stopMapping(): Promise<any> {
    return this.callService(DEFAULT_SERVICE_CONFIG.mappingStop, {});
  }

  subscribeTopic(topic: string, callback: Subscriber): void {
    const shouldSubscribe = !this.subscribers.has(topic);
    const handlers = this.subscribers.get(topic) ?? new Set<Subscriber>();
    handlers.add(callback);
    this.subscribers.set(topic, handlers);

    if (shouldSubscribe) {
      this.client.subscribe(topic, (message) => {
        const callbacks = this.subscribers.get(topic);
        callbacks?.forEach((handler) => handler(message));
      });
    }
  }

  unsubscribeTopic(topic: string): void {
    this.subscribers.delete(topic);
    this.client.unsubscribe(topic);
  }

  private subscribeKnownTopics(): void {
    const knownTopics = [
      this.topicConfig.battery,
      this.topicConfig.robotStatus,
      this.topicConfig.odom,
      this.topicConfig.scan,
      this.topicConfig.map,
      this.topicConfig.tf,
      this.topicConfig.tfStatic,
      this.topicConfig.imu,
      this.topicConfig.diagnostics
    ];

    knownTopics.forEach((topic) => {
      if (this.subscribers.has(topic)) {
        this.client.subscribe(topic, (message) => {
          const callbacks = this.subscribers.get(topic);
          callbacks?.forEach((handler) => handler(message));
        });
      }
    });
  }
}
