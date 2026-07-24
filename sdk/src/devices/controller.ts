import { parseDeviceNotifications } from "../protocol/notifications.js";
import type { DeviceKind } from "../transport/types.js";
import { DeviceBase, type DeviceOptions } from "./base.js";

/** Python: `controller.sensor` */
export interface ControllerReading {
  leftPercent: number;
  rightPercent: number;
  leftAngle: number;
  rightAngle: number;
}

/** Python: `le.Controller()` */
export class Controller extends DeviceBase {
  readonly kind: DeviceKind = "controller";

  readonly sensor: ControllerReading = {
    leftPercent: 0,
    rightPercent: 0,
    leftAngle: 0,
    rightAngle: 0,
  };

  buttonState = 0;

  constructor(options: DeviceOptions = {}) {
    super(options);
  }

  protected applyNotification(payload: Uint8Array): void {
    const parsed = parseDeviceNotifications(payload);
    if (parsed.controller) {
      this.sensor.leftPercent = parsed.controller.leftPercent;
      this.sensor.rightPercent = parsed.controller.rightPercent;
      this.sensor.leftAngle = parsed.controller.leftAngle;
      this.sensor.rightAngle = parsed.controller.rightAngle;
    }
    if (parsed.buttonState !== undefined) {
      this.buttonState = parsed.buttonState;
    }
  }

  /** Demo helper for MockTransport. */
  mockSetLevers(partial: Partial<ControllerReading>): void {
    Object.assign(this.sensor, partial);
  }
}
