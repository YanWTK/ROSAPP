import { TopicConfig } from '../types/robot';

export const DEFAULT_TOPIC_CONFIG: TopicConfig = {
  cmdVel: '/cmd_vel',
  battery: '/voltage',
  odom: '/odom',
  scan: '/scan',
  map: '/cartographer_map',
  tf: '/tf',
  tfStatic: '/tf_static',
  goal: '/move_base_simple/goal',
  robotStatus: '/robot_status',
  voiceCmd: '/voice_cmd',
  imu: '/imu/imu_data',
  diagnostics: '/diagnostics'
};
