export type ConnectionMode = 'mock' | 'rosbridge';

export type RobotCommand =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'stop'
  | 'emergency_stop';

export type MovementMode = 'manual' | 'voice' | 'patrol' | 'follow';
export type MotorHealth = string;
export type SensorHealth = string;

export interface RobotConfig {
  robotIp: string;
  rosbridgeUrl: string;
  videoUrl: string;
  connectionMode: ConnectionMode;
}

export interface TopicConfig {
  cmdVel: string;
  battery: string;
  odom: string;
  scan: string;
  map: string;
  tf: string;
  tfStatic: string;
  goal: string;
  robotStatus: string;
  voiceCmd: string;
  imu: string;
  diagnostics: string;
}

export interface ServiceConfig {
  mappingStart: string;
  mappingSave: string;
  mappingStop: string;
}

export interface RobotStatus {
  online: boolean;
  battery: number;
  batteryVoltage: number;
  wifi: number;
  latency: number;
  mode: MovementMode;
  motorStatus: MotorHealth;
  rosConnected: boolean;
  sensorStatus: SensorHealth;
  poseX: number;
  poseY: number;
  yaw: number;
  obstacleDistance: number;
  fps: number;
  resolution: string;
  videoLatency: number;
  videoOnline: boolean;
  emergencyTriggered: boolean;
}

export interface CommandRecord {
  id: string;
  label: string;
  command: RobotCommand | string;
  createdAt: Date;
}
