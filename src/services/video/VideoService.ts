export interface VideoSource {
  label: string;
  topic: string;
  url: string;
}

export class VideoService {
  constructor(private defaultUrl: string) {}

  getDefaultUrl() {
    return this.defaultUrl;
  }

  getReservedSources(robotIp: string): VideoSource[] {
    return [
      {
        label: 'RGB 摄像头',
        topic: '/camera/rgb/image_raw',
        url: `http://${robotIp}:8081/stream?topic=/camera/rgb/image_raw`
      },
      {
        label: 'USB 摄像头',
        topic: '/usb_cam/image_raw/compressed',
        url: `http://${robotIp}:8081/stream?topic=/usb_cam/image_raw/compressed`
      }
    ];
  }
}
