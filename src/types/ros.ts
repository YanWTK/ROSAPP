export interface RosVector3 {
  x: number;
  y: number;
  z: number;
}

export interface TwistMessage {
  linear: RosVector3;
  angular: RosVector3;
}

export interface Pose2D {
  x: number;
  y: number;
  theta?: number;
}

export interface OccupancyGridInfo {
  width: number;
  height: number;
  resolution: number;
  origin: Pose2D;
}

export interface OccupancyGridMessage {
  info: OccupancyGridInfo;
  data: number[];
  robot?: Pose2D;
  goal?: Pose2D | null;
  path?: Pose2D[];
  frameId?: string;
}

export interface RosbridgePublishMessage<T = unknown> {
  op: 'publish';
  topic: string;
  msg: T;
}

export interface RosbridgeSubscribeMessage {
  op: 'subscribe';
  topic: string;
}

export interface RosbridgeUnsubscribeMessage {
  op: 'unsubscribe';
  topic: string;
}

export interface RosbridgeCallServiceMessage<TArgs = Record<string, unknown>> {
  op: 'call_service';
  service: string;
  args: TArgs;
  id: string;
}

export interface RosbridgeServiceResponseMessage<TValues = unknown> {
  op: 'service_response';
  service: string;
  values?: TValues;
  result?: boolean;
  id?: string;
  error?: string;
}
