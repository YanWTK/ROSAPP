# RoboPilot

RoboPilot 是一个基于 Expo + React Native + TypeScript 的机器人控制 App 壳子。
当前默认是 Mock 模式，但项目已经预留了真实 ROSBridge、摄像头、语音和状态订阅的接入入口。

## 安装依赖

```bash
npm install
```

## 启动项目

```bash
npm run start
```

浏览器预览：

```bash
npm run web
```

## 当前模式

现在所有真实接口都先走 Mock：

- 连接按钮会模拟连接
- 控制按钮会打印未来的 ROS topic
- 语音页会生成模拟识别结果
- 摄像头页只显示占位 UI

## 后续接入 ROSBridge

入口文件：

- `src/services/robot/RobotAdapter.ts`
- `src/services/robot/RosbridgeRobotAdapter.ts`
- `src/services/ros/RosClient.ts`

未来只需要把 `RosbridgeRobotAdapter.connect()` 里的 WebSocket 打开即可。

## 后续接入摄像头

入口文件：

- `src/services/video/VideoService.ts`
- `src/screens/CameraScreen.tsx`

当前预留的真实视频源：

- `/usb_cam/image_raw/compressed`
- `/camera/front/image_raw`
- `/camera/rear/image_raw`
- `/camera/depth/image_raw`

## 后续接入语音

入口文件：

- `src/services/voice/VoiceService.ts`
- `src/services/voice/MockVoiceService.ts`
- `src/utils/commandMapper.ts`

当前语音命令支持：

- 前进 -> `forward`
- 后退 -> `backward`
- 左转 -> `left`
- 右转 -> `right`
- 停止 -> `stop`
- 急停 -> `emergency_stop`

## 你的机器人真实 Topic 映射

根据你在 Yahboom 机器人上查到的结果，推荐默认配置如下：

| 功能 | Topic |
| --- | --- |
| 速度控制 | `/cmd_vel` |
| 电池电压 | `/voltage` |
| 里程计 | `/odom` |
| 激光雷达 | `/scan` |
| 机器人状态 | `/robot_status` |
| 语音命令 | `/voice_cmd` |
| IMU | `/imu/imu_data` |
| 诊断 | `/diagnostics` |
| 摄像头 | `/usb_cam/image_raw/compressed` |

## 目录结构

```text
src/
  components/
  screens/
  services/
    robot/
    ros/
    voice/
    video/
  config/
  hooks/
  types/
  utils/
  theme/
```
