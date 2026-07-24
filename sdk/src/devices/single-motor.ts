import {
  DEFAULT_MOTOR,
  MOTOR_MOVE_DIRECTION_CLOCKWISE,
  MOTOR_MOVE_DIRECTION_SHORTEST,
  UNCHANGED,
} from "../constants.js";
import { parseDeviceNotifications } from "../protocol/notifications.js";
import type { DeviceKind } from "../transport/types.js";
import { DeviceBase, type DeviceOptions } from "./base.js";

export interface MotorReading {
  position: number;
  speed: number;
  absolutePosition?: number;
  motorState?: number;
  power?: number;
  gesture?: number;
}

/** Python: `le.SingleMotor()` */
export class SingleMotor extends DeviceBase {
  readonly kind: DeviceKind = "single-motor";
  readonly motor: MotorReading = { position: 0, speed: 0 };

  constructor(options: DeviceOptions = {}) {
    super(options);
  }

  protected applyNotification(payload: Uint8Array): void {
    const { motors } = parseDeviceNotifications(payload);
    for (const reading of motors) {
      this.motor.position = reading.position;
      this.motor.speed = reading.speed;
      this.motor.absolutePosition = reading.absolutePosition;
      this.motor.motorState = reading.motorState;
      this.motor.power = reading.power;
      this.motor.gesture = reading.gesture;
    }
  }

  private get useCommandSideEstimates(): boolean {
    return this.transport.name === "mock";
  }

  async motorSetSpeed(
    speed: number,
    options: { motor?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("motor_set_speed", {
      speed,
      motor: options.motor ?? DEFAULT_MOTOR,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) this.motor.speed = speed;
  }

  async motorRun(
    options: {
      direction?: number;
      motor?: number;
      speed?: number;
      blocking?: boolean;
    } = {},
  ): Promise<void> {
    const speed = options.speed ?? UNCHANGED;
    await this.sendCommand("motor_run", {
      direction: options.direction ?? MOTOR_MOVE_DIRECTION_CLOCKWISE,
      motor: options.motor ?? DEFAULT_MOTOR,
      speed,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates && speed !== UNCHANGED) {
      this.motor.speed = speed;
    }
  }

  async motorRunForTime(
    timeMs: number,
    options: {
      direction?: number;
      motor?: number;
      speed?: number;
      blocking?: boolean;
    } = {},
  ): Promise<void> {
    await this.sendCommand("motor_run_for_time", {
      time_ms: timeMs,
      direction: options.direction ?? MOTOR_MOVE_DIRECTION_CLOCKWISE,
      motor: options.motor ?? DEFAULT_MOTOR,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
  }

  async motorRunForDegrees(
    degrees: number,
    options: {
      direction?: number;
      motor?: number;
      speed?: number;
      blocking?: boolean;
    } = {},
  ): Promise<void> {
    await this.sendCommand("motor_run_for_degrees", {
      degrees,
      direction: options.direction ?? MOTOR_MOVE_DIRECTION_CLOCKWISE,
      motor: options.motor ?? DEFAULT_MOTOR,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) this.motor.position += degrees;
  }

  async motorResetRelativePosition(
    options: { motor?: number; position?: number; blocking?: boolean } = {},
  ): Promise<void> {
    const position = options.position ?? 0;
    await this.sendCommand("motor_reset_relative_position", {
      motor: options.motor ?? DEFAULT_MOTOR,
      position,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) this.motor.position = position;
  }

  async motorRunToRelativePosition(
    position: number,
    options: { motor?: number; speed?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("motor_run_to_relative_position", {
      position,
      motor: options.motor ?? DEFAULT_MOTOR,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) this.motor.position = position;
  }

  async motorRunToAbsolutePosition(
    position: number,
    options: {
      direction?: number;
      motor?: number;
      speed?: number;
      blocking?: boolean;
    } = {},
  ): Promise<void> {
    await this.sendCommand("motor_run_to_absolute_position", {
      position,
      direction: options.direction ?? MOTOR_MOVE_DIRECTION_SHORTEST,
      motor: options.motor ?? DEFAULT_MOTOR,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) this.motor.position = position;
  }

  async motorSetDutyCycle(
    dutyCycle: number,
    options: { motor?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("motor_set_duty_cycle", {
      duty_cycle: dutyCycle,
      motor: options.motor ?? DEFAULT_MOTOR,
      blocking: options.blocking ?? true,
    });
  }

  async motorStop(
    options: { motor?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("motor_stop", {
      motor: options.motor ?? DEFAULT_MOTOR,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) this.motor.speed = 0;
  }

  async motorSetEndState(
    endState: number,
    options: { motor?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("motor_set_end_state", {
      end_state: endState,
      motor: options.motor ?? DEFAULT_MOTOR,
      blocking: options.blocking ?? true,
    });
  }

  async motorSetAcceleration(
    acceleration: number,
    deceleration: number,
    options: { motor?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("motor_set_acceleration", {
      acceleration,
      deceleration,
      motor: options.motor ?? DEFAULT_MOTOR,
      blocking: options.blocking ?? true,
    });
  }
}
