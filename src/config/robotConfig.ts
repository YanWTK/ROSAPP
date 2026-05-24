import { RobotConfig } from '../types/robot';

export const DEFAULT_ROBOT_CONFIG: RobotConfig = {
  robotIp: '192.168.31.153',
  rosbridgeUrl: 'ws://192.168.31.153:9090',
  videoUrl: 'http://192.168.31.153:8081/stream?topic=/camera/rgb/image_raw',
  connectionMode: 'mock'
};
