export type RosTopicName =
  | '/cmd_vel'
  | '/battery'
  | '/odom'
  | '/robot_status'
  | '/voice_cmd'
  | '/imu'
  | '/diagnostics'
  | string;

export interface RosTopic<T = unknown> {
  name: RosTopicName;
  messageType: string;
  lastMessage?: T;
}
