import { parseDeviceNotifications } from "../protocol/notifications.js";
import type { DeviceKind } from "../transport/types.js";
import { DeviceBase, type DeviceOptions } from "./base.js";

/** Python: `colorsensor.sensor` */
export interface ColorSensorReading {
  color: number;
  rawRed: number;
  rawGreen: number;
  rawBlue: number;
  reflection: number;
  hue?: number;
  saturation?: number;
  value?: number;
}

/** Python: `le.ColorSensor()` */
export class ColorSensor extends DeviceBase {
  readonly kind: DeviceKind = "color-sensor";

  readonly sensor: ColorSensorReading = {
    color: 0,
    rawRed: 0,
    rawGreen: 0,
    rawBlue: 0,
    reflection: 0,
  };

  constructor(options: DeviceOptions = {}) {
    super(options);
  }

  protected applyNotification(payload: Uint8Array): void {
    const { color } = parseDeviceNotifications(payload);
    if (!color) return;
    this.sensor.color = color.color;
    this.sensor.reflection = color.reflection;
    this.sensor.rawRed = color.rawRed;
    this.sensor.rawGreen = color.rawGreen;
    this.sensor.rawBlue = color.rawBlue;
    this.sensor.hue = color.hue;
    this.sensor.saturation = color.saturation;
    this.sensor.value = color.value;
  }

  /** Demo helper for MockTransport. */
  mockSetColor(partial: Partial<ColorSensorReading>): void {
    Object.assign(this.sensor, partial);
  }
}
