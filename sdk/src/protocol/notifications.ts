/**
 * Parse DEVICE_NOTIFICATION (opcode 60) nested payloads.
 */

import { firmwareColorToApp } from "./colors.js";
import {
  BUTTON_STATE_NOTIFICATION,
  CARD_NOTIFICATION,
  COLOR_SENSOR_NOTIFICATION,
  CONTROLLER_NOTIFICATION,
  DEVICE_NOTIFICATION,
  IMU_DEVICE_NOTIFICATION,
  IMU_GESTURE_NOTIFICATION,
  INFO_DEVICE_NOTIFICATION,
  MOTOR_NOTIFICATION,
  NESTED_NOTIFICATION_SIZES,
} from "./opcodes.js";

export interface MotorNotificationReading {
  motorBitMask: number;
  motorState: number;
  absolutePosition: number;
  power: number;
  speed: number;
  position: number;
  gesture: number;
}

export interface ColorSensorNotificationReading {
  color: number;
  reflection: number;
  rawRed: number;
  rawGreen: number;
  rawBlue: number;
  hue: number;
  saturation: number;
  value: number;
}

export interface ControllerNotificationReading {
  leftPercent: number;
  rightPercent: number;
  leftAngle: number;
  rightAngle: number;
}

export interface ImuNotificationReading {
  orientation: number;
  yawFace: number;
  yaw: number;
  pitch: number;
  roll: number;
  accelerometerX: number;
  accelerometerY: number;
  accelerometerZ: number;
  gyroscopeX: number;
  gyroscopeY: number;
  gyroscopeZ: number;
}

export interface ParsedDeviceNotifications {
  motors: MotorNotificationReading[];
  color?: ColorSensorNotificationReading;
  controller?: ControllerNotificationReading;
  imu?: ImuNotificationReading;
  imuGesture?: number;
  card?: { color: number; serial: number };
  buttonState?: number;
}

function decodeMotor(body: Uint8Array): MotorNotificationReading {
  const v = new DataView(body.buffer, body.byteOffset, body.byteLength);
  let o = 0;
  const motorBitMask = v.getUint8(o++);
  const motorState = v.getUint8(o++);
  const absolutePosition = v.getUint16(o, true);
  o += 2;
  const power = v.getInt16(o, true);
  o += 2;
  const speed = v.getInt8(o++);
  const position = v.getInt32(o, true);
  o += 4;
  const gesture = v.getInt8(o);
  return {
    motorBitMask,
    motorState,
    absolutePosition,
    power,
    speed,
    position,
    gesture,
  };
}

function decodeColor(body: Uint8Array): ColorSensorNotificationReading {
  const v = new DataView(body.buffer, body.byteOffset, body.byteLength);
  let o = 0;
  const color = v.getInt8(o++);
  const reflection = v.getUint8(o++);
  const rawRed = v.getUint16(o, true);
  o += 2;
  const rawGreen = v.getUint16(o, true);
  o += 2;
  const rawBlue = v.getUint16(o, true);
  o += 2;
  const hue = v.getUint16(o, true);
  o += 2;
  const saturation = v.getUint8(o++);
  const value = v.getUint8(o);
  return {
    color,
    reflection,
    rawRed,
    rawGreen,
    rawBlue,
    hue,
    saturation,
    value,
  };
}

function decodeController(body: Uint8Array): ControllerNotificationReading {
  const v = new DataView(body.buffer, body.byteOffset, body.byteLength);
  return {
    leftPercent: v.getInt8(0),
    rightPercent: v.getInt8(1),
    leftAngle: v.getInt16(2, true),
    rightAngle: v.getInt16(4, true),
  };
}

function decodeImu(body: Uint8Array): ImuNotificationReading {
  const v = new DataView(body.buffer, body.byteOffset, body.byteLength);
  let o = 0;
  const orientation = v.getUint8(o++);
  const yawFace = v.getUint8(o++);
  const yaw = v.getInt16(o, true);
  o += 2;
  const pitch = v.getInt16(o, true);
  o += 2;
  const roll = v.getInt16(o, true);
  o += 2;
  const accelerometerX = v.getInt16(o, true);
  o += 2;
  const accelerometerY = v.getInt16(o, true);
  o += 2;
  const accelerometerZ = v.getInt16(o, true);
  o += 2;
  const gyroscopeX = v.getInt16(o, true);
  o += 2;
  const gyroscopeY = v.getInt16(o, true);
  o += 2;
  const gyroscopeZ = v.getInt16(o, true);
  return {
    orientation,
    yawFace,
    yaw,
    pitch,
    roll,
    accelerometerX,
    accelerometerY,
    accelerometerZ,
    gyroscopeX,
    gyroscopeY,
    gyroscopeZ,
  };
}

/** Extract typed readings from a raw notify frame. */
export function parseDeviceNotifications(
  payload: Uint8Array,
): ParsedDeviceNotifications {
  let deviceData: Uint8Array;
  if (payload.length >= 1 && payload[0] === DEVICE_NOTIFICATION) {
    if (payload.length < 3) return { motors: [] };
    const len = new DataView(
      payload.buffer,
      payload.byteOffset + 1,
      2,
    ).getUint16(0, true);
    deviceData = payload.subarray(3, 3 + len);
  } else {
    deviceData = payload;
  }

  const out: ParsedDeviceNotifications = { motors: [] };
  let offset = 0;
  while (offset < deviceData.length) {
    const type = deviceData[offset];
    offset += 1;
    const size = NESTED_NOTIFICATION_SIZES[type];
    if (size == null || offset + size > deviceData.length) break;
    const body = deviceData.subarray(offset, offset + size);
    offset += size;

    switch (type) {
      case MOTOR_NOTIFICATION:
        out.motors.push(decodeMotor(body));
        break;
      case COLOR_SENSOR_NOTIFICATION: {
        const c = decodeColor(body);
        c.color = firmwareColorToApp(c.color);
        out.color = c;
        break;
      }
      case CONTROLLER_NOTIFICATION:
        out.controller = decodeController(body);
        break;
      case IMU_DEVICE_NOTIFICATION:
        out.imu = decodeImu(body);
        break;
      case IMU_GESTURE_NOTIFICATION:
        out.imuGesture = body[0];
        break;
      case CARD_NOTIFICATION: {
        const v = new DataView(body.buffer, body.byteOffset, body.byteLength);
        out.card = {
          color: firmwareColorToApp(v.getInt8(0)),
          serial: v.getUint16(1, true),
        };
        break;
      }
      case BUTTON_STATE_NOTIFICATION:
        out.buttonState = body[0];
        break;
      case INFO_DEVICE_NOTIFICATION:
        break;
      default:
        break;
    }
  }
  return out;
}

/** Convenience: motor readings only (back-compat). */
export function parseMotorNotifications(
  payload: Uint8Array,
): MotorNotificationReading[] {
  return parseDeviceNotifications(payload).motors;
}
