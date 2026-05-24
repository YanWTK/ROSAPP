export interface RobotAdapter {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
  publishCmdVel(linearX: number, angularZ: number): void;
  publishVoiceCommand(command: string): void;
  emergencyStop(): void;
  subscribeTopic(topic: string, callback: (message: any) => void): void;
  unsubscribeTopic(topic: string): void;
  callService?<TResponse = any>(service: string, args?: Record<string, unknown>): Promise<TResponse>;
}
